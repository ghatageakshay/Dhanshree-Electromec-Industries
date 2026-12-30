import express from 'express';
import { z } from 'zod';
import { authenticate, requireRole } from '../middleware/auth.js';
import {
  AuditLog,
  Category,
  CompanyContent,
  Job,
  JobRequest,
  MessageLog,
  Package,
  Payment,
  SERVICE_ENQUIRY_STATUSES,
  ServiceEnquiry,
  Subscription,
  User,
  WorkerProfile,
} from '../models/index.js';
import { calculateExtendedEndDate } from '../services/paymentService.js';
import {
  buildJobAlertPreview,
  enqueueMessageLogs,
  findEligibleRecipients,
} from '../services/whatsappService.js';

const router = express.Router();

router.use(authenticate, requireRole('admin'));

async function logAdminAction(req, action, targetCollection, targetId = null, details = {}) {
  await AuditLog.create({
    actorId: req.user._id,
    action,
    targetCollection,
    targetId,
    details,
    ipAddress: req.ip || '',
  });
}

// GET /api/admin/dashboard
router.get('/dashboard', async (req, res, next) => {
  try {
    const now = new Date();
    const sevenDaysLater = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    const [
      totalWorkers,
      activeSubscriptions,
      expiringSubscriptions,
      revenueAgg,
      monthRevenueAgg,
      todayRevenueAgg,
      openJobs,
      closedJobs,
      messagesSent,
      messagesFailed,
      jobsByStatus,
      jobsByCategory,
      pendingJobRequests,
      pendingRequestsList,
      pendingServiceEnquiries,
    ] = await Promise.all([
      User.countDocuments({ role: 'worker', deletedAt: null }),
      Subscription.countDocuments({ status: 'active', endDate: { $gt: now } }),
      Subscription.countDocuments({
        status: 'active',
        endDate: { $gt: now, $lte: sevenDaysLater },
      }),
      Payment.aggregate([
        { $match: { status: 'paid' } },
        { $group: { _id: null, total: { $sum: '$amountInr' }, count: { $sum: 1 } } },
      ]),
      Payment.aggregate([
        { $match: { status: 'paid', createdAt: { $gte: startOfMonth } } },
        { $group: { _id: null, total: { $sum: '$amountInr' }, count: { $sum: 1 } } },
      ]),
      Payment.aggregate([
        { $match: { status: 'paid', createdAt: { $gte: startOfToday } } },
        { $group: { _id: null, total: { $sum: '$amountInr' }, count: { $sum: 1 } } },
      ]),
      Job.countDocuments({ status: { $in: ['new', 'ongoing'] } }),
      Job.countDocuments({ status: 'closed' }),
      MessageLog.countDocuments({ status: { $in: ['sent', 'delivered', 'read'] } }),
      MessageLog.countDocuments({ status: 'failed' }),
      Job.aggregate([
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      Job.aggregate([
        { $group: { _id: '$category', count: { $sum: 1 } } },
        {
          $lookup: {
            from: 'categories',
            localField: '_id',
            foreignField: '_id',
            as: 'cat',
          },
        },
        { $unwind: { path: '$cat', preserveNullAndEmptyArrays: true } },
        {
          $project: {
            _id: 1,
            count: 1,
            nameEn: '$cat.nameEn',
            nameMr: '$cat.nameMr',
          },
        },
        { $sort: { count: -1 } },
      ]),
      JobRequest.countDocuments({ status: 'pending' }),
      JobRequest.find({ status: 'pending' })
        .populate('jobId', 'title titleMr')
        .populate('userId', 'mobile')
        .sort({ createdAt: -1 })
        .limit(8),
      ServiceEnquiry.countDocuments({ status: 'submitted' }),
    ]);

    const notifications = [];
    for (const reqItem of pendingRequestsList) {
      notifications.push({
        id: `req-${reqItem._id}`,
        type: 'job_request',
        title: `New Job Request (${reqItem.userId?.mobile || 'Worker'})`,
        subtitle: reqItem.jobId?.title || 'Job',
        createdAt: reqItem.createdAt,
        targetTab: 'jobRequests',
      });
    }
    if (expiringSubscriptions > 0) {
      notifications.push({
        id: 'expiring-subs',
        type: 'warning',
        title: `${expiringSubscriptions} subscription(s) expiring in 7 days`,
        subtitle: 'Review worker plans',
        createdAt: now,
        targetTab: 'workers',
      });
    }
    if (messagesFailed > 0) {
      notifications.push({
        id: 'failed-msgs',
        type: 'error',
        title: `${messagesFailed} failed WhatsApp message(s)`,
        subtitle: 'Retry in WhatsApp Alerts',
        createdAt: now,
        targetTab: 'whatsapp',
      });
    }

    return res.json({
      stats: {
        totalWorkers,
        activeSubscriptions,
        expiringSubscriptions,
        totalRevenueInr: revenueAgg[0]?.total || 0,
        totalPaidTransactions: revenueAgg[0]?.count || 0,
        currentMonthRevenueInr: monthRevenueAgg[0]?.total || 0,
        currentMonthTransactions: monthRevenueAgg[0]?.count || 0,
        todayRevenueInr: todayRevenueAgg[0]?.total || 0,
        openJobs,
        closedJobs,
        totalJobs: openJobs + closedJobs,
        messagesSent,
        messagesFailed,
        pendingJobRequests,
        pendingServiceEnquiries,
      },
      charts: {
        jobsByStatus: jobsByStatus.map((item) => ({
          status: item._id,
          count: item.count,
        })),
        jobsByCategory,
      },
      notifications,
    });
  } catch (err) {
    next(err);
  }
});

// ================= JOBS CRUD =================
const jobSchema = z.object({
  title: z.string().trim().min(3).max(160),
  titleMr: z.string().trim().max(160).optional().default(''),
  category: z.string().min(1),
  location: z.object({
    state: z.string().trim().min(1),
    district: z.string().trim().min(1),
    taluka: z.string().trim().optional().default(''),
    city: z.string().trim().optional().default(''),
  }),
  description: z.string().trim().min(5),
  descriptionMr: z.string().trim().optional().default(''),
  payRange: z.string().trim().optional().default(''),
  vacancies: z.coerce.number().min(1).optional().default(1),
  startDate: z.string().optional().nullable(),
  endDate: z.string().optional().nullable(),
  contactPerson: z.string().trim().optional().default(''),
  contactPhone: z.string().trim().optional().default(''),
  status: z.enum(['new', 'ongoing', 'closed']).optional().default('new'),
});

router.get('/jobs', async (req, res, next) => {
  try {
    const jobs = await Job.find().populate('category').sort({ createdAt: -1 });
    return res.json({ jobs });
  } catch (err) {
    next(err);
  }
});

router.get('/jobs/export', async (req, res, next) => {
  try {
    const jobs = await Job.find().populate('category').sort({ createdAt: -1 });
    const header = 'Title,Category,District,Taluka,PayRange,Vacancies,Status,CreatedAt\n';
    const rows = jobs
      .map((j) =>
        [
          j.title,
          j.category?.nameEn || '',
          j.location?.district || '',
          j.location?.taluka || '',
          j.payRange || '',
          j.vacancies || 1,
          j.status,
          j.createdAt.toISOString(),
        ]
          .map((v) => `"${String(v).replace(/"/g, '""')}"`)
          .join(',')
      )
      .join('\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="jobs.csv"');
    return res.send(header + rows);
  } catch (err) {
    next(err);
  }
});

router.post('/jobs', async (req, res, next) => {
  try {
    const parsed = jobSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0].message });
    }
    const job = await Job.create({
      ...parsed.data,
      startDate: parsed.data.startDate ? new Date(parsed.data.startDate) : undefined,
      endDate: parsed.data.endDate ? new Date(parsed.data.endDate) : undefined,
      createdBy: req.user._id,
    });
    await logAdminAction(req, 'JOB_CREATED', 'jobs', job._id, { title: job.title });
    const populated = await job.populate('category');
    return res.status(201).json({ job: populated });
  } catch (err) {
    next(err);
  }
});

router.put('/jobs/:id', async (req, res, next) => {
  try {
    const parsed = jobSchema.partial().safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0].message });
    }
    const update = { ...parsed.data };
    if (update.startDate !== undefined) {
      update.startDate = update.startDate ? new Date(update.startDate) : null;
    }
    if (update.endDate !== undefined) {
      update.endDate = update.endDate ? new Date(update.endDate) : null;
    }
    const job = await Job.findByIdAndUpdate(req.params.id, update, { new: true }).populate('category');
    if (!job) return res.status(404).json({ error: 'Job not found' });
    await logAdminAction(req, 'JOB_UPDATED', 'jobs', job._id, { title: job.title, status: job.status });
    return res.json({ job });
  } catch (err) {
    next(err);
  }
});

router.patch('/jobs/:id/close', async (req, res, next) => {
  try {
    const job = await Job.findByIdAndUpdate(
      req.params.id,
      { status: 'closed' },
      { new: true }
    ).populate('category');
    if (!job) return res.status(404).json({ error: 'Job not found' });
    await logAdminAction(req, 'JOB_CLOSED', 'jobs', job._id, { title: job.title });
    return res.json({ job });
  } catch (err) {
    next(err);
  }
});

router.delete('/jobs/:id', async (req, res, next) => {
  try {
    const job = await Job.findByIdAndDelete(req.params.id);
    if (!job) return res.status(404).json({ error: 'Job not found' });
    await logAdminAction(req, 'JOB_DELETED', 'jobs', job._id, { title: job.title });
    return res.json({ message: 'Job deleted' });
  } catch (err) {
    next(err);
  }
});

// ================= WORKERS MANAGEMENT =================
router.get('/workers', async (req, res, next) => {
  try {
    const { search = '', blocked } = req.query;
    const userFilter = { role: 'worker', deletedAt: null };
    if (blocked === 'true') userFilter.isBlocked = true;
    if (blocked === 'false') userFilter.isBlocked = false;

    const users = await User.find(userFilter).sort({ createdAt: -1 });
    const userIds = users.map((u) => u._id);
    const [profiles, subs] = await Promise.all([
      WorkerProfile.find({ userId: { $in: userIds } }).populate('categories'),
      Subscription.find({
        userId: { $in: userIds },
        status: 'active',
        endDate: { $gt: new Date() },
      })
        .sort({ endDate: -1 })
        .populate('packageId'),
    ]);

    const profileMap = new Map(profiles.map((p) => [String(p.userId), p]));
    const subMap = new Map();
    for (const s of subs) {
      if (!subMap.has(String(s.userId))) subMap.set(String(s.userId), s);
    }

    let combined = users.map((u) => ({
      user: u,
      profile: profileMap.get(String(u._id)) || null,
      subscription: subMap.get(String(u._id)) || null,
    }));

    if (search.trim()) {
      const q = search.trim().toLowerCase();
      combined = combined.filter(
        (item) =>
          item.user.mobile?.includes(q) ||
          item.profile?.name?.toLowerCase().includes(q)
      );
    }

    return res.json({ workers: combined });
  } catch (err) {
    next(err);
  }
});

router.patch('/workers/:id/block', async (req, res, next) => {
  try {
    const isBlocked = Boolean(req.body.isBlocked);
    const user = await User.findOneAndUpdate(
      { _id: req.params.id, role: 'worker' },
      { isBlocked },
      { new: true }
    );
    if (!user) return res.status(404).json({ error: 'Worker not found' });
    await logAdminAction(
      req,
      isBlocked ? 'WORKER_BLOCKED' : 'WORKER_UNBLOCKED',
      'users',
      user._id,
      { mobile: user.mobile }
    );
    return res.json({ user });
  } catch (err) {
    next(err);
  }
});

const grantPlanSchema = z.object({
  packageId: z.string().min(1),
  reason: z.string().trim().min(3, 'Reason is required for manual plan grant'),
});

// POST /api/admin/workers/:id/grant-plan
router.post('/workers/:id/grant-plan', async (req, res, next) => {
  try {
    const parsed = grantPlanSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0].message });
    }

    const [worker, pkg] = await Promise.all([
      User.findOne({ _id: req.params.id, role: 'worker', deletedAt: null }),
      Package.findById(parsed.data.packageId),
    ]);
    if (!worker) return res.status(404).json({ error: 'Worker not found' });
    if (!pkg) return res.status(404).json({ error: 'Package not found' });

    const now = new Date();
    const existing = await Subscription.findOne({
      userId: worker._id,
      status: 'active',
      endDate: { $gt: now },
    }).sort({ endDate: -1 });

    // Renewal/extension before expiry adds time to existing endDate
    const baseDate = existing ? existing.endDate : now;
    const newEndDate = new Date(baseDate.getTime() + pkg.durationDays * 24 * 60 * 60 * 1000);

    let subscription;
    if (existing) {
      existing.endDate = newEndDate;
      existing.packageId = pkg._id;
      existing.grantedByAdmin = req.user._id;
      existing.grantReason = parsed.data.reason;
      subscription = await existing.save();
    } else {
      subscription = await Subscription.create({
        userId: worker._id,
        packageId: pkg._id,
        startDate: now,
        endDate: newEndDate,
        status: 'active',
        grantedByAdmin: req.user._id,
        grantReason: parsed.data.reason,
      });
    }

    await logAdminAction(req, 'PLAN_GRANTED_OR_EXTENDED', 'subscriptions', subscription._id, {
      workerId: worker._id,
      packageCode: pkg.code,
      reason: parsed.data.reason,
      endDate: newEndDate,
    });

    return res.json({ subscription });
  } catch (err) {
    next(err);
  }
});

// ================= COMPANY CONTENT & SERVICES =================
router.put('/content', async (req, res, next) => {
  try {
    const { introTitleEn, introTitleMr, introBodyEn, introBodyMr } = req.body;
    const content = await CompanyContent.findOneAndUpdate(
      { key: 'main' },
      { introTitleEn, introTitleMr, introBodyEn, introBodyMr },
      { new: true, upsert: true }
    );
    await logAdminAction(req, 'COMPANY_CONTENT_UPDATED', 'companyContents', content._id);
    return res.json({ content });
  } catch (err) {
    next(err);
  }
});

router.put('/categories/:id', async (req, res, next) => {
  try {
    const { nameEn, nameMr, descriptionEn, descriptionMr, isActive } = req.body;
    const category = await Category.findByIdAndUpdate(
      req.params.id,
      { nameEn, nameMr, descriptionEn, descriptionMr, isActive },
      { new: true }
    );
    if (!category) return res.status(404).json({ error: 'Category not found' });
    await logAdminAction(req, 'CATEGORY_UPDATED', 'categories', category._id, {
      slug: category.slug,
      isActive: category.isActive,
    });
    return res.json({ category });
  } catch (err) {
    next(err);
  }
});

// ================= AUDIT LOGS =================
router.get('/audit-logs', async (req, res, next) => {
  try {
    const logs = await AuditLog.find()
      .populate('actorId', 'email mobile role')
      .sort({ createdAt: -1 })
      .limit(100);
    return res.json({ logs });
  } catch (err) {
    next(err);
  }
});

// ================= PACKAGES MANAGEMENT =================
router.get('/packages', async (req, res, next) => {
  try {
    const packages = await Package.find().sort({ durationDays: 1 });
    return res.json({ packages });
  } catch (err) {
    next(err);
  }
});

const normalizeFeatures = (val) => {
  if (Array.isArray(val)) {
    return val.map((s) => String(s).trim()).filter(Boolean);
  }
  if (typeof val === 'string') {
    return val
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return [];
};

const packageBodySchema = z.object({
  code: z.string().trim().toLowerCase().min(2).max(60).optional(),
  nameEn: z.string().trim().min(2).max(120),
  nameMr: z.string().trim().min(2).max(120).optional(),
  durationDays: z.coerce.number().int().min(1).max(3650),
  priceInr: z.coerce.number().min(0).max(1000000),
  featuresEn: z.union([z.array(z.string()), z.string()]).optional(),
  featuresMr: z.union([z.array(z.string()), z.string()]).optional(),
  isActive: z.boolean().optional(),
  isRecommended: z.boolean().optional(),
});

router.post('/packages', async (req, res, next) => {
  try {
    const parsed = packageBodySchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0].message });
    }
    const d = parsed.data;
    const baseSlug = (d.code || d.nameEn)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_|_$/g, '');
    const code = baseSlug || `plan_${Date.now()}`;

    const existing = await Package.findOne({ code });
    const finalCode = existing ? `${code}_${Date.now().toString().slice(-4)}` : code;

    const pkg = await Package.create({
      code: finalCode,
      nameEn: d.nameEn,
      nameMr: d.nameMr || d.nameEn,
      durationDays: d.durationDays,
      priceInr: d.priceInr,
      featuresEn: normalizeFeatures(d.featuresEn),
      featuresMr: normalizeFeatures(d.featuresMr),
      isActive: d.isActive !== undefined ? d.isActive : true,
      isRecommended: Boolean(d.isRecommended),
    });

    await logAdminAction(req, 'PACKAGE_CREATED', 'packages', pkg._id, {
      code: pkg.code,
      nameEn: pkg.nameEn,
      priceInr: pkg.priceInr,
      durationDays: pkg.durationDays,
    });
    return res.status(201).json({ package: pkg });
  } catch (err) {
    next(err);
  }
});

router.put('/packages/:id', async (req, res, next) => {
  try {
    const {
      priceInr,
      durationDays,
      isActive,
      isRecommended,
      nameEn,
      nameMr,
      featuresEn,
      featuresMr,
    } = req.body;
    const update = {
      ...(priceInr !== undefined ? { priceInr: Number(priceInr) } : {}),
      ...(durationDays !== undefined ? { durationDays: Number(durationDays) } : {}),
      ...(isActive !== undefined ? { isActive: Boolean(isActive) } : {}),
      ...(isRecommended !== undefined ? { isRecommended: Boolean(isRecommended) } : {}),
      ...(typeof nameEn === 'string' && nameEn.trim() ? { nameEn: nameEn.trim() } : {}),
      ...(typeof nameMr === 'string' && nameMr.trim() ? { nameMr: nameMr.trim() } : {}),
      ...(featuresEn !== undefined ? { featuresEn: normalizeFeatures(featuresEn) } : {}),
      ...(featuresMr !== undefined ? { featuresMr: normalizeFeatures(featuresMr) } : {}),
    };

    const pkg = await Package.findByIdAndUpdate(req.params.id, update, {
      new: true,
      runValidators: true,
    });
    if (!pkg) return res.status(404).json({ error: 'Package not found' });
    await logAdminAction(req, 'PACKAGE_UPDATED', 'packages', pkg._id, {
      code: pkg.code,
      nameEn: pkg.nameEn,
      priceInr: pkg.priceInr,
      durationDays: pkg.durationDays,
    });
    return res.json({ package: pkg });
  } catch (err) {
    next(err);
  }
});

router.delete('/packages/:id', async (req, res, next) => {
  try {
    const pkg = await Package.findByIdAndDelete(req.params.id);
    if (!pkg) return res.status(404).json({ error: 'Package not found' });
    await logAdminAction(req, 'PACKAGE_DELETED', 'packages', pkg._id, {
      code: pkg.code,
      nameEn: pkg.nameEn,
    });
    return res.json({ message: 'Package deleted' });
  } catch (err) {
    next(err);
  }
});

// ================= TRANSACTIONS & OFFLINE PAYMENTS =================
router.get('/transactions', async (req, res, next) => {
  try {
    const { status, provider } = req.query;
    const filter = {};
    if (status) filter.status = status;
    if (provider) filter.provider = provider;

    const payments = await Payment.find(filter)
      .populate('userId', 'mobile email')
      .populate('packageId', 'nameEn nameMr code durationDays')
      .sort({ createdAt: -1 })
      .limit(200);
    return res.json({ payments });
  } catch (err) {
    next(err);
  }
});

router.get('/transactions/export', async (req, res, next) => {
  try {
    const payments = await Payment.find()
      .populate('userId', 'mobile')
      .populate('packageId', 'nameEn code')
      .sort({ createdAt: -1 });

    const header = 'Receipt,Date,Mobile,Package,AmountINR,Provider,Status,Notes\n';
    const rows = payments
      .map((p) => {
        const vals = [
          p.receiptNumber || String(p._id),
          p.createdAt.toISOString(),
          p.userId?.mobile || '',
          p.packageId?.nameEn || '',
          p.amountInr,
          p.provider,
          p.status,
          (p.notes || '').replace(/[\r\n,]+/g, ' '),
        ];
        return vals.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',');
      })
      .join('\n');

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="transactions.csv"');
    return res.send(header + rows);
  } catch (err) {
    next(err);
  }
});

router.post('/transactions/offline', async (req, res, next) => {
  try {
    const schema = z.object({
      mobile: z.string().trim().regex(/^[6-9]\d{9}$/),
      packageId: z.string().min(1),
      amountInr: z.coerce.number().min(0),
      notes: z.string().trim().min(2),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0].message });
    }

    const [worker, pkg] = await Promise.all([
      User.findOne({ mobile: parsed.data.mobile, role: 'worker', deletedAt: null }),
      Package.findById(parsed.data.packageId),
    ]);
    if (!worker) return res.status(404).json({ error: 'Worker mobile not found' });
    if (!pkg) return res.status(404).json({ error: 'Package not found' });

    const payment = await Payment.create({
      userId: worker._id,
      packageId: pkg._id,
      amountInr: parsed.data.amountInr,
      provider: 'offline',
      status: 'paid',
      receiptNumber: `OFF-${Date.now()}`,
      recordedByAdmin: req.user._id,
      notes: parsed.data.notes,
    });

    const now = new Date();
    const activeSub = await Subscription.findOne({
      userId: worker._id,
      status: 'active',
      endDate: { $gt: now },
    }).sort({ endDate: -1 });
    const newEndDate = calculateExtendedEndDate(activeSub?.endDate, pkg.durationDays, now);

    let subscription;
    if (activeSub) {
      activeSub.endDate = newEndDate;
      activeSub.packageId = pkg._id;
      activeSub.paymentId = payment._id;
      subscription = await activeSub.save();
    } else {
      subscription = await Subscription.create({
        userId: worker._id,
        packageId: pkg._id,
        paymentId: payment._id,
        startDate: now,
        endDate: newEndDate,
        status: 'active',
      });
    }

    await logAdminAction(req, 'OFFLINE_PAYMENT_RECORDED', 'payments', payment._id, {
      mobile: worker.mobile,
      amountInr: payment.amountInr,
      notes: parsed.data.notes,
    });

    return res.status(201).json({ payment, subscription });
  } catch (err) {
    next(err);
  }
});

// ================= WHATSAPP JOB ALERTS =================
router.get('/whatsapp/preview/:jobId', async (req, res, next) => {
  try {
    const isUpdate = req.query.isUpdate === 'true';
    const job = await Job.findById(req.params.jobId).populate('category');
    if (!job) return res.status(404).json({ error: 'Job not found' });

    const [recipients, preview] = await Promise.all([
      findEligibleRecipients(job, isUpdate),
      Promise.resolve(buildJobAlertPreview(job)),
    ]);

    return res.json({
      job,
      isUpdate,
      preview,
      recipientCount: recipients.length,
      recipients,
    });
  } catch (err) {
    next(err);
  }
});

router.post('/whatsapp/send', async (req, res, next) => {
  try {
    const schema = z.object({
      jobId: z.string().min(1),
      recipientUserIds: z.array(z.string().min(1)).min(1),
      isUpdate: z.boolean().optional().default(false),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0].message });
    }

    const job = await Job.findById(parsed.data.jobId);
    if (!job) return res.status(404).json({ error: 'Job not found' });

    const preview = buildJobAlertPreview(job);
    const createdIds = [];

    for (const userId of parsed.data.recipientUserIds) {
      try {
        const log = await MessageLog.create({
          jobId: job._id,
          userId,
          templateName: preview.templateName,
          status: 'queued',
          isUpdate: parsed.data.isUpdate,
          sentBy: req.user._id,
        });
        createdIds.push(log._id);
      } catch (err) {
        // Ignore duplicate send if non-update already exists (unique index protection)
        if (err.code !== 11000) throw err;
      }
    }

    enqueueMessageLogs(createdIds);
    await logAdminAction(req, 'WHATSAPP_ALERTS_QUEUED', 'messageLogs', job._id, {
      queuedCount: createdIds.length,
      isUpdate: parsed.data.isUpdate,
    });

    return res.json({ queuedCount: createdIds.length });
  } catch (err) {
    next(err);
  }
});

router.get('/whatsapp/logs', async (req, res, next) => {
  try {
    const { status } = req.query;
    const filter = status ? { status } : {};
    const logs = await MessageLog.find(filter)
      .populate('jobId', 'title status')
      .populate('userId', 'mobile')
      .sort({ createdAt: -1 })
      .limit(150);
    return res.json({ logs });
  } catch (err) {
    next(err);
  }
});

router.post('/whatsapp/retry/:logId', async (req, res, next) => {
  try {
    const log = await MessageLog.findById(req.params.logId);
    if (!log) return res.status(404).json({ error: 'Message log not found' });
    log.status = 'queued';
    log.errorMessage = '';
    await log.save();

    enqueueMessageLogs([log._id]);
    await logAdminAction(req, 'WHATSAPP_RETRY_QUEUED', 'messageLogs', log._id);
    return res.json({ message: 'Retry queued', log });
  } catch (err) {
    next(err);
  }
});

// ================= WORKER JOB REQUESTS =================
router.get('/job-requests', async (req, res, next) => {
  try {
    const requests = await JobRequest.find()
      .populate('jobId', 'title titleMr location status payRange contactPerson contactPhone')
      .populate('categoryId', 'nameEn nameMr')
      .populate('userId', 'mobile')
      .sort({ createdAt: -1 })
      .limit(200);

    const userIds = requests.map((r) => r.userId?._id).filter(Boolean);
    const profiles = await WorkerProfile.find({ userId: { $in: userIds } });
    const profileMap = new Map(profiles.map((p) => [String(p.userId), p]));

    const enriched = requests.map((r) => {
      const obj = r.toObject();
      const prof = profileMap.get(String(r.userId?._id));
      return {
        ...obj,
        workerName: prof?.name || 'Worker',
        whatsappNumber: prof?.whatsappNumber || r.userId?.mobile || '',
        whatsappOptIn: Boolean(prof?.whatsappOptIn),
      };
    });

    return res.json({ requests: enriched });
  } catch (err) {
    next(err);
  }
});

router.post('/job-requests/:id/send-whatsapp', async (req, res, next) => {
  try {
    const jobReq = await JobRequest.findById(req.params.id).populate('jobId');
    if (!jobReq || !jobReq.jobId) {
      return res.status(404).json({ error: 'Job request not found' });
    }

    const preview = buildJobAlertPreview(jobReq.jobId);
    const log = await MessageLog.create({
      jobId: jobReq.jobId._id,
      userId: jobReq.userId,
      templateName: preview.templateName,
      status: 'queued',
      isUpdate: true,
      sentBy: req.user._id,
    });

    enqueueMessageLogs([log._id]);

    jobReq.status = 'sent_on_whatsapp';
    jobReq.whatsappLogId = log._id;
    jobReq.handledBy = req.user._id;
    jobReq.handledAt = new Date();
    await jobReq.save();

    await logAdminAction(req, 'JOB_REQUEST_WHATSAPP_SENT', 'jobRequests', jobReq._id, {
      jobId: jobReq.jobId._id,
      workerId: jobReq.userId,
    });

    return res.json({ message: 'Job info queued on WhatsApp', request: jobReq });
  } catch (err) {
    next(err);
  }
});

// ================= CUSTOMER SERVICE ENQUIRIES =================
router.get('/service-enquiries', async (req, res, next) => {
  try {
    const { status } = req.query;
    const filter = {};
    if (status && SERVICE_ENQUIRY_STATUSES.includes(status)) {
      filter.status = status;
    }
    const enquiries = await ServiceEnquiry.find(filter)
      .sort({ createdAt: -1 })
      .limit(200);
    return res.json({ enquiries });
  } catch (err) {
    next(err);
  }
});

router.put('/service-enquiries/:id/status', async (req, res, next) => {
  try {
    const schema = z.object({
      status: z.enum(SERVICE_ENQUIRY_STATUSES),
      quotationAmountInr: z.coerce.number().min(0).optional().nullable(),
      adminNotes: z.string().trim().max(1000).optional(),
      note: z.string().trim().max(300).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0].message });
    }

    const enquiry = await ServiceEnquiry.findById(req.params.id);
    if (!enquiry) return res.status(404).json({ error: 'Service enquiry not found' });

    const { status, quotationAmountInr, adminNotes, note } = parsed.data;
    enquiry.status = status;
    if (quotationAmountInr !== undefined) enquiry.quotationAmountInr = quotationAmountInr;
    if (adminNotes !== undefined) enquiry.adminNotes = adminNotes;
    enquiry.statusHistory.push({
      status,
      note: note || `Status updated to ${status}`,
      updatedBy: req.user._id,
      updatedAt: new Date(),
    });
    await enquiry.save();

    await logAdminAction(req, 'SERVICE_ENQUIRY_UPDATED', 'service_enquiries', enquiry._id, {
      enquiryCode: enquiry.enquiryCode,
      status,
      quotationAmountInr: enquiry.quotationAmountInr,
    });

    return res.json({ enquiry });
  } catch (err) {
    next(err);
  }
});

export default router;
