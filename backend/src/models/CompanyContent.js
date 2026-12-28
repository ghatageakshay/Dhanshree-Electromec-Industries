import mongoose from 'mongoose';

const companyContentSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true, default: 'main' },
    introTitleEn: { type: String, required: true },
    introTitleMr: { type: String, required: true },
    introBodyEn: { type: String, required: true },
    introBodyMr: { type: String, required: true },
    stats: {
      servicesCount: { type: Number, default: 9 },
      districtsCovered: { type: Number, default: 8 },
      supportDays: { type: String, default: '24x7' },
    },
  },
  {
    timestamps: true,
    collection: 'companyContents',
  }
);

export const CompanyContent = mongoose.model('CompanyContent', companyContentSchema);
