import mongoose from 'mongoose';

const subscriptionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    packageId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Package',
      required: true,
    },
    paymentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Payment',
      default: null,
    },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    status: {
      type: String,
      enum: ['active', 'expired', 'cancelled'],
      default: 'active',
    },
    grantedByAdmin: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    grantReason: { type: String, trim: true, default: '' },
  },
  {
    timestamps: true,
    collection: 'subscriptions',
  }
);

subscriptionSchema.index({ endDate: 1 });
subscriptionSchema.index({ userId: 1, status: 1, endDate: -1 });

export const Subscription = mongoose.model('Subscription', subscriptionSchema);
