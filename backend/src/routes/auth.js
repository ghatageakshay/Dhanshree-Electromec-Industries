import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import express from 'express';
import { z } from 'zod';
import { env } from '../config/env.js';
import {
  authenticate,
  authenticateRegistration,
  getActiveSubscription,
  signToken,
} from '../middleware/auth.js';
import {
  adminLoginLimiter,
  authVerifyLimiter,
  otpRequestLimiter,
} from '../middleware/rateLimit.js';
import { AuditLog, Consent, User, WorkerProfile } from '../models/index.js';
import {
  getRegistrationFee,
  getRegistrationFeeDetails,
  verifyRazorpaySignature,
} from '../services/paymentService.js';
import {
  addressSchema,
  dobSchema,
  genderSchema,
  preferredLocationSchema,
} from '../utils/validation.js';

const router = express.Router();

const mobileSchema = z
  .string()
  .trim()
  .regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit Indian mobile number');

const requestOtpSchema = z.object({
  mobile: mobileSchema,
});

const verifyOtpSchema = z.object({
  mobile: mobileSchema,
  otp: z.string().trim().regex(/^\d{6}$/, 'OTP must be 6 digits'),
  email: z.string().trim().email('Invalid email address').optional().or(z.literal('')),
  name: z.string().trim().min(2, 'Full name is required').max(120).optional(),
  dob: dobSchema.optional(),
  gender: genderSchema.optional(),
  highestEducation: z.string().trim().min(2, 'Highest education is required').max(80).optional(),
  address: addressSchema.optional(),
  categories: z.array(z.string().trim().min(1)).optional(),
  preferredLocations: z.array(preferredLocationSchema).optional(),
  whatsappConsent: z.boolean().optional(),
  termsAccepted: z.boolean().optional(),
  registrationPayment: z.object({
    provider: z.literal('mock'),
    method: z.enum(['upi', 'card']),
    amountInr: z.number().int().positive(),
    confirmed: z.literal(true),
  }).optional(),
  preferredLanguage: z.enum(['mr', 'en']).optional(),
});

const completeRegistrationSchema = z.object({
  email: z.string().trim().email('Invalid email address').optional().or(z.literal('')),
  name: z.string().trim().min(2, 'Full name is required').max(120),
  dob: dobSchema,
  gender: genderSchema,
  highestEducation: z.string().trim().min(2, 'Highest education is required').max(80),
  address: addressSchema,
  categories: z.array(z.string().trim().min(1)).min(1, 'Select at least one job interest'),
  preferredLocations: z.array(preferredLocationSchema).min(1, 'Select at least one preferred location'),
  whatsappConsent: z.boolean().optional(),
  termsAccepted: z.literal(true),
  preferredLanguage: z.enum(['mr', 'en']).optional(),
  payment: z.object({
    provider: z.enum(['mock', 'razorpay']),
    amountInr: z.number().int().positive(),
    orderId: z.string().trim().min(1),
    paymentId: z.string().trim().min(1),
    signature: z.string().trim().optional(),
    method: z.enum(['upi', 'card', 'netbanking', 'wallet', 'emi', 'razorpay']).optional(),
  }),
});

const adminLoginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(6),
});

function generateOtp() {
  return String(crypto.randomInt(100000, 999999));
}

async function sendSmsOtp(mobile, otp) {
  if (!env.smsUsername || !env.smsAuthKey || !env.smsSenderId) {
    throw new Error('SMS gateway is not configured');
  }
  const message = `Your Verification Code for login is ${otp}. - Expertskill Technology.`;
  const params = new URLSearchParams({
    user: env.smsUsername,
    key: env.smsAuthKey,
    mobile: `+91${mobile}`,
    message,
    accusage: env.smsAccUsage,
    senderid: env.smsSenderId,
  });
  const smsRes = await fetch(`${env.smsApiUrl}?${params.toString()}`);
  const smsText = await smsRes.text();
  if (!smsRes.ok || !smsText.toLowerCase().includes('success')) {
    console.error('Dove-SMS error:', smsText);
    const err = new Error('Failed to send OTP via SMS. Please try again.');
    err.status = 502;
    throw err;
  }
}

// POST /api/auth/worker/request-otp
router.post('/worker/request-otp', otpRequestLimiter, async (req, res, next) => {
  try {
    const parsed = requestOtpSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0].message });
    }

    const { mobile } = parsed.data;
    let user = await User.findOne({ mobile, deletedAt: null });

    if (user && user.isBlocked) {
      return res.status(403).json({ error: 'Account is blocked. Contact admin.' });
    }

    if (!user) {
      user = new User({ role: 'worker', mobile, accountStatus: 'pending' });
    }

    const otp = generateOtp();
    user.otpHash = await bcrypt.hash(otp, 10);
    user.otpExpiresAt = new Date(Date.now() + 5 * 60 * 1000);
    user.otpAttempts = 0;
    await user.save();

    const existingProfile = await WorkerProfile.findOne({ userId: user._id });

    if (env.mockOtp) {
      console.log(`[MOCK OTP] Worker ${mobile}: ${otp}`);
    } else {
      await sendSmsOtp(mobile, otp);
    }

    return res.json({
      message: 'OTP sent successfully',
      isNewUser: !existingProfile,
      expiresInSeconds: 300,
      ...(env.mockOtp && env.nodeEnv !== 'production' ? { devOtp: otp } : {}),
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/worker/verify-registration-otp
// Verifies the phone before showing the registration form. No account/profile is activated here.
router.post('/worker/verify-registration-otp', authVerifyLimiter, async (req, res, next) => {
  try {
    const parsed = z.object({ mobile: mobileSchema, otp: z.string().trim().regex(/^\d{6}$/, 'OTP must be 6 digits') }).safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0].message });

    const { mobile, otp } = parsed.data;
    const user = await User.findOne({ mobile, deletedAt: null }).select(
      '+otpHash +otpExpiresAt +otpAttempts'
    );
    if (!user || !user.otpHash || !user.otpExpiresAt) {
      return res.status(400).json({ error: 'Please request a new OTP first' });
    }
    if (user.isBlocked) return res.status(403).json({ error: 'Account is blocked. Contact admin.' });
    if (user.accountStatus === 'active' && await WorkerProfile.exists({ userId: user._id })) {
      return res.status(409).json({ error: 'This number is already registered. Please use login.' });
    }
    if (user.otpAttempts >= 5) {
      return res.status(429).json({ error: 'Too many invalid attempts. Request a new OTP.' });
    }
    if (user.otpExpiresAt < new Date()) {
      return res.status(400).json({ error: 'OTP has expired. Request a new OTP.' });
    }

    const valid = await bcrypt.compare(otp, user.otpHash);
    if (!valid) {
      user.otpAttempts += 1;
      await user.save();
      return res.status(400).json({ error: 'Invalid OTP' });
    }

    user.otpHash = undefined;
    user.otpExpiresAt = undefined;
    user.otpAttempts = 0;
    user.registrationVerifiedAt = new Date();
    user.accountStatus = 'pending';
    await user.save();

    const fee = getRegistrationFeeDetails();
    if (!fee) return res.status(503).json({ error: 'Registration payments are currently unavailable' });

    return res.json({
      message: 'Phone number verified',
      registrationToken: signToken(
        { sub: user._id.toString(), role: 'worker', purpose: 'registration' },
        '15m'
      ),
      fee,
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/worker/complete-registration
// Creates the profile and activates the account only after payment verification.
router.post('/worker/complete-registration', authenticateRegistration, async (req, res, next) => {
  try {
    const parsed = completeRegistrationSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0].message });

    const data = parsed.data;
    const user = req.registrationUser;
    if (await WorkerProfile.exists({ userId: user._id })) {
      return res.status(409).json({ error: 'Registration is already complete' });
    }

    const fee = getRegistrationFeeDetails();
    if (!fee) return res.status(503).json({ error: 'Registration payments are currently unavailable' });
    if (data.payment.amountInr !== fee.amountInr) {
      return res.status(409).json({ error: 'The registration fee changed. Review the new amount.' });
    }
    if (!user.pendingRegistrationOrderId || data.payment.orderId !== user.pendingRegistrationOrderId) {
      return res.status(400).json({ error: 'Registration payment order is invalid or expired' });
    }

    if (fee.provider === 'razorpay') {
      if (data.payment.provider !== 'razorpay' || !data.payment.signature) {
        return res.status(400).json({ error: 'Razorpay payment verification is required' });
      }
      const valid = verifyRazorpaySignature(
        data.payment.orderId,
        data.payment.paymentId,
        data.payment.signature,
        env.razorpayKeySecret
      );
      if (!valid) return res.status(400).json({ error: 'Invalid Razorpay payment signature' });
    } else if (data.payment.provider !== 'mock') {
      return res.status(400).json({ error: 'Invalid registration payment provider' });
    }

    if (data.email) {
      const emailOwner = await User.findOne({ email: data.email.toLowerCase(), _id: { $ne: user._id } });
      if (emailOwner) return res.status(400).json({ error: 'Email is already registered to another account' });
    }

    const receipt = {
      provider: data.payment.provider,
      amountInr: fee.amountInr,
      method: data.payment.method || (data.payment.provider === 'razorpay' ? 'razorpay' : 'upi'),
      reference: data.payment.paymentId,
      confirmedAt: new Date(),
    };
    const profile = await WorkerProfile.create({
      userId: user._id,
      registrationPayment: receipt,
      name: data.name,
      dob: new Date(data.dob),
      gender: data.gender,
      highestEducation: data.highestEducation,
      address: data.address,
      categories: data.categories,
      preferredLocations: data.preferredLocations,
      whatsappNumber: user.mobile,
      whatsappOptIn: data.whatsappConsent !== undefined ? Boolean(data.whatsappConsent) : true,
    });

    const updatedUser = await User.findByIdAndUpdate(
      user._id,
      {
        $set: {
          accountStatus: 'active',
          lastLoginAt: new Date(),
          registrationVerifiedAt: null,
          ...(data.preferredLanguage && { preferredLanguage: data.preferredLanguage }),
          ...(data.email && { email: data.email.toLowerCase() }),
        },
        $unset: { pendingRegistrationOrderId: 1, pendingRegistrationAmountInr: 1 },
      },
      { new: true }
    );

    const ipAddress = req.ip || '';
    const userAgent = req.get('user-agent') || '';
    await Consent.insertMany([
      {
        userId: user._id,
        type: 'whatsapp_alerts',
        granted: data.whatsappConsent !== undefined ? Boolean(data.whatsappConsent) : true,
        source: 'registration',
        ipAddress,
        userAgent,
      },
      {
        userId: user._id,
        type: 'terms_privacy',
        granted: true,
        source: 'registration',
        ipAddress,
        userAgent,
      },
    ]);

    const token = signToken({ sub: user._id.toString(), role: user.role, purpose: 'access' });
    const subscription = await getActiveSubscription(user._id);
    return res.status(201).json({
      token,
      registrationPayment: receipt,
      user: {
        id: updatedUser._id,
        role: updatedUser.role,
        mobile: updatedUser.mobile,
        preferredLanguage: updatedUser.preferredLanguage,
      },
      profile,
      subscription,
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/worker/verify-otp
router.post('/worker/verify-otp', authVerifyLimiter, async (req, res, next) => {
  try {
    const parsed = verifyOtpSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0].message });
    }

    const {
      mobile,
      otp,
      email,
      name,
      dob,
      gender,
      highestEducation,
      address,
      categories,
      preferredLocations,
      whatsappConsent,
      termsAccepted,
      registrationPayment,
      preferredLanguage,
    } = parsed.data;

    const user = await User.findOne({ mobile, deletedAt: null }).select(
      '+otpHash +otpExpiresAt +otpAttempts'
    );

    if (!user || !user.otpHash || !user.otpExpiresAt) {
      return res.status(400).json({ error: 'Please request a new OTP first' });
    }
    if (user.isBlocked) {
      return res.status(403).json({ error: 'Account is blocked. Contact admin.' });
    }
    if (user.otpAttempts >= 5) {
      return res.status(429).json({ error: 'Too many invalid attempts. Request a new OTP.' });
    }
    if (user.otpExpiresAt < new Date()) {
      return res.status(400).json({ error: 'OTP has expired. Request a new OTP.' });
    }

    const valid = await bcrypt.compare(otp, user.otpHash);
    if (!valid) {
      user.otpAttempts += 1;
      await user.save();
      return res.status(400).json({ error: 'Invalid OTP' });
    }

    let profile = await WorkerProfile.findOne({ userId: user._id });
    let receipt;
    if (!profile) {
      if (!name || !dob || !gender || !highestEducation || !address) {
        return res.status(400).json({
          error: 'Full name, DOB (18+), gender, education, and address are required for registration',
        });
      }
      if (!categories || categories.length === 0) {
        return res.status(400).json({ error: 'Select at least one job interest' });
      }
      if (!preferredLocations || preferredLocations.length === 0) {
        return res.status(400).json({ error: 'Select at least one preferred location' });
      }
      if (termsAccepted !== true) {
        return res.status(400).json({ error: 'Please accept Terms and Privacy Policy' });
      }

      const fee = getRegistrationFee();
      if (!fee) {
        return res.status(503).json({ error: 'Registration payments are currently unavailable' });
      }
      if (!registrationPayment) {
        return res.status(400).json({ error: 'Please confirm the current registration fee' });
      }
      if (registrationPayment.amountInr !== fee.amountInr) {
        return res.status(409).json({ error: 'The registration fee changed. Review the new amount.' });
      }
      receipt = {
        ...fee,
        method: registrationPayment.method,
        reference: `REG-MOCK-${crypto.randomUUID()}`,
        confirmedAt: new Date(),
      };

      if (email) {
        const emailOwner = await User.findOne({
          email: email.toLowerCase(),
          _id: { $ne: user._id },
        });
        if (emailOwner) {
          return res.status(400).json({ error: 'Email is already registered to another account' });
        }
      }
    }

    // Consume the OTP once, only after a new worker's form and fee are valid.
    const verifiedUser = await User.findOneAndUpdate(
      {
        _id: user._id,
        deletedAt: null,
        isBlocked: false,
        otpHash: user.otpHash,
        otpExpiresAt: { $gt: new Date() },
        otpAttempts: { $lt: 5 },
      },
      {
        $unset: { otpHash: 1, otpExpiresAt: 1 },
        $set: {
          otpAttempts: 0,
          lastLoginAt: new Date(),
          ...(preferredLanguage && { preferredLanguage }),
          ...(!profile && email && { email: email.toLowerCase() }),
        },
      },
      { new: true }
    );
    if (!verifiedUser) {
      return res.status(400).json({ error: 'Please request a new OTP first' });
    }

    if (!profile) {
      profile = await WorkerProfile.create({
        userId: user._id,
        registrationPayment: receipt,
        name,
        dob: new Date(dob),
        gender,
        highestEducation,
        address,
        categories,
        preferredLocations,
        whatsappNumber: mobile,
        whatsappOptIn: whatsappConsent !== undefined ? Boolean(whatsappConsent) : true,
      });

      const ipAddress = req.ip || '';
      const userAgent = req.get('user-agent') || '';
      const consentsToLog = [
        {
          userId: user._id,
          type: 'whatsapp_alerts',
          granted: whatsappConsent !== undefined ? Boolean(whatsappConsent) : true,
          source: 'registration',
          ipAddress,
          userAgent,
        },
      ];
      if (typeof termsAccepted === 'boolean') {
        consentsToLog.push({
          userId: user._id,
          type: 'terms_privacy',
          granted: termsAccepted,
          source: 'registration',
          ipAddress,
          userAgent,
        });
      }
      await Consent.insertMany(consentsToLog);
    }

    const token = signToken({ sub: user._id.toString(), role: user.role, purpose: 'access' });
    const subscription = await getActiveSubscription(user._id);

    return res.json({
      token,
      registrationPayment: receipt,
      user: {
        id: user._id,
        role: user.role,
        mobile: user.mobile,
        preferredLanguage: verifiedUser.preferredLanguage,
      },
      profile,
      subscription,
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/admin/login (Email + Password -> Admin JWT)
router.post('/admin/login', adminLoginLimiter, async (req, res, next) => {
  try {
    const parsed = adminLoginSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0].message });
    }

    const { email, password } = parsed.data;
    const admin = await User.findOne({
      email: email.toLowerCase(),
      role: 'admin',
      deletedAt: null,
    }).select('+passwordHash');

    if (!admin || !admin.passwordHash) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }
    if (admin.isBlocked) {
      return res.status(403).json({ error: 'Admin account is blocked' });
    }

    const validPassword = await bcrypt.compare(password, admin.passwordHash);
    if (!validPassword) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    admin.twoFactorOtpHash = undefined;
    admin.twoFactorOtpExpiresAt = undefined;
    admin.lastLoginAt = new Date();
    await admin.save();

    await AuditLog.create({
      actorId: admin._id,
      action: 'ADMIN_LOGIN',
      targetCollection: 'users',
      targetId: admin._id,
      ipAddress: req.ip || '',
    });

    const token = signToken({ sub: admin._id.toString(), role: 'admin', purpose: 'access' });
    return res.json({
      token,
      user: {
        id: admin._id,
        role: admin.role,
        email: admin.email,
        mobile: admin.mobile,
        preferredLanguage: admin.preferredLanguage,
      },
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/auth/me
router.get('/me', authenticate, async (req, res, next) => {
  try {
    const profile =
      req.user.role === 'worker'
        ? await WorkerProfile.findOne({ userId: req.user._id }).populate('categories')
        : null;
    const subscription =
      req.user.role === 'worker' ? await getActiveSubscription(req.user._id) : null;

    return res.json({
      user: {
        id: req.user._id,
        role: req.user.role,
        mobile: req.user.mobile,
        email: req.user.email,
        preferredLanguage: req.user.preferredLanguage,
      },
      profile,
      subscription,
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/logout
router.post('/logout', authenticate, async (req, res) => {
  return res.json({ message: 'Logged out successfully' });
});

export default router;
