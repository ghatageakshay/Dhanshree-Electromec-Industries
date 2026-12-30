import test from 'node:test';
import assert from 'node:assert/strict';
import { sanitizeJobForAccess, workerJobFilter } from '../src/routes/jobs.js';

test('worker job matching requires a chosen category and one saved district or taluka', () => {
  const query = workerJobFilter({
    categories: [{ _id: 'wiring' }, { _id: 'solar' }],
    preferredLocations: [
      { state: 'Maharashtra', district: 'Nanded', taluka: 'Loha' },
      { state: 'Maharashtra', district: 'Latur', taluka: '' },
    ],
  });
  assert.deepEqual(query, {
    category: { $in: ['wiring', 'solar'] },
    $or: [
      { 'location.state': 'Maharashtra', 'location.district': 'Nanded', 'location.taluka': 'Loha' },
      { 'location.state': 'Maharashtra', 'location.district': 'Latur' },
    ],
  });
});

test('workers without saved categories or locations receive no jobs', () => {
  const noJobs = { category: { $in: [] } };
  assert.deepEqual(workerJobFilter(), noJobs);
  assert.deepEqual(workerJobFilter({ categories: [{ _id: 'solar' }] }), noJobs);
  assert.deepEqual(workerJobFilter({ preferredLocations: [{ district: 'Latur' }] }), noJobs);
});

const sampleJob = {
  _id: '65f000000000000000000001',
  title: '11kV HT Line Erection',
  category: { _id: '65f000000000000000000002', nameEn: 'LT and HT Works' },
  location: { state: 'Maharashtra', district: 'Nanded', taluka: 'Nanded', city: 'Nanded' },
  status: 'new',
  createdAt: new Date('2026-12-24T10:00:00Z'),
  description: 'Secret full job description',
  payRange: '₹20,000/mo',
  vacancies: 5,
  startDate: new Date('2026-12-25T00:00:00Z'),
  endDate: new Date('2027-01-25T00:00:00Z'),
  contactPerson: 'दत्ता बरेवाड',
  contactPhone: '7620260516',
};

test('sanitizeJobForAccess strips locked details when worker has no active plan', () => {
  const locked = sanitizeJobForAccess(sampleJob, false);
  assert.equal(locked.isLocked, true);
  assert.equal(locked.title, sampleJob.title);
  assert.deepEqual(locked.location, sampleJob.location);
  assert.equal(locked.description, undefined);
  assert.equal(locked.payRange, undefined);
  assert.equal(locked.vacancies, undefined);
  assert.equal(locked.contactPerson, undefined);
  assert.equal(locked.contactPhone, undefined);
});

test('sanitizeJobForAccess returns full details when worker has active subscription', () => {
  const unlocked = sanitizeJobForAccess(sampleJob, true);
  assert.equal(unlocked.isLocked, false);
  assert.equal(unlocked.description, sampleJob.description);
  assert.equal(unlocked.payRange, sampleJob.payRange);
  assert.equal(unlocked.vacancies, sampleJob.vacancies);
  assert.equal(unlocked.contactPerson, sampleJob.contactPerson);
  assert.equal(unlocked.contactPhone, sampleJob.contactPhone);
});
