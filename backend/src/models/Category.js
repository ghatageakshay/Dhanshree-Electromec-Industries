import mongoose from 'mongoose';

const categorySchema = new mongoose.Schema(
  {
    slug: { type: String, required: true, unique: true, trim: true, lowercase: true },
    nameEn: { type: String, required: true, trim: true },
    nameMr: { type: String, required: true, trim: true },
    descriptionEn: { type: String, trim: true, default: '' },
    descriptionMr: { type: String, trim: true, default: '' },
    icon: { type: String, trim: true, default: 'Zap' },
    order: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
  },
  {
    timestamps: true,
    collection: 'categories',
  }
);

categorySchema.index({ isActive: 1, order: 1 });

export const Category = mongoose.model('Category', categorySchema);
