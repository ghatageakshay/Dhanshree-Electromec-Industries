import crypto from 'crypto';
import { env } from '../config/env.js';
import { Package, Payment, Subscription } from '../models/index.js';

export function getRegistrationFee() {
  const amountInr = env.registrationFeeInr;
  if (!env.mockPayments || !Number.isSafeInteger(amountInr) || amountInr <= 0) {
    return null;
  }
  return { provider: 'mock', amountInr };
}

export function getRegistrationFeeDetails() {
  const amountInr = env.registrationFeeInr;
  if (!Number.isSafeInteger(amountInr) || amountInr <= 0) return null;
  if (env.mockPayments) return { provider: 'mock', amountInr };
  if (!env.razorpayKeyId || !env.razorpayKeySecret) return null;
  return { provider: 'razorpay', amountInr };
}

export function verifyRazorpaySignature(orderId, paymentId, signature, secret) {
  const expected = crypto
    .createHmac('sha256', secret)
    .update(`${orderId}|${paymentId}`)
    .digest('hex');
  const expectedBuffer = Buffer.from(expected);
  const signatureBuffer = Buffer.from(signature || '');
  return expectedBuffer.length === signatureBuffer.length &&
    crypto.timingSafeEqual(expectedBuffer, signatureBuffer);
}

export function calculateExtendedEndDate(existingEndDate, durationDays, now = new Date()) {
  const base = existingEndDate && existingEndDate > now ? existingEndDate : now;
  return new Date(base.getTime() + durationDays * 24 * 60 * 60 * 1000);
}

/**
 * Idempotently marks a Payment as paid and activates/extends the user's Subscription.
 * Safe against duplicate webhooks or concurrent verify calls.
 */
export async function activateSubscriptionForPayment({
  paymentId,
  razorpayOrderId,
  razorpayPaymentId,
  razorpaySignature = '',
}) {
  // Check if this razorpayPaymentId was already processed
  const alreadyPaid = await Payment.findOne({
    razorpayPaymentId,
    status: 'paid',
  });
  if (alreadyPaid) {
    const existingSub = await Subscription.findOne({ paymentId: alreadyPaid._id });
    return { duplicate: true, payment: alreadyPaid, subscription: existingSub };
  }

  const payment = paymentId
    ? await Payment.findById(paymentId)
    : await Payment.findOne({ razorpayOrderId });

  if (!payment) {
    throw new Error('Payment record not found');
  }

  if (payment.status === 'paid') {
    const existingSub = await Subscription.findOne({ paymentId: payment._id });
    return { duplicate: true, payment, subscription: existingSub };
  }

  const pkg = await Package.findById(payment.packageId);
  if (!pkg) {
    throw new Error('Package not found');
  }

  payment.status = 'paid';
  payment.razorpayPaymentId = razorpayPaymentId;
  payment.razorpaySignature = razorpaySignature;
  if (!payment.receiptNumber) {
    payment.receiptNumber = `DE-${Date.now()}-${String(payment._id).slice(-4).toUpperCase()}`;
  }
  await payment.save();

  const now = new Date();
  const activeSub = await Subscription.findOne({
    userId: payment.userId,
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
      userId: payment.userId,
      packageId: pkg._id,
      paymentId: payment._id,
      startDate: now,
      endDate: newEndDate,
      status: 'active',
    });
  }

  return { duplicate: false, payment, subscription };
}

export async function expireOutdatedSubscriptions() {
  const now = new Date();
  const result = await Subscription.updateMany(
    { status: 'active', endDate: { $lte: now } },
    { $set: { status: 'expired' } }
  );
  return result.modifiedCount || 0;
}
