import { env } from '../config/env.js';
import {
  Job,
  MessageLog,
  Subscription,
  User,
  WorkerProfile,
} from '../models/index.js';

export function doesLocationMatch(workerLocations = [], jobLocation = {}) {
  if (!Array.isArray(workerLocations) || workerLocations.length === 0) return false;
  const jState = (jobLocation.state || '').trim().toLowerCase();
  const jDistrict = (jobLocation.district || '').trim().toLowerCase();
  const jTaluka = (jobLocation.taluka || '').trim().toLowerCase();

  return workerLocations.some((loc) => {
    const wState = (loc.state || '').trim().toLowerCase();
    const wDistrict = (loc.district || '').trim().toLowerCase();
    const wTaluka = (loc.taluka || '').trim().toLowerCase();
    if (wState !== jState || wDistrict !== jDistrict) return false;
    if (wTaluka && jTaluka && wTaluka !== jTaluka) return false;
    return true;
  });
}

export function buildJobAlertPreview(job) {
  const loc = [job.location?.taluka, job.location?.district, job.location?.state]
    .filter(Boolean)
    .join(', ');
  const shortDetails = (job.description || '').slice(0, 120);
  const loginUrl = `${env.appBaseUrl}/login`;
  return {
    templateName: 'job_alert_marathi_v1',
    text: `नवीन काम उपलब्ध: ${job.title}\nठिकाण: ${loc}\nतपशील: ${shortDetails}\nलॉगिन करा: ${loginUrl}`,
    params: [job.title, loc, shortDetails, loginUrl],
  };
}

export async function findEligibleRecipients(job, isUpdate = false) {
  const now = new Date();
  const activeSubs = await Subscription.find({
    status: 'active',
    endDate: { $gt: now },
  }).select('userId');

  const activeUserIds = activeSubs.map((s) => s.userId);
  if (activeUserIds.length === 0) return [];

  const [users, profiles, alreadySentLogs] = await Promise.all([
    User.find({
      _id: { $in: activeUserIds },
      role: 'worker',
      isBlocked: false,
      deletedAt: null,
    }),
    WorkerProfile.find({
      userId: { $in: activeUserIds },
      whatsappOptIn: true,
      categories: job.category._id || job.category,
    }),
    isUpdate
      ? Promise.resolve([])
      : MessageLog.find({ jobId: job._id, isUpdate: false }).select('userId'),
  ]);

  const validUserMap = new Map(users.map((u) => [String(u._id), u]));
  const alreadySentSet = new Set(alreadySentLogs.map((l) => String(l.userId)));

  const recipients = [];
  for (const profile of profiles) {
    const uid = String(profile.userId);
    const user = validUserMap.get(uid);
    if (!user) continue;
    if (!isUpdate && alreadySentSet.has(uid)) continue;
    if (!doesLocationMatch(profile.preferredLocations, job.location)) continue;

    recipients.push({
      userId: uid,
      name: profile.name,
      mobile: profile.whatsappNumber || user.mobile,
    });
  }

  return recipients;
}

const queueLogIds = [];
let processing = false;

export function enqueueMessageLogs(logIds) {
  for (const id of logIds) {
    queueLogIds.push(String(id));
  }
  if (!processing) {
    setImmediate(drainQueue);
  }
}

async function drainQueue() {
  processing = true;
  while (queueLogIds.length > 0) {
    const logId = queueLogIds.shift();
    try {
      await sendSingleQueuedMessage(logId);
    } catch (err) {
      console.error('Queue error for log', logId, err);
    }
  }
  processing = false;
}

export async function sendSingleQueuedMessage(logId) {
  const log = await MessageLog.findById(logId);
  if (!log) return null;

  const now = new Date();
  // Re-check active plan & consent at the moment of sending
  const [activeSub, profile, user, job] = await Promise.all([
    Subscription.findOne({ userId: log.userId, status: 'active', endDate: { $gt: now } }),
    WorkerProfile.findOne({ userId: log.userId }),
    User.findById(log.userId),
    Job.findById(log.jobId),
  ]);

  if (!activeSub || !profile?.whatsappOptIn || !user || user.isBlocked || user.deletedAt || !job) {
    log.status = 'failed';
    log.errorMessage = 'Recipient no longer eligible (plan expired or opted out)';
    await log.save();
    return log;
  }

  const phone = `91${profile.whatsappNumber || user.mobile}`;
  const preview = buildJobAlertPreview(job);

  if (env.mockWhatsapp) {
    const mockMsgId = `wamid.mock_${Date.now()}_${String(log._id).slice(-4)}`;
    console.log(`[MOCK WHATSAPP] To ${phone}: ${preview.text.replace(/\n/g, ' | ')}`);
    log.status = 'sent';
    log.providerMessageId = mockMsgId;
    log.sentAt = new Date();
    log.errorMessage = '';
    await log.save();
    return log;
  }

  // Live Meta Cloud API call
  const url = `https://graph.facebook.com/v21.0/${env.whatsappPhoneNumberId}/messages`;
  const resp = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.whatsappToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      messaging_product: 'whatsapp',
      to: phone,
      type: 'template',
      template: {
        name: log.templateName,
        language: { code: 'mr' },
        components: [
          {
            type: 'body',
            parameters: preview.params.map((text) => ({ type: 'text', text })),
          },
        ],
      },
    }),
  });

  const data = await resp.json().catch(() => ({}));
  if (!resp.ok) {
    log.status = 'failed';
    log.errorMessage = data.error?.message || `HTTP ${resp.status}`;
    await log.save();
    return log;
  }

  log.status = 'sent';
  log.providerMessageId = data.messages?.[0]?.id || '';
  log.sentAt = new Date();
  log.errorMessage = '';
  await log.save();
  return log;
}
