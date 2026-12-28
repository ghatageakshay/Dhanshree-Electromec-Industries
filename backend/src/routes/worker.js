import express from 'express';
import { z } from 'zod';
import { authenticate, getActiveSubscription, requireRole } from '../middleware/auth.js';
import { Consent, User, WorkerProfile } from '../models/index.js';
import {
  addressSchema,
  dobSchema,
  genderSchema,
  preferredLocationSchema,
} from '../utils/validation.js';

const router = express.Router();

const updateProfileSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email('Invalid email address').optional().or(z.literal('')),
  dob: dobSchema.optional(),
  gender: genderSchema.optional(),
  highestEducation: z.string().trim().max(80).optional().default(''),
  address: addressSchema.optional(),
  whatsappNumber: z
    .string()
    .trim()
    .regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit WhatsApp number')
    .optional()
    .or(z.literal('')),
  categories: z.array(z.string().trim()).optional().default([]),
  skills: z.array(z.string().trim().max(60)).optional().default([]),
  experienceYears: z.coerce.number().min(0).max(60).optional().default(0),
  preferredLocations: z.array(preferredLocationSchema).optional().default([]),
  whatsappOptIn: z.boolean().optional().default(false),
});

// GET /api/worker/profile
router.get('/profile', authenticate, requireRole('worker'), async (req, res, next) => {
  try {
    const profile = await WorkerProfile.findOne({ userId: req.user._id }).populate(
      'categories'
    );
    const subscription = await getActiveSubscription(req.user._id);
    return res.json({ profile, subscription });
  } catch (err) {
    next(err);
  }
});

// PUT /api/worker/profile
router.put('/profile', authenticate, requireRole('worker'), async (req, res, next) => {
  try {
    const parsed = updateProfileSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0].message });
    }

    const data = parsed.data;
    const existing = await WorkerProfile.findOne({ userId: req.user._id });
    const prevOptIn = existing?.whatsappOptIn ?? null;

    const profile = await WorkerProfile.findOneAndUpdate(
      { userId: req.user._id },
      {
        userId: req.user._id,
        name: data.name,
        ...(data.dob ? { dob: new Date(data.dob) } : {}),
        ...(data.gender ? { gender: data.gender } : {}),
        ...(data.highestEducation ? { highestEducation: data.highestEducation } : {}),
        ...(data.address ? { address: data.address } : {}),
        whatsappNumber: data.whatsappNumber || req.user.mobile,
        categories: data.categories,
        skills: data.skills,
        experienceYears: data.experienceYears,
        preferredLocations: data.preferredLocations,
        whatsappOptIn: data.whatsappOptIn,
      },
      { upsert: true, new: true, runValidators: true }
    ).populate('categories');

    if (data.email !== undefined) {
      await User.findByIdAndUpdate(req.user._id, {
        email: data.email ? data.email.toLowerCase() : undefined,
      });
    }

    if (prevOptIn !== data.whatsappOptIn) {
      await Consent.create({
        userId: req.user._id,
        type: 'whatsapp_alerts',
        granted: data.whatsappOptIn,
        source: 'profile_update',
        ipAddress: req.ip || '',
        userAgent: req.get('user-agent') || '',
      });
    }

    return res.json({ profile });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/worker/account (DPDP account deletion)
router.delete('/account', authenticate, requireRole('worker'), async (req, res, next) => {
  try {
    await User.findByIdAndUpdate(req.user._id, {
      deletedAt: new Date(),
      mobile: undefined,
      isBlocked: true,
    });
    await WorkerProfile.findOneAndUpdate(
      { userId: req.user._id },
      {
        name: 'Deleted Worker',
        whatsappNumber: '',
        whatsappOptIn: false,
        preferredLocations: [],
        skills: [],
      }
    );
    await Consent.create({
      userId: req.user._id,
      type: 'whatsapp_alerts',
      granted: false,
      source: 'profile_update',
      ipAddress: req.ip || '',
      userAgent: req.get('user-agent') || '',
    });

    return res.json({ message: 'Account deleted successfully' });
  } catch (err) {
    next(err);
  }
});

export default router;
