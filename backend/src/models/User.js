import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    role: {
      type: String,
      enum: ['worker', 'admin'],
      default: 'worker',
      required: true,
    },
    mobile: {
      type: String,
      trim: true,
      match: [/^[6-9]\d{9}$/, 'Invalid 10-digit Indian mobile number'],
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
    },
    passwordHash: {
      type: String,
      select: false,
    },
    otpHash: {
      type: String,
      select: false,
    },
    otpExpiresAt: {
      type: Date,
      select: false,
    },
    otpAttempts: {
      type: Number,
      default: 0,
      select: false,
    },
    twoFactorSecret: {
      type: String,
      select: false,
    },
    twoFactorOtpHash: {
      type: String,
      select: false,
    },
    twoFactorOtpExpiresAt: {
      type: Date,
      select: false,
    },
    preferredLanguage: {
      type: String,
      enum: ['mr', 'en'],
      default: 'mr',
    },
    isBlocked: {
      type: Boolean,
      default: false,
    },
    // New registrations remain pending until the registration fee is verified.
    accountStatus: {
      type: String,
      enum: ['pending', 'active'],
      default: 'active',
    },
    registrationVerifiedAt: {
      type: Date,
      default: null,
    },
    pendingRegistrationOrderId: {
      type: String,
      trim: true,
      default: '',
      select: false,
    },
    pendingRegistrationAmountInr: {
      type: Number,
      min: 0,
      default: null,
      select: false,
    },
    lastLoginAt: {
      type: Date,
    },
    deletedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    collection: 'users',
  }
);

userSchema.index({ mobile: 1 }, { unique: true, sparse: true });
userSchema.index({ email: 1 }, { unique: true, sparse: true });
userSchema.index({ role: 1, isBlocked: 1 });

export const User = mongoose.model('User', userSchema);
