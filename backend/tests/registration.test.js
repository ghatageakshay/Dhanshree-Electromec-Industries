import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import bcrypt from 'bcryptjs';
import { createApp } from '../src/app.js';
import { env } from '../src/config/env.js';
import { Consent, Subscription, User, WorkerProfile } from '../src/models/index.js';
import {
  addressSchema,
  calculateAge,
  dobSchema,
  isAtLeast18,
} from '../src/utils/validation.js';

test('isAtLeast18 validates age >= 18 and rejects under-18 DOB', () => {
  const refNow = new Date('2026-12-25T00:00:00Z');
  assert.equal(calculateAge('2008-12-25', refNow), 18);
  assert.equal(isAtLeast18('2008-12-25', refNow), true);
  assert.equal(isAtLeast18('2008-12-26', refNow), false);
  assert.equal(isAtLeast18('2015-01-01', refNow), false);

  assert.equal(dobSchema.safeParse('2012-05-01').success, false);
  assert.equal(dobSchema.safeParse('1998-06-15').success, true);
});

test('addressSchema validates 6-digit Indian PIN code and required district', () => {
  const valid = addressSchema.safeParse({
    line: '12 MIDC Road, Shivaji Nagar',
    pincode: '431601',
    state: 'Maharashtra',
    district: 'Nanded',
    taluka: 'Nanded',
    city: 'Nanded',
  });
  assert.equal(valid.success, true);

  const badPin = addressSchema.safeParse({
    line: '12 MIDC Road',
    pincode: '01234',
    state: 'Maharashtra',
    district: 'Nanded',
  });
  assert.equal(badPin.success, false);
});

test('only first-time workers must confirm the server-priced mock fee after consent', async (t) => {
  const original = { mockPayments: env.mockPayments, registrationFeeInr: env.registrationFeeInr };
  t.after(() => Object.assign(env, original));
  env.mockPayments = true;
  env.registrationFeeInr = 399;

  const otp = '123456';
  const user = new User({
    mobile: '9000000001',
    otpHash: await bcrypt.hash(otp, 4),
    otpExpiresAt: new Date(Date.now() + 300000),
  });
  let profile = null;
  t.mock.method(User, 'findOne', () => ({ select: async () => user }));
  const consumeOtp = t.mock.method(User, 'findOneAndUpdate', async () => user);
  t.mock.method(WorkerProfile, 'findOne', async () => profile);
  const createProfile = t.mock.method(WorkerProfile, 'create', async (data) => {
    profile = new WorkerProfile(data);
    await profile.validate();
    return profile;
  });
  t.mock.method(Consent, 'insertMany', async () => []);
  t.mock.method(Subscription, 'findOne', () => ({ sort: () => ({ populate: async () => null }) }));

  const server = createApp().listen(0, '127.0.0.1');
  t.after(() => server.close());
  await once(server, 'listening');
  const api = `http://127.0.0.1:${server.address().port}/api`;
  const { fee } = await (await fetch(`${api}/public/registration-fee`)).json();
  assert.deepEqual(fee, { provider: 'mock', amountInr: 399 });
  const verify = (body) => fetch(`${api}/auth/worker/verify-otp`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ mobile: user.mobile, otp, ...body }),
  });
  const details = {
    name: 'Test Worker', dob: '1998-06-15', gender: 'male', highestEducation: 'ITI',
    address: { line: 'MIDC Road', pincode: '431601', district: 'Nanded' },
    categories: ['6148fd10bfc4e09493c17ec0'],
    preferredLocations: [{ state: 'Maharashtra', district: 'Nanded' }],
    termsAccepted: true,
  };
  const registrationPayment = { ...fee, method: 'upi', confirmed: true };
  const registration = { ...details, registrationPayment };
  assert.equal((await verify({ ...registration, termsAccepted: false })).status, 400);
  assert.equal((await verify(details)).status, 400);
  const cancelled = { ...registrationPayment, confirmed: false };
  assert.equal((await verify({ ...details, registrationPayment: cancelled })).status, 400);
  const unsupported = { ...registrationPayment, method: 'cash' };
  assert.equal((await verify({ ...details, registrationPayment: unsupported })).status, 400);
  const wrongAmount = { ...registrationPayment, amountInr: 1 };
  assert.equal((await verify({ ...details, registrationPayment: wrongAmount })).status, 409);
  env.mockPayments = false;
  assert.equal((await verify(registration)).status, 503);
  assert.equal(consumeOtp.mock.callCount(), 0);
  assert.equal(createProfile.mock.callCount(), 0);

  env.mockPayments = true;
  const result = await verify(registration);
  assert.equal(result.status, 200);
  const data = await result.json();
  assert.equal(data.subscription, null);
  assert.equal(data.registrationPayment.amountInr, 399);
  assert.equal(data.registrationPayment.provider, 'mock');
  assert.equal(data.registrationPayment.method, 'upi');
  assert.match(data.registrationPayment.reference, /^REG-MOCK-/);
  assert.deepEqual(data.profile.registrationPayment, data.registrationPayment);

  env.mockPayments = false;
  const login = await verify({});
  assert.equal(login.status, 200);
  assert.equal((await login.json()).registrationPayment, undefined);
  assert.equal(createProfile.mock.callCount(), 1);
});
