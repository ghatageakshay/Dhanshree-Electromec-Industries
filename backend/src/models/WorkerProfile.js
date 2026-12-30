import mongoose from 'mongoose';

const preferredLocationSchema = new mongoose.Schema(
  {
    state: { type: String, required: true, trim: true },
    district: { type: String, required: true, trim: true },
    taluka: { type: String, trim: true, default: '' },
    city: { type: String, trim: true, default: '' },
  },
  { _id: false }
);

const addressSchema = new mongoose.Schema(
  {
    line: { type: String, trim: true, default: '' },
    pincode: {
      type: String,
      trim: true,
      match: [/^[1-9]\d{5}$/, 'Invalid 6-digit PIN code'],
    },
    state: { type: String, trim: true, default: 'Maharashtra' },
    district: { type: String, trim: true, default: '' },
    taluka: { type: String, trim: true, default: '' },
    city: { type: String, trim: true, default: '' },
  },
  { _id: false }
);

const workerProfileSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    // A one-time mock receipt, separate from paid subscription transactions.
    registrationPayment: {
      type: new mongoose.Schema({
        provider: { type: String, enum: ['mock', 'razorpay'], required: true },
        method: { type: String, enum: ['upi', 'card', 'netbanking', 'wallet', 'emi', 'razorpay'] },
        amountInr: { type: Number, min: 1, required: true },
        reference: { type: String, required: true },
        confirmedAt: { type: Date, required: true },
      }, { _id: false }),
      immutable: true,
    },
    dob: {
      type: Date,
    },
    gender: {
      type: String,
      enum: ['male', 'female', 'other'],
    },
    highestEducation: {
      type: String,
      trim: true,
      maxlength: 80,
      default: '',
    },
    address: {
      type: addressSchema,
      default: () => ({}),
    },
    whatsappNumber: {
      type: String,
      trim: true,
      match: [/^[6-9]\d{9}$/, 'Invalid 10-digit WhatsApp number'],
    },
    categories: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Category',
      },
    ],
    skills: [
      {
        type: String,
        trim: true,
        maxlength: 60,
      },
    ],
    experienceYears: {
      type: Number,
      min: 0,
      max: 60,
      default: 0,
    },
    preferredLocations: {
      type: [preferredLocationSchema],
      default: [],
    },
    whatsappOptIn: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
    collection: 'workerProfiles',
  }
);

workerProfileSchema.index({ categories: 1 });
workerProfileSchema.index({
  'preferredLocations.state': 1,
  'preferredLocations.district': 1,
  'preferredLocations.taluka': 1,
});
workerProfileSchema.index({ whatsappOptIn: 1 });

export const WorkerProfile = mongoose.model('WorkerProfile', workerProfileSchema);
