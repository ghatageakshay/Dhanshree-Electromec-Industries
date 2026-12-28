import mongoose from 'mongoose';

const packageSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
    },
    nameEn: { type: String, required: true, trim: true },
    nameMr: { type: String, required: true, trim: true },
    durationDays: { type: Number, required: true, min: 1 },
    priceInr: { type: Number, required: true, min: 0 },
    featuresEn: [{ type: String, trim: true }],
    featuresMr: [{ type: String, trim: true }],
    isRecommended: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
  },
  {
    timestamps: true,
    collection: 'packages',
  }
);

packageSchema.index({ isActive: 1, durationDays: 1 });

export const Package = mongoose.model('Package', packageSchema);
