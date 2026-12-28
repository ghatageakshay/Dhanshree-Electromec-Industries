import mongoose from 'mongoose';

const jobLocationSchema = new mongoose.Schema(
  {
    state: { type: String, required: true, trim: true },
    district: { type: String, required: true, trim: true },
    taluka: { type: String, trim: true, default: '' },
    city: { type: String, trim: true, default: '' },
  },
  { _id: false }
);

const jobSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 160 },
    titleMr: { type: String, trim: true, maxlength: 160, default: '' },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: true,
    },
    location: {
      type: jobLocationSchema,
      required: true,
    },
    description: { type: String, required: true, trim: true },
    descriptionMr: { type: String, trim: true, default: '' },
    payRange: { type: String, trim: true, default: '' },
    vacancies: { type: Number, min: 1, default: 1 },
    startDate: { type: Date },
    endDate: { type: Date },
    contactPerson: { type: String, trim: true, default: '' },
    contactPhone: { type: String, trim: true, default: '' },
    status: {
      type: String,
      enum: ['new', 'ongoing', 'closed'],
      default: 'new',
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  {
    timestamps: true,
    collection: 'jobs',
  }
);

jobSchema.index({
  'location.state': 1,
  'location.district': 1,
  'location.taluka': 1,
  'location.city': 1,
});
jobSchema.index({ category: 1 });
jobSchema.index({ status: 1, createdAt: -1 });

export const Job = mongoose.model('Job', jobSchema);
