import mongoose from 'mongoose';

export const SERVICE_ENQUIRY_STATUSES = [
  'submitted',
  'contacted',
  'site_visit',
  'quotation_shared',
  'customer_approved',
  'in_execution',
  'completed',
  'cancelled',
];

const statusHistorySchema = new mongoose.Schema(
  {
    status: { type: String, enum: SERVICE_ENQUIRY_STATUSES, required: true },
    note: { type: String, trim: true, default: '' },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    updatedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const serviceEnquirySchema = new mongoose.Schema(
  {
    enquiryCode: { type: String, required: true, unique: true, trim: true },
    serviceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: true,
    },
    serviceNameEn: { type: String, required: true, trim: true },
    serviceNameMr: { type: String, trim: true, default: '' },
    customerName: { type: String, required: true, trim: true, maxlength: 120 },
    phone: { type: String, required: true, trim: true },
    email: { type: String, trim: true, default: '' },
    location: {
      district: { type: String, required: true, trim: true },
      taluka: { type: String, trim: true, default: '' },
      address: { type: String, trim: true, default: '' },
    },
    requirementDetails: { type: String, required: true, trim: true, maxlength: 2000 },
    preferredDate: { type: Date, default: null },
    status: {
      type: String,
      enum: SERVICE_ENQUIRY_STATUSES,
      default: 'submitted',
    },
    quotationAmountInr: { type: Number, min: 0, default: null },
    adminNotes: { type: String, trim: true, default: '' },
    statusHistory: { type: [statusHistorySchema], default: [] },
  },
  {
    timestamps: true,
    collection: 'service_enquiries',
  }
);

serviceEnquirySchema.index({ status: 1, createdAt: -1 });
serviceEnquirySchema.index({ phone: 1 });

export const ServiceEnquiry = mongoose.model('ServiceEnquiry', serviceEnquirySchema);
