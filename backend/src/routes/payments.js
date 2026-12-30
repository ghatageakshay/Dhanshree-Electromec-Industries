import crypto from 'crypto';
import express from 'express';
import { z } from 'zod';
import { env } from '../config/env.js';
import {
  authenticate,
  authenticateRegistration,
  getActiveSubscription,
  requireRole,
} from '../middleware/auth.js';
import { Package, Payment } from '../models/index.js';
import {
  activateSubscriptionForPayment,
  getRegistrationFeeDetails,
  verifyRazorpaySignature,
} from '../services/paymentService.js';

const router = express.Router();

// POST /api/payments/registration/create-order
router.post('/registration/create-order', authenticateRegistration, async (req, res, next) => {
  try {
    const fee = getRegistrationFeeDetails();
    if (!fee) return res.status(503).json({ error: 'Registration payments are currently unavailable' });

    let orderId = `order_mock_registration_${crypto.randomBytes(6).toString('hex')}`;
    if (fee.provider === 'razorpay') {
      const auth = Buffer.from(`${env.razorpayKeyId}:${env.razorpayKeySecret}`).toString('base64');
      const rzpRes = await fetch('https://api.razorpay.com/v1/orders', {
        method: 'POST',
        headers: {
          Authorization: `Basic ${auth}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          amount: fee.amountInr * 100,
          currency: 'INR',
          receipt: `reg_${Date.now()}`,
        }),
      });
      const rzpData = await rzpRes.json();
      if (!rzpRes.ok) {
        return res.status(502).json({ error: rzpData.error?.description || 'Razorpay order failed' });
      }
      orderId = rzpData.id;
    }

    await req.registrationUser.updateOne({
      $set: {
        pendingRegistrationOrderId: orderId,
        pendingRegistrationAmountInr: fee.amountInr,
      },
    });

    return res.status(201).json({
      orderId,
      amountPaise: fee.amountInr * 100,
      amountInr: fee.amountInr,
      currency: 'INR',
      keyId: env.razorpayKeyId || 'rzp_test_mock',
      mockMode: fee.provider === 'mock',
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/payments/create-order
router.post('/create-order', authenticate, requireRole('worker'), async (req, res, next) => {
  try {
    const schema = z.object({ packageId: z.string().min(1) });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0].message });
    }

    const pkg = await Package.findOne({ _id: parsed.data.packageId, isActive: true });
    if (!pkg) {
      return res.status(404).json({ error: 'Package not found or inactive' });
    }

    let orderId = `order_mock_${crypto.randomBytes(6).toString('hex')}`;
    if (!env.mockPayments && env.razorpayKeyId && env.razorpayKeySecret) {
      const auth = Buffer.from(`${env.razorpayKeyId}:${env.razorpayKeySecret}`).toString('base64');
      const rzpRes = await fetch('https://api.razorpay.com/v1/orders', {
        method: 'POST',
        headers: {
          Authorization: `Basic ${auth}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          amount: pkg.priceInr * 100,
          currency: 'INR',
          receipt: `de_${Date.now()}`,
        }),
      });
      const rzpData = await rzpRes.json();
      if (!rzpRes.ok) {
        return res.status(502).json({ error: rzpData.error?.description || 'Razorpay order failed' });
      }
      orderId = rzpData.id;
    }

    const payment = await Payment.create({
      userId: req.user._id,
      packageId: pkg._id,
      amountInr: pkg.priceInr,
      provider: 'razorpay',
      razorpayOrderId: orderId,
      status: 'created',
    });

    return res.status(201).json({
      paymentId: payment._id,
      orderId,
      amountPaise: pkg.priceInr * 100,
      currency: 'INR',
      keyId: env.razorpayKeyId || 'rzp_test_mock',
      mockMode: env.mockPayments,
      package: pkg,
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/payments/verify
router.post('/verify', authenticate, requireRole('worker'), async (req, res, next) => {
  try {
    const schema = z.object({
      razorpay_order_id: z.string().min(1),
      razorpay_payment_id: z.string().min(1),
      razorpay_signature: z.string().min(1),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid payment verification payload' });
    }

    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = parsed.data;

    if (!env.mockPayments) {
      const valid = verifyRazorpaySignature(
        razorpay_order_id,
        razorpay_payment_id,
        razorpay_signature,
        env.razorpayKeySecret
      );
      if (!valid) {
        return res.status(400).json({ error: 'Invalid payment signature' });
      }
    }

    const result = await activateSubscriptionForPayment({
      razorpayOrderId: razorpay_order_id,
      razorpayPaymentId: razorpay_payment_id,
      razorpaySignature: razorpay_signature,
    });

    return res.json({
      message: result.duplicate ? 'Payment already processed' : 'Subscription activated',
      duplicate: result.duplicate,
      payment: result.payment,
      subscription: result.subscription,
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/payments/webhook (Razorpay server-to-server webhook)
router.post('/webhook', async (req, res, next) => {
  try {
    if (!env.mockPayments && env.razorpayWebhookSecret) {
      const sig = req.get('x-razorpay-signature') || '';
      const expected = crypto
        .createHmac('sha256', env.razorpayWebhookSecret)
        .update(JSON.stringify(req.body))
        .digest('hex');
      if (sig !== expected) {
        return res.status(400).json({ error: 'Invalid webhook signature' });
      }
    }

    const event = req.body?.event;
    if (event === 'payment.captured') {
      const entity = req.body?.payload?.payment?.entity;
      if (entity?.order_id && entity?.id) {
        await activateSubscriptionForPayment({
          razorpayOrderId: entity.order_id,
          razorpayPaymentId: entity.id,
        });
      }
    }

    return res.json({ received: true });
  } catch (err) {
    next(err);
  }
});

// GET /api/payments/my
router.get('/my', authenticate, requireRole('worker'), async (req, res, next) => {
  try {
    const [payments, subscription] = await Promise.all([
      Payment.find({ userId: req.user._id })
        .populate('packageId')
        .sort({ createdAt: -1 }),
      getActiveSubscription(req.user._id),
    ]);
    return res.json({ payments, subscription });
  } catch (err) {
    next(err);
  }
});

export default router;
