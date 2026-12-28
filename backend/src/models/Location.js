import mongoose from 'mongoose';

const locationSchema = new mongoose.Schema(
  {
    state: { type: String, required: true, trim: true },
    district: { type: String, required: true, trim: true },
    taluka: { type: String, trim: true, default: '' },
    city: { type: String, trim: true, default: '' },
    isActive: { type: Boolean, default: true },
  },
  {
    timestamps: true,
    collection: 'locations',
  }
);

locationSchema.index(
  { state: 1, district: 1, taluka: 1, city: 1 },
  { unique: true }
);

export const Location = mongoose.model('Location', locationSchema);
