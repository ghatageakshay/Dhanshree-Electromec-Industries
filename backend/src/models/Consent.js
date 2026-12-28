import mongoose from 'mongoose';

const consentSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    type: {
      type: String,
      enum: ['whatsapp_alerts', 'terms_privacy'],
      required: true,
    },
    granted: {
      type: Boolean,
      required: true,
    },
    source: {
      type: String,
      enum: ['registration', 'profile_update', 'whatsapp_stop', 'admin'],
      required: true,
    },
    ipAddress: { type: String, trim: true, default: '' },
    userAgent: { type: String, trim: true, default: '' },
    recordedAt: { type: Date, default: Date.now },
  },
  {
    timestamps: false,
    collection: 'consents',
  }
);

consentSchema.index({ userId: 1, type: 1, recordedAt: -1 });

export const Consent = mongoose.model('Consent', consentSchema);
