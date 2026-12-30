import crypto from 'crypto';
import express from 'express';
import { z } from 'zod';
import { Category, CompanyContent, Job, Location, Package, ServiceEnquiry } from '../models/index.js';
import { getRegistrationFeeDetails } from '../services/paymentService.js';

const router = express.Router();

const serviceEnquirySchema = z.object({
  serviceId: z.string().min(1, 'Please select a service'),
  customerName: z.string().trim().min(2, 'Please enter your full name').max(120),
  phone: z.string().trim().regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit Indian mobile number'),
  email: z.string().trim().email('Invalid email address').optional().or(z.literal('')),
  district: z.string().trim().min(2, 'Please enter your district').max(80),
  taluka: z.string().trim().max(80).optional().default(''),
  address: z.string().trim().max(300).optional().default(''),
  requirementDetails: z.string().trim().min(10, 'Please describe your requirement (min 10 chars)').max(2000),
  preferredDate: z.string().optional().nullable(),
});

function generateEnquiryCode() {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const rand = crypto.randomBytes(2).toString('hex').toUpperCase();
  return `SE-${datePart}-${rand}`;
}

// POST /api/public/service-enquiries
router.post('/service-enquiries', async (req, res, next) => {
  try {
    const parsed = serviceEnquirySchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0].message });
    }
    const d = parsed.data;
    const service = await Category.findOne({ _id: d.serviceId, isActive: true });
    if (!service) {
      return res.status(404).json({ error: 'Selected service not found' });
    }

    const enquiryCode = generateEnquiryCode();
    const enquiry = await ServiceEnquiry.create({
      enquiryCode,
      serviceId: service._id,
      serviceNameEn: service.nameEn,
      serviceNameMr: service.nameMr,
      customerName: d.customerName,
      phone: d.phone,
      email: d.email || '',
      location: {
        district: d.district,
        taluka: d.taluka || '',
        address: d.address || '',
      },
      requirementDetails: d.requirementDetails,
      preferredDate: d.preferredDate ? new Date(d.preferredDate) : null,
      status: 'submitted',
      statusHistory: [{ status: 'submitted', note: 'Service enquiry submitted by customer' }],
    });

    return res.status(201).json({
      message: 'Service enquiry submitted successfully',
      enquiryCode: enquiry.enquiryCode,
      enquiry,
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/public/service-enquiries/track/:code
router.get('/service-enquiries/track/:code', async (req, res, next) => {
  try {
    const code = String(req.params.code || '').trim().toUpperCase();
    const enquiry = await ServiceEnquiry.findOne({ enquiryCode: code }).select(
      'enquiryCode serviceNameEn serviceNameMr location status quotationAmountInr statusHistory createdAt updatedAt'
    );
    if (!enquiry) {
      return res.status(404).json({ error: 'Enquiry not found with this tracking code' });
    }
    return res.json({ enquiry });
  } catch (err) {
    next(err);
  }
});

router.get('/registration-fee', (_req, res) => {
  res.json({ fee: getRegistrationFeeDetails() });
});

router.get('/active-jobs/count', async (req, res, next) => {
  try {
    const count = await Job.countDocuments({ status: { $in: ['new', 'ongoing'] } });
    res.json({ count });
  } catch (err) {
    next(err);
  }
});

router.get('/content', async (req, res, next) => {
  try {
    const content = await CompanyContent.findOne({ key: 'main' });
    res.json({ content });
  } catch (err) {
    next(err);
  }
});

router.get('/categories', async (req, res, next) => {
  try {
    const categories = await Category.find({ isActive: true }).sort({ order: 1 });
    res.json({ categories });
  } catch (err) {
    next(err);
  }
});

router.get('/locations', async (req, res, next) => {
  try {
    const locations = await Location.find({ isActive: true }).sort({
      state: 1,
      district: 1,
      taluka: 1,
      city: 1,
    });
    res.json({ locations });
  } catch (err) {
    next(err);
  }
});

router.get('/packages', async (req, res, next) => {
  try {
    const packages = await Package.find({ isActive: true }).sort({ durationDays: 1 });
    res.json({ packages });
  } catch (err) {
    next(err);
  }
});

export default router;
