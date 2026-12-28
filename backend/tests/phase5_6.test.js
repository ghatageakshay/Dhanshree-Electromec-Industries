import crypto from 'node:crypto';
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateExtendedEndDate,
  verifyRazorpaySignature,
} from '../src/services/paymentService.js';
import { doesLocationMatch } from '../src/services/whatsappService.js';

test('verifyRazorpaySignature validates authentic HMAC and rejects tampered signature', () => {
  const secret = 'test_secret_123';
  const orderId = 'order_abc';
  const paymentId = 'pay_xyz';
  const validSig = crypto
    .createHmac('sha256', secret)
    .update(`${orderId}|${paymentId}`)
    .digest('hex');

  assert.equal(verifyRazorpaySignature(orderId, paymentId, validSig, secret), true);
  const tamperedSig = validSig.replace(/^./, validSig[0] === 'a' ? 'b' : 'a');
  assert.equal(verifyRazorpaySignature(orderId, paymentId, tamperedSig, secret), false);
});

test('calculateExtendedEndDate extends from existing endDate when renewing before expiry', () => {
  const now = new Date('2026-12-01T00:00:00Z');
  const existingEnd = new Date('2026-12-15T00:00:00Z');
  const extended = calculateExtendedEndDate(existingEnd, 30, now);

  const expected = new Date(existingEnd.getTime() + 30 * 24 * 60 * 60 * 1000);
  assert.equal(extended.toISOString(), expected.toISOString());

  // When already expired, starts from now
  const expiredEnd = new Date('2026-11-01T00:00:00Z');
  const fresh = calculateExtendedEndDate(expiredEnd, 30, now);
  const expectedFresh = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
  assert.equal(fresh.toISOString(), expectedFresh.toISOString());
});

test('doesLocationMatch matches worker preferred locations accurately', () => {
  const workerLocs = [
    { state: 'Maharashtra', district: 'Nanded', taluka: 'Loha' },
    { state: 'Maharashtra', district: 'Latur', taluka: '' },
  ];

  assert.equal(
    doesLocationMatch(workerLocs, { state: 'Maharashtra', district: 'Nanded', taluka: 'Loha' }),
    true
  );
  assert.equal(
    doesLocationMatch(workerLocs, { state: 'Maharashtra', district: 'Nanded', taluka: 'Kinwat' }),
    false
  );
  assert.equal(
    doesLocationMatch(workerLocs, { state: 'Maharashtra', district: 'Latur', taluka: 'Ausa' }),
    true
  );
  assert.equal(
    doesLocationMatch(workerLocs, { state: 'Maharashtra', district: 'Pune', taluka: 'Pune City' }),
    false
  );
});
