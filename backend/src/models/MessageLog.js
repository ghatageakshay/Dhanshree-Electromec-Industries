import mongoose from 'mongoose';

const messageLogSchema = new mongoose.Schema(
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
    templateName: { type: String, required: true, trim: true },
    status: {
      type: String,
      enum: ['queued', 'sent', 'delivered', 'read', 'failed'],
      default: 'queued',
    },
    providerMessageId: { type: String, trim: true, sparse: true },
    errorMessage: { type: String, trim: true, default: '' },
    isUpdate: { type: Boolean, default: false },
    sentBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    sentAt: { type: Date },
    deliveredAt: { type: Date },
    readAt: { type: Date },
  },
  {
    timestamps: true,
    collection: 'messageLogs',
  }
);

// Prevent sending the same job to the same worker twice unless isUpdate is true
messageLogSchema.index(
  { jobId: 1, userId: 1 },
  {
    unique: true,
    partialFilterExpression: { isUpdate: false },
  }
);
messageLogSchema.index({ status: 1, createdAt: -1 });

export const MessageLog = mongoose.model('MessageLog', messageLogSchema);
