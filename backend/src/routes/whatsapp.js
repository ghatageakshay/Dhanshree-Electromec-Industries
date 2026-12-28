import express from 'express';
import { env } from '../config/env.js';
import { Consent, MessageLog, User, WorkerProfile } from '../models/index.js';

const router = express.Router();

// GET /api/whatsapp/webhook (Meta Cloud API verification)
router.get('/webhook', (req, res) => {
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];

  if (mode === 'subscribe' && token === env.whatsappVerifyToken) {
    return res.status(200).send(challenge);
  }
  return res.sendStatus(403);
});

// POST /api/whatsapp/webhook (Delivery statuses + STOP opt-out)
router.post('/webhook', async (req, res, next) => {
  try {
    const entries = req.body?.entry || [];
    for (const entry of entries) {
      const changes = entry.changes || [];
      for (const change of changes) {
        const value = change.value || {};

        // 1. Delivery Status Updates
        for (const st of value.statuses || []) {
          const update = { status: st.status };
          if (st.status === 'sent') update.sentAt = new Date();
          if (st.status === 'delivered') update.deliveredAt = new Date();
          if (st.status === 'read') update.readAt = new Date();
          if (st.status === 'failed') {
            update.errorMessage = st.errors?.[0]?.title || 'Delivery failed';
          }
          await MessageLog.findOneAndUpdate(
            { providerMessageId: st.id },
            update
          );
        }

        // 2. Incoming Messages (handle STOP opt-out)
        for (const msg of value.messages || []) {
          const text = (msg.text?.body || '').trim().toUpperCase();
          if (text === 'STOP' || text === 'UNSUBSCRIBE') {
            const rawFrom = (msg.from || '').replace(/^91/, '');
            const user = await User.findOne({ mobile: rawFrom, deletedAt: null });
            const profile = await WorkerProfile.findOne({
              $or: [
                ...(user ? [{ userId: user._id }] : []),
                { whatsappNumber: rawFrom },
              ],
            });
            if (profile) {
              profile.whatsappOptIn = false;
              await profile.save();
              await Consent.create({
                userId: profile.userId,
                type: 'whatsapp_alerts',
                granted: false,
                source: 'whatsapp_stop',
                ipAddress: req.ip || '',
              });
            }
          }
        }
      }
    }
    return res.sendStatus(200);
  } catch (err) {
    next(err);
  }
});

export default router;
