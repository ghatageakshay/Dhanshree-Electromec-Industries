import express from 'express';
import {
  authenticate,
  getActiveSubscription,
  requireActiveSubscription,
  requireRole,
} from '../middleware/auth.js';
import { Category, Job, JobRequest, Location, WorkerProfile } from '../models/index.js';

const router = express.Router();

// All worker job routes start with the same saved interests and locations.
export function workerJobFilter({ categories = [], preferredLocations = [] } = {}) {
  if (!categories.length || !preferredLocations.length) return { category: { $in: [] } };
  return {
    category: { $in: categories.map((category) => category._id) },
    $or: preferredLocations.map(({ state, district, taluka }) => ({
      'location.state': state,
      'location.district': district,
      ...(taluka ? { 'location.taluka': taluka } : {}),
    })),
  };
}

async function getJobScope(user) {
  if (user.role === 'admin') return { filter: {} };
  const profile = await WorkerProfile.findOne({ userId: user._id })
    .select('categories preferredLocations')
    .populate({ path: 'categories', match: { isActive: true }, options: { sort: { order: 1 } } })
    .lean();
  const categories = profile?.categories || [];
  const preferredLocations = profile?.preferredLocations || [];
  return {
    filter: workerJobFilter({ categories, preferredLocations }),
    categories,
    districts: [...new Set(preferredLocations.map((loc) => loc.district))],
  };
}

// Helper: strip locked fields for workers without an active subscription
export function sanitizeJobForAccess(jobDoc, hasFullAccess) {
  const job = jobDoc.toObject ? jobDoc.toObject() : jobDoc;
  const base = {
    _id: job._id,
    title: job.title,
    titleMr: job.titleMr || '',
    category: job.category,
    location: job.location,
    status: job.status,
    createdAt: job.createdAt,
    isLocked: !hasFullAccess,
  };

  if (!hasFullAccess) {
    return base;
  }

  return {
    ...base,
    description: job.description,
    descriptionMr: job.descriptionMr || '',
    payRange: job.payRange,
    vacancies: job.vacancies,
    startDate: job.startDate,
    endDate: job.endDate,
    contactPerson: job.contactPerson,
    contactPhone: job.contactPhone,
  };
}

// GET /api/jobs (Authenticated workers & admin)
router.get('/', authenticate, async (req, res, next) => {
  try {
    const {
      category,
      district,
      taluka,
      status,
      page = 1,
      limit = 20,
    } = req.query;

    const scope = await getJobScope(req.user);
    const query = { ...scope.filter };
    if (status && ['new', 'ongoing', 'closed'].includes(status)) {
      query.status = status;
    } else if (status === 'active') {
      query.status = { $in: ['new', 'ongoing'] };
    }
    if (typeof district === 'string' && district) query['location.district'] = district;
    if (typeof taluka === 'string' && taluka) query['location.taluka'] = taluka;

    const [categories, districts] = await Promise.all([
      scope.categories ?? Category.find().sort({ order: 1 }).lean(),
      scope.districts ?? Location.distinct('district', { isActive: true }),
    ]);
    // Count matches across all selected categories, before pagination or a category click.
    const selectedIds = categories.filter((c) => String(c._id) === category).map((c) => c._id);
    const listQuery = category ? { $and: [query, { category: { $in: selectedIds } }] } : query;

    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(50, Math.max(1, Number(limit) || 20));
    const skip = (pageNum - 1) * limitNum;

    const [jobs, counts, activeSub] = await Promise.all([
      Job.find(listQuery)
        .populate('category')
        .sort({ createdAt: -1, _id: -1 })
        .skip(skip)
        .limit(limitNum),
      Job.aggregate([{ $match: query }, { $group: { _id: '$category', count: { $sum: 1 } } }]),
      req.user.role === 'admin'
        ? Promise.resolve(true)
        : getActiveSubscription(req.user._id),
    ]);

    const hasFullAccess = Boolean(activeSub);
    const byCategory = new Map(counts.map((item) => [String(item._id), item.count]));
    const total = category
      ? byCategory.get(category) || 0
      : counts.reduce((sum, item) => sum + item.count, 0);
    return res.json({
      jobs: jobs.map((j) => sanitizeJobForAccess(j, hasFullAccess)),
      categories: categories.map((c) => ({ ...c, jobCount: byCategory.get(String(c._id)) || 0 })),
      districts,
      hasFullAccess,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum),
      },
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/jobs/my/requests (Worker's submitted job requests)
router.get('/my/requests', authenticate, async (req, res, next) => {
  try {
    const requests = await JobRequest.find({ userId: req.user._id }).sort({ createdAt: -1 });
    if (!requests.length || req.user.role === 'admin') return res.json({ requests });
    const { filter } = await getJobScope(req.user);
    const ids = await Job.distinct('_id', { ...filter, _id: { $in: requests.map((r) => r.jobId) } });
    const visible = new Set(ids.map(String));
    return res.json({ requests: requests.filter((r) => visible.has(String(r.jobId))) });
  } catch (err) {
    next(err);
  }
});

// POST /api/jobs/:id/request (Subscribed worker requests job info -> forwarded to admin)
router.post(
  '/:id/request',
  authenticate,
  requireRole('worker'),
  requireActiveSubscription,
  async (req, res, next) => {
    try {
      const { filter } = await getJobScope(req.user);
      const job = await Job.findOne({ _id: req.params.id, ...filter });
      if (!job) {
        return res.status(404).json({ error: 'Job not found' });
      }

      const existing = await JobRequest.findOne({ jobId: job._id, userId: req.user._id });
      if (existing) {
        return res.json({
          message: 'Request already forwarded to admin',
          request: existing,
        });
      }

      const request = await JobRequest.create({
        jobId: job._id,
        userId: req.user._id,
        categoryId: job.category,
        note: typeof req.body?.note === 'string' ? req.body.note.trim().slice(0, 300) : '',
        status: 'pending',
      });

      return res.status(201).json({
        message: 'Job request forwarded to admin',
        request,
      });
    } catch (err) {
      next(err);
    }
  }
);

// GET /api/jobs/:id (Full job details — strictly gated by active subscription or admin)
router.get('/:id', authenticate, requireActiveSubscription, async (req, res, next) => {
  try {
    const { filter } = await getJobScope(req.user);
    const job = await Job.findOne({ _id: req.params.id, ...filter }).populate('category');
    if (!job) {
      return res.status(404).json({ error: 'Job not found' });
    }
    return res.json({ job: sanitizeJobForAccess(job, true) });
  } catch (err) {
    next(err);
  }
});

export default router;
