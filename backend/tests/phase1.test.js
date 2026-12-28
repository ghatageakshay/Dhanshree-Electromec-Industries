import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AuditLog,
  Category,
  Consent,
  Job,
  Location,
  MessageLog,
  Package,
  Payment,
  Subscription,
  User,
  WorkerProfile,
} from '../src/models/index.js';

test('All 11 required MongoDB collections are registered', () => {
  const models = [
    User,
    WorkerProfile,
    Location,
    Category,
    Job,
    Package,
    Subscription,
    Payment,
    MessageLog,
    Consent,
    AuditLog,
  ];
  assert.equal(models.length, 11);
  for (const Model of models) {
    assert.ok(Model.modelName, 'Model must have a name');
  }
});

test('Required unique and query indexes exist on schemas', () => {
  const userIndexes = User.schema.indexes();
  assert.ok(
    userIndexes.some(([fields, opts]) => fields.mobile === 1 && opts.unique === true),
    'User must have unique mobile index'
  );

  const paymentIndexes = Payment.schema.indexes();
  assert.ok(
    paymentIndexes.some(
      ([fields, opts]) => fields.razorpayPaymentId === 1 && opts.unique === true
    ),
    'Payment must have unique razorpayPaymentId index'
  );

  const messageLogIndexes = MessageLog.schema.indexes();
  assert.ok(
    messageLogIndexes.some(
      ([fields, opts]) =>
        fields.jobId === 1 && fields.userId === 1 && opts.unique === true
    ),
    'MessageLog must have unique jobId + userId index'
  );

  const jobIndexes = Job.schema.indexes();
  assert.ok(
    jobIndexes.some(([fields]) => fields.category === 1),
    'Job must have category index'
  );
  assert.ok(
    jobIndexes.some(([fields]) => fields['location.district'] === 1),
    'Job must have location index'
  );

  const subIndexes = Subscription.schema.indexes();
  assert.ok(
    subIndexes.some(([fields]) => fields.endDate === 1),
    'Subscription must have endDate index'
  );
});
