import bcrypt from 'bcryptjs';
import { connectDB } from './config/db.js';
import { env } from './config/env.js';
import {
  Category,
  CompanyContent,
  Job,
  Location,
  Package,
  User,
} from './models/index.js';

const CATEGORIES = [
  {
    slug: 'lt-ht-works',
    nameEn: 'LT and HT Works',
    nameMr: 'एल.टी. आणि एच.टी. कामे',
    descriptionEn: 'Low Tension and High Tension electrical line installation, poles, and substation works.',
    descriptionMr: 'लो टेन्शन आणि हाय टेन्शन विद्युत लाईन उभारणी, खांब आणि सबस्टेशन कामे.',
    icon: 'Zap',
    order: 1,
  },
  {
    slug: 'transformer-dtc',
    nameEn: 'Transformer (DTC)',
    nameMr: 'ट्रान्सफॉर्मर (DTC)',
    descriptionEn: 'Distribution Transformer Centre erection, testing, commissioning, and oil filtration.',
    descriptionMr: 'डिस्ट्रिब्युशन ट्रान्सफॉर्मर केंद्र उभारणी, चाचणी आणि दुरुस्ती कामे.',
    icon: 'Cpu',
    order: 2,
  },
  {
    slug: 'solar',
    nameEn: 'Solar',
    nameMr: 'सोलर (सौर ऊर्जा)',
    descriptionEn: 'Rooftop and ground-mounted solar PV system installation and maintenance.',
    descriptionMr: 'रूफटॉप आणि ग्राउंड-माउंटेड सोलर पॅनेल बसविणे व देखभाल.',
    icon: 'Sun',
    order: 3,
  },
  {
    slug: 'manpower-supply',
    nameEn: 'Manpower Supply',
    nameMr: 'मनुष्यबळ पुरवठा',
    descriptionEn: 'Skilled and semi-skilled electrical technicians, helpers, and site supervisors.',
    descriptionMr: 'कुशल व अर्धकुशल इलेक्ट्रिशियन, हेल्पर आणि साईट सुपरवायझर पुरवठा.',
    icon: 'Users',
    order: 4,
  },
  {
    slug: 'maintenance-services',
    nameEn: 'Maintenance Services',
    nameMr: 'देखभाल व दुरुस्ती सेवा',
    descriptionEn: 'Preventive and breakdown maintenance for industrial, commercial, and government sites.',
    descriptionMr: 'औद्योगिक, व्यावसायिक आणि शासकीय ठिकाणांची नियमित व तातडीची देखभाल.',
    icon: 'Wrench',
    order: 5,
  },
  {
    slug: 'industrial-wiring',
    nameEn: 'Industrial Wiring',
    nameMr: 'इंडस्ट्रियल वायरिंग',
    descriptionEn: 'Heavy-duty factory wiring, control panels, earthing, and cable tray installations.',
    descriptionMr: 'कारखाने वायरिंग, कंट्रोल पॅनेल, अर्थिंग आणि केबल ट्रे कामे.',
    icon: 'Factory',
    order: 6,
  },
  {
    slug: 'house-wiring',
    nameEn: 'House Wiring',
    nameMr: 'हाऊस वायरिंग',
    descriptionEn: 'Safe residential concealed and surface wiring, MCB distribution boards, and earthing.',
    descriptionMr: 'घरगुती सुरक्षित वायरिंग, एमसीबी बॉक्स आणि अर्थिंग कामे.',
    icon: 'Home',
    order: 7,
  },
  {
    slug: 'house-keeping',
    nameEn: 'House Keeping',
    nameMr: 'हाऊस किपिंग',
    descriptionEn: 'Facility cleaning, office upkeep, and institutional housekeeping services.',
    descriptionMr: 'कार्यालयीन, औद्योगिक व संस्थात्मक स्वच्छता आणि देखभाल सेवा.',
    icon: 'Sparkles',
    order: 8,
  },
  {
    slug: 'pest-control',
    nameEn: 'Pest Control',
    nameMr: 'पेस्ट कंट्रोल',
    descriptionEn: 'Approved commercial, residential, and government facility pest management.',
    descriptionMr: 'शासकीय, व्यावसायिक आणि घरगुती परिसरासाठी प्रमाणित कीटक नियंत्रण सेवा.',
    icon: 'ShieldCheck',
    order: 9,
  },
  {
    slug: 'civil-engineering-work',
    nameEn: 'Civil Engineering & Work',
    nameMr: 'सिव्हिल इंजिनिअरिंग व कामे',
    descriptionEn: 'Building construction, road works, concrete structures, site supervision, and civil maintenance.',
    descriptionMr: 'बांधकाम, रस्ते कामे, काँक्रीट संरचना, साईट सुपरव्हिजन आणि सिव्हिल देखभाल सेवा.',
    icon: 'HardHat',
    order: 10,
  },
  {
    slug: 'security-services',
    nameEn: 'Security Services',
    nameMr: 'सुरक्षा सेवा (Security Services)',
    descriptionEn: 'Trained security guards, watchmen, supervisors, and facility surveillance staff.',
    descriptionMr: 'प्रशिक्षित सुरक्षा रक्षक, वॉचमन, सुपरवायझर आणि परिसर सुरक्षा कर्मचारी.',
    icon: 'Shield',
    order: 11,
  },
  {
    slug: 'banking-finance',
    nameEn: 'Banking & Finance',
    nameMr: 'बँकिंग आणि फायनान्स',
    descriptionEn: 'Banking support, field recovery, accounting, sales executives, and financial operations roles.',
    descriptionMr: 'बँकिंग सहाय्य, फील्ड रिकव्हरी, अकाउंटिंग, सेल्स एक्झिक्युटिव्ह आणि वित्तीय सेवा कामे.',
    icon: 'Landmark',
    order: 12,
  },
  {
    slug: 'industrial-manufacturing',
    nameEn: 'Industrial & Manufacturing',
    nameMr: 'इंडस्ट्रियल आणि मॅन्युफॅक्चरिंग',
    descriptionEn: 'Factory operators, assembly line staff, technicians, welding, and production plant roles.',
    descriptionMr: 'कारखाना ऑपरेटर, असेंब्ली लाईन कामगार, तंत्रज्ञ, वेल्डिंग आणि उत्पादन प्रकल्प कामे.',
    icon: 'Cog',
    order: 13,
  },
  {
    slug: 'private-company',
    nameEn: 'Private Company',
    nameMr: 'खाजगी कंपनी (Pvt. Company)',
    descriptionEn: 'Office staff, field executives, technicians, drivers, and operations roles in private companies.',
    descriptionMr: 'खाजगी कंपन्यांमधील ऑफिस स्टाफ, फील्ड एक्झिक्युटिव्ह, तंत्रज्ञ, ड्रायव्हर आणि इतर पदे.',
    icon: 'Building2',
    order: 14,
  },
  {
    slug: 'govt-private-manpower',
    nameEn: 'Govt. & Private Sector Manpower Provider',
    nameMr: 'शासकीय व खाजगी क्षेत्र मनुष्यबळ पुरवठा',
    descriptionEn: 'Contractual and permanent staffing across government departments and private organizations.',
    descriptionMr: 'शासकीय विभाग आणि खाजगी संस्थांसाठी कंत्राटी व कायमस्वरूपी मनुष्यबळ पुरवठा सेवा.',
    icon: 'UserCheck',
    order: 15,
  },
];

const LOCATIONS = [
  { state: 'Maharashtra', district: 'Nanded', taluka: 'Nanded', city: 'Nanded' },
  { state: 'Maharashtra', district: 'Nanded', taluka: 'Loha', city: 'Loha' },
  { state: 'Maharashtra', district: 'Nanded', taluka: 'Kinwat', city: 'Kinwat' },
  { state: 'Maharashtra', district: 'Latur', taluka: 'Latur', city: 'Latur' },
  { state: 'Maharashtra', district: 'Parbhani', taluka: 'Parbhani', city: 'Parbhani' },
  { state: 'Maharashtra', district: 'Chhatrapati Sambhajinagar', taluka: 'Aurangabad', city: 'Chhatrapati Sambhajinagar' },
  { state: 'Maharashtra', district: 'Pune', taluka: 'Pune City', city: 'Pune' },
  { state: 'Maharashtra', district: 'Mumbai Suburban', taluka: 'Andheri', city: 'Mumbai' },
];

const PACKAGES = [
  {
    code: '1_month',
    nameEn: 'Basic Plan',
    nameMr: 'बेसिक प्लॅन',
    durationDays: 90,
    priceInr: 411,
    featuresEn: [
      'Website profile registration',
      'Personal and education information',
      'Experience information',
      'View available jobs',
      'Limited job alerts',
    ],
    featuresMr: [
      'वेबसाइटवर प्रोफाइल रजिस्ट्रेशन',
      'वैयक्तिक माहिती व शिक्षणाची माहिती',
      'अनुभवाची माहिती',
      'उपलब्ध नोकऱ्या पाहण्याची सुविधा',
      'मर्यादित जॉब अलर्ट',
    ],
    isRecommended: false,
  },
  {
    code: '3_months',
    nameEn: 'Platinum Package',
    nameMr: 'प्लॅटिनम पॅकेज',
    durationDays: 180,
    priceInr: 555,
    featuresEn: [
      'All Basic plan benefits',
      'Priority job alerts',
      'Resume upload facility',
      'Priority for electrical-sector jobs',
      'Interview guidance',
      'Profile highlight',
    ],
    featuresMr: [
      'Basic मधील सर्व सुविधा',
      'प्राधान्याने जॉब अलर्ट',
      'Resume अपलोड सुविधा',
      'इलेक्ट्रिकल क्षेत्रातील नोकऱ्यांसाठी प्राधान्य',
      'मुलाखतीसाठी मार्गदर्शन',
      'प्रोफाइल हायलाइट',
    ],
    isRecommended: true,
  },
  {
    code: '1_year',
    nameEn: 'Diamond Package',
    nameMr: 'डायमंड पॅकेज',
    durationDays: 365,
    priceInr: 996,
    featuresEn: [
      'All Platinum plan benefits',
      'Premium profile',
      'Priority candidate information shared with companies',
      'Resume preparation assistance',
      'Interview guidance',
      'Special job alerts',
      'Career support',
    ],
    featuresMr: [
      'Platinum मधील सर्व सुविधा',
      'प्रीमियम प्रोफाइल',
      'प्राधान्याने उमेदवाराची माहिती कंपन्यांपर्यंत पोहोचवणे',
      'Resume तयार करण्यासाठी मदत',
      'मुलाखत मार्गदर्शन',
      'विशेष जॉब अलर्ट',
      'करिअर सपोर्ट',
    ],
    isRecommended: false,
  },
];

async function seed() {
  await connectDB();
  console.log('Connected to MongoDB. Seeding Phase 1 data...');

  for (const cat of CATEGORIES) {
    await Category.findOneAndUpdate({ slug: cat.slug }, cat, {
      upsert: true,
      new: true,
    });
  }

  for (const loc of LOCATIONS) {
    await Location.findOneAndUpdate(loc, { ...loc, isActive: true }, { upsert: true });
  }

  for (const pkg of PACKAGES) {
    await Package.findOneAndUpdate({ code: pkg.code }, pkg, { upsert: true });
  }

  await CompanyContent.findOneAndUpdate(
    { key: 'main' },
    {
      key: 'main',
      introTitleEn: 'Trusted Government Electrical & Infrastructure Contractor',
      introTitleMr: 'विश्वासार्ह शासकीय विद्युत आणि पायाभूत सुविधा कॉन्ट्रॅक्टर',
      introBodyEn:
        'Dhanashree Electromech Industry delivers reliable LT/HT electrical works, DTC transformer installations, solar projects, industrial wiring, and skilled manpower across Maharashtra.',
      introBodyMr:
        'धनश्री इलेक्ट्रॉमेक इंडस्ट्री संपूर्ण महाराष्ट्रात विश्वासार्ह LT/HT विद्युत कामे, DTC ट्रान्सफॉर्मर उभारणी, सोलर प्रकल्प, इंडस्ट्रियल वायरिंग आणि कुशल मनुष्यबळ सेवा प्रदान करते.',
      stats: {
        servicesCount: CATEGORIES.length,
        districtsCovered: 8,
        supportDays: '24x7',
      },
    },
    { upsert: true, new: true }
  );

  const passwordHash = await bcrypt.hash(env.seedAdminPassword, 12);
  const newAdminEmail = env.seedAdminEmail.toLowerCase();

  // Remove stale admin accounts that do not match the configured SEED_ADMIN_EMAIL
  await User.updateMany(
    { role: 'admin', email: { $ne: newAdminEmail }, deletedAt: null },
    { $set: { deletedAt: new Date(), isBlocked: true } }
  );

  const mobileTakenByOther = await User.findOne({
    mobile: env.seedAdminMobile,
    email: { $ne: newAdminEmail },
    deletedAt: null,
  });

  const adminUser = await User.findOneAndUpdate(
    { email: newAdminEmail },
    {
      role: 'admin',
      email: newAdminEmail,
      ...(mobileTakenByOther ? {} : { mobile: env.seedAdminMobile }),
      passwordHash,
      preferredLanguage: 'mr',
      isBlocked: false,
      deletedAt: null,
    },
    { upsert: true, new: true }
  );

  const allCategories = await Category.find({ isActive: true }).sort({ order: 1 });
  const payOptions = [
    '₹18,000 - ₹22,000 / month',
    '₹20,000 - ₹26,000 / month',
    '₹850 / day',
    '₹950 / day',
    '₹24,000 - ₹30,000 / month',
  ];
  const contacts = [
    { person: 'दत्ता बरेवाड', phone: '7620260516' },
    { person: 'प्रदिपकुमार मानखेडकर', phone: '7875393780' },
  ];

  // Ensure each of the 9 service categories has 10 jobs and Marathi fields
  for (const cat of allCategories) {
    const existingJobs = await Job.find({ category: cat._id }).sort({ createdAt: 1 });
    for (let i = 0; i < existingJobs.length; i++) {
      const ej = existingJobs[i];
      if (!ej.titleMr || !ej.descriptionMr) {
        const idx = i + 1;
        const loc = ej.location || LOCATIONS[0];
        ej.titleMr = ej.titleMr || `${cat.nameMr} — साईट काम #${idx} (${loc.district})`;
        ej.descriptionMr =
          ej.descriptionMr ||
          `${cat.descriptionMr} ${loc.city || loc.taluka || loc.district}, ${loc.district} येथे ${cat.nameMr} प्रकल्पासाठी त्वरित कामगार आवश्यकता आहे. सुरक्षा साहित्य व साईट मार्गदर्शन दिले जाईल.`;
        await ej.save();
      }
    }

    const existingCount = existingJobs.length;
    const needed = Math.max(0, 10 - existingCount);
    if (needed === 0) continue;

    const batch = [];
    for (let i = 0; i < needed; i++) {
      const idx = existingCount + i + 1;
      const loc = LOCATIONS[(idx + cat.order) % LOCATIONS.length];
      const contact = contacts[idx % contacts.length];
      const status = idx % 3 === 0 ? 'ongoing' : 'new';

      batch.push({
        title: `${cat.nameEn} — Site Work #${idx} (${loc.district})`,
        titleMr: `${cat.nameMr} — साईट काम #${idx} (${loc.district})`,
        category: cat._id,
        location: loc,
        description: `${cat.descriptionEn} Immediate requirement for ${cat.nameEn} project at ${loc.city}, ${loc.district}. Safety gear and site guidance provided.`,
        descriptionMr: `${cat.descriptionMr} ${loc.city}, ${loc.district} येथे ${cat.nameMr} प्रकल्पासाठी त्वरित कामगार आवश्यकता आहे. सुरक्षा साहित्य व साईट मार्गदर्शन दिले जाईल.`,
        payRange: payOptions[idx % payOptions.length],
        vacancies: 2 + (idx % 6),
        startDate: new Date(),
        contactPerson: contact.person,
        contactPhone: contact.phone,
        status,
        createdBy: adminUser._id,
      });
    }
    await Job.insertMany(batch);
  }

  console.log('Seed completed successfully.');
  process.exit(0);
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
