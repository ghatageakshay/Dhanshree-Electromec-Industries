import mongoose from 'mongoose';

const jobRequestSchema = new mongoose.Schema(
  {
    jobId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Job',
      required: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    categoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: true,
    },
    note: {
      type: String,
      trim: true,
      maxlength: 300,
      default: '',
    },
    status: {
      type: String,
      enum: ['pending', 'sent_on_whatsapp', 'closed'],
      default: 'pending',
    },
    whatsappLogId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'MessageLog',
      default: null,
    },
    handledBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    handledAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    collection: 'jobRequests',
  }
);

jobRequestSchema.index({ jobId: 1, userId: 1 }, { unique: true });
jobRequestSchema.index({ status: 1, createdAt: -1 });

export const JobRequest = mongoose.model('JobRequest', jobRequestSchema);
