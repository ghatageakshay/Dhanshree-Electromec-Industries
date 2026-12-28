import test from 'node:test';
import assert from 'node:assert/strict';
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
