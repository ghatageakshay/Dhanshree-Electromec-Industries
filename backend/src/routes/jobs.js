import express from 'express';
import {
  authenticate,
  getActiveSubscription,
  requireActiveSubscription,
  requireRole,
} from '../middleware/auth.js';
import { Job, JobRequest, WorkerProfile } from '../models/index.js';

const router = express.Router();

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
      scope = 'preferred',
      page = 1,
      limit = 20,
    } = req.query;

    const query = {};
    if (category) query.category = category;
    if (status && ['new', 'ongoing', 'closed'].includes(status)) {
      query.status = status;
    }

    if (district) {
      query['location.district'] = district;
      if (taluka) query['location.taluka'] = taluka;
    } else if (scope === 'preferred' && req.user.role === 'worker') {
      const profile = await WorkerProfile.findOne({ userId: req.user._id });
      if (profile?.preferredLocations?.length > 0) {
        query.$or = profile.preferredLocations.map((loc) => ({
          'location.state': loc.state,
          'location.district': loc.district,
          ...(loc.taluka ? { 'location.taluka': loc.taluka } : {}),
        }));
      }
    }

    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(50, Math.max(1, Number(limit) || 20));
    const skip = (pageNum - 1) * limitNum;

    const [jobs, total, activeSub] = await Promise.all([
      Job.find(query)
        .populate('category')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum),
      Job.countDocuments(query),
      req.user.role === 'admin'
        ? Promise.resolve(true)
        : getActiveSubscription(req.user._id),
    ]);

    const hasFullAccess = Boolean(activeSub);
    return res.json({
      jobs: jobs.map((j) => sanitizeJobForAccess(j, hasFullAccess)),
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
    return res.json({ requests });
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
      const job = await Job.findById(req.params.id);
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
    const job = await Job.findById(req.params.id).populate('category');
    if (!job) {
      return res.status(404).json({ error: 'Job not found' });
    }
    return res.json({ job: sanitizeJobForAccess(job, true) });
  } catch (err) {
    next(err);
  }
});

export default router;
