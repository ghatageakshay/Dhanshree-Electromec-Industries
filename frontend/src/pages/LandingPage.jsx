import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  ArrowRight,
  Award,
  BellRing,
  Briefcase,
  CheckCircle2,
  ChevronDown,
  CreditCard,
  Factory,
  Layers,
  Lock,
  LogIn,
  MapPin,
  MessageCircle,
  Phone,
  PhoneCall,
  Plus,
  ShieldCheck,
  UserPlus,
  Users,
  Wrench,
  Zap,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { CountUpStat } from '../components/landing/CountUpStat';
import {
  SERVICE_ICONS,
  SERVICE_IMAGES,
  SERVICE_IMAGE_STYLES,
  ServiceDetailModal,
} from '../components/landing/ServiceDetailModal';
import { ServiceEnquiryModal } from '../components/landing/ServiceEnquiryModal';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { SkeletonLoader } from '../components/ui/Feedback';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../i18n/LanguageContext';
import './LandingHero.css';
import { apiRequest } from '../lib/api';

const CONTACTS = [
  { name: 'दत्ता बरेवाड', phone: '7620260516' },
  { name: 'प्रदिपकुमार मानखेडकर', phone: '7875393780' },
];

// Positions follow the equipment in the 704 × 728 banner crop.
const HERO_SERVICES = [
  { slug: 'lt-ht-works', x: '79%', y: '20%' },
  { slug: 'solar', x: '85%', y: '59%' },
  { slug: 'maintenance-services', x: '39%', y: '43%' },
  { slug: 'manpower-supply', x: '44%', y: '81%' },
];

const SERVICE_THEMES = {
  'lt-ht-works': {
    badge: 'bg-blue-600 text-white',
    borderTop: 'border-t-4 border-t-blue-600',
  },
  'transformer-dtc': {
    badge: 'bg-orange-600 text-white',
    borderTop: 'border-t-4 border-t-orange-600',
  },
  solar: {
    badge: 'bg-amber-500 text-navy',
    borderTop: 'border-t-4 border-t-amber-500',
  },
  'manpower-supply': {
    badge: 'bg-rose-600 text-white',
    borderTop: 'border-t-4 border-t-rose-600',
  },
  'maintenance-services': {
    badge: 'bg-teal-600 text-white',
    borderTop: 'border-t-4 border-t-teal-600',
  },
  'industrial-wiring': {
    badge: 'bg-indigo-600 text-white',
    borderTop: 'border-t-4 border-t-indigo-600',
  },
  'house-wiring': {
    badge: 'bg-sky-600 text-white',
    borderTop: 'border-t-4 border-t-sky-600',
  },
  'house-keeping': {
    badge: 'bg-emerald-600 text-white',
    borderTop: 'border-t-4 border-t-emerald-600',
  },
  'pest-control': {
    badge: 'bg-emerald-700 text-white',
    borderTop: 'border-t-4 border-t-emerald-700',
  },
};

const SAMPLE_JOB_PREVIEWS = [
  {
    id: 'p1',
    titleEn: '11kV HT Line Erection & Pole Stringing',
    titleMr: '११ केव्ही एच.टी. लाईन व पोल उभारणी काम',
    district: 'Nanded',
    categoryEn: 'LT & HT Works',
    categoryMr: 'LT व HT कामे',
    status: 'new',
  },
  {
    id: 'p2',
    titleEn: '100kVA DTC Transformer Commissioning',
    titleMr: '१०० केव्हीए डीटीसी ट्रान्सफॉर्मर कमिशनिंग',
    district: 'Loha, Nanded',
    categoryEn: 'Transformer (DTC)',
    categoryMr: 'ट्रान्सफॉर्मर (DTC)',
    status: 'new',
  },
  {
    id: 'p3',
    titleEn: '50kW Rooftop Solar PV Installation',
    titleMr: '५० किलोवॅट रूफटॉप सोलर पॅनेल उभारणी',
    district: 'Latur',
    categoryEn: 'Solar',
    categoryMr: 'सोलर (सौर ऊर्जा)',
    status: 'ongoing',
  },
];

export function LandingPage() {
  const { lang, t } = useLanguage();
  const { user, loading: authLoading } = useAuth();
  const isWorker = user?.role === 'worker';
  const prefersReduced = useReducedMotion();

  const [activeJobs, setActiveJobs] = useState(null);
  const [jobPreviews, setJobPreviews] = useState([]);
  const [serviceCount, setServiceCount] = useState(null);
  const [categories, setCategories] = useState([]);
  const [packages, setPackages] = useState([]);
  const [content, setContent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedService, setSelectedService] = useState(null);
  const [enquiryService, setEnquiryService] = useState(null);
  const [serviceTab, setServiceTab] = useState(null);
  const companyName = t(lang === 'mr' ? 'hero.companyName' : 'brand.name');
  const [brand, ...industry] = companyName.split(' ');
  const [openFaq, setOpenFaq] = useState(0);

  useEffect(() => {
    if (authLoading) return;
    let active = true;
    setLoading(true);
    const listings = isWorker
      ? apiRequest('/jobs?status=active&limit=3')
      : apiRequest('/public/categories');
    if (!isWorker) {
      apiRequest('/public/active-jobs/count')
        .then(({ count }) => {
          if (active && Number.isInteger(count)) setActiveJobs(count);
        })
        .catch(() => {
          if (active) setActiveJobs(null);
        });
    }

    Promise.all([
      listings.catch(() => ({ categories: null })),
      apiRequest('/public/packages').catch(() => ({ packages: [] })),
      apiRequest('/public/content').catch(() => ({ content: null })),
    ]).then(([catRes, pkgRes, contentRes]) => {
      if (!active) return;
      if (isWorker) {
        setActiveJobs(catRes.pagination?.total ?? null);
        setJobPreviews((catRes.jobs || []).map((job) => ({
          id: job._id,
          titleEn: job.title,
          titleMr: job.titleMr || job.title,
          categoryEn: job.category?.nameEn,
          categoryMr: job.category?.nameMr,
          district: job.location.district,
          status: job.status,
        })));
      }
      setServiceCount(catRes.categories?.length ?? (isWorker ? 0 : Object.keys(SERVICE_THEMES).length));
      setCategories(catRes.categories || []);
      setPackages(pkgRes.packages || []);
      setContent(contentRes.content || null);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [authLoading, isWorker, user]);

  const howSteps = [
    { num: 1, icon: UserPlus, title: t('howItWorks.step1Title'), desc: t('howItWorks.step1Desc') },
    { num: 2, icon: MapPin, title: t('howItWorks.step2Title'), desc: t('howItWorks.step2Desc') },
    { num: 3, icon: CreditCard, title: t('howItWorks.step3Title'), desc: t('howItWorks.step3Desc') },
    { num: 4, icon: BellRing, title: t('howItWorks.step4Title'), desc: t('howItWorks.step4Desc') },
  ];

  const faqs = [
    { q: t('faq.q1'), a: t('faq.a1') },
    { q: t('faq.q2'), a: t('faq.a2') },
    { q: t('faq.q3'), a: t('faq.a3') },
    { q: t('faq.q4'), a: t('faq.a4') },
  ];

  const cleanText = (txt) =>
    (txt || '')
      .replace(/^\[Placeholder for client\]\s*/i, '')
      .replace(/^\[क्लायंटसाठी नमुना मजकूर\]\s*/, '');

  const introTitle =
    lang === 'mr'
      ? content?.introTitleMr || t('intro.defaultTitle')
      : content?.introTitleEn || t('intro.defaultTitle');

  const introBody =
    lang === 'mr'
      ? cleanText(content?.introBodyMr) || t('intro.defaultBody')
      : cleanText(content?.introBodyEn) || t('intro.defaultBody');

  return (
    <div className="landing-body">
      {/* 1. HERO SECTION */}
      <section lang={lang} className="landing-hero">
        <div className="hero-layout">
          <div className="hero-copy">
            <p className="hero-identity">
              <Zap aria-hidden="true" />
              {t('brand.ribbon')}
            </p>
            <h1 key={lang}>
              <span className="hero-brand">{brand}</span>{' '}
              <span>{industry.join(' ')}</span>
            </h1>
            <p className="hero-tagline">{t('hero.tagline')}</p>

            <ul className="hero-trust">
              {[
                [ShieldCheck, 'hero.reliable'],
                [Factory, 'hero.expertise'],
                [Users, 'hero.sectors'],
              ].map(([Icon, key]) => (
                <li key={key}>
                  <Icon aria-hidden="true" />
                  {t(key)}
                </li>
              ))}
            </ul>

            <div className="hero-actions">
              <Link
                to={!user ? '/register' : user.role === 'admin' ? '/admin' : '/jobs'}
                className="hero-register"
              >
                {!user ? t('hero.registerCta') : user.role === 'admin' ? t('nav.adminPanel') : t('hero.browseJobsCta')}
                <ArrowRight className="hero-arrow" size={19} aria-hidden="true" />
              </Link>
              {(!user || user.role === 'worker') && (
                <Link
                  to={user ? '/subscription' : '/login'}
                  className="hero-login"
                >
                  {user ? <CreditCard size={19} aria-hidden="true" /> : <LogIn size={19} aria-hidden="true" />}
                  {user ? t('hero.viewPlansCta') : t('hero.loginCta')}
                </Link>
              )}
            </div>
          </div>

          <motion.div
            className="hero-visual"
            initial={prefersReduced ? false : { opacity: 0.35, scale: 1.06, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
          >
            <img
              className="hero-collage"
              src="/images/hero/multiservice-hero.webp"
              width="704"
              height="728"
              fetchPriority="high"
              alt={t('hero.imageAlt')}
            />
            {HERO_SERVICES.map(({ slug, x, y }) => {
              const service = categories.find((item) => item.slug === slug);
              if (!service) return null;
              return (
                <button
                  key={slug}
                  type="button"
                  className="hero-point"
                  data-service={slug}
                  style={{ left: x, top: y }}
                  aria-haspopup="dialog"
                  onClick={() => setSelectedService(service)}
                >
                  <Plus aria-hidden="true" />
                  <span>{lang === 'mr' ? service.nameMr : service.nameEn}</span>
                </button>
              );
            })}
          </motion.div>

          <div className="hero-stats">
            <a href="#services">
              <CountUpStat target={serviceCount} label={t('hero.statServices')} icon={Layers} />
            </a>
            <CountUpStat target={activeJobs} label={t('hero.statJobs')} icon={Briefcase} />
            <a href="#contact">
              <CountUpStat target={CONTACTS.length} label={t('hero.statContacts')} icon={PhoneCall} />
            </a>
          </div>
        </div>
      </section>

      {/* 2. ABOUT US & TRUST CREDENTIALS */}
      <section id="about" className="bg-white py-16 border-b border-[#dae3ef] scroll-mt-32 md:scroll-mt-24">
        <div className="max-w-6xl mx-auto px-4 space-y-8">
          <motion.div
            initial={prefersReduced ? false : { opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className="text-center max-w-3xl mx-auto"
          >
            <span className="lp-kicker">
              <Zap className="w-3.5 h-3.5 fill-current" />
              {t('intro.tag')}
            </span>
            <h2 className="mt-4 text-2xl sm:text-4xl font-heading font-extrabold text-[#0c2647] tracking-tight">
              {introTitle}
            </h2>
            <p className="mt-3 text-sm sm:text-base text-[#425674] leading-relaxed">
              {introBody}
            </p>
          </motion.div>

          {/* Trust & Credentials Strip */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5 pt-2">
            {[
              { icon: Award, label: t('intro.trust1') },
              { icon: Zap, label: t('intro.trust2') },
              { icon: MapPin, label: t('intro.trust3') },
              { icon: ShieldCheck, label: t('intro.trust4') },
            ].map((item, i) => {
              const Icon = item.icon;
              return (
                <motion.div
                  key={i}
                  initial={prefersReduced ? false : { opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.4, delay: i * 0.06, ease: [0.22, 1, 0.36, 1] }}
                  className="group flex items-center gap-3 p-4 rounded-2xl bg-[#f4f8ff] border border-[#dae3ef] hover:border-[#124fbe]/50 hover:bg-white hover:shadow-lg hover:shadow-[#061a36]/8 transition-all duration-300"
                >
                  <div className="w-10 h-10 rounded-xl bg-[#061a36] text-[#ffcb45] flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform duration-300 shadow-sm">
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className="text-xs sm:text-sm font-bold text-[#0c2647] leading-snug">
                    {item.label}
                  </span>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 3. ALL SERVICES */}
      <section id="services" className="lp-light-tech py-16 sm:py-20 scroll-mt-32 md:scroll-mt-24">
        <div className="max-w-6xl mx-auto px-4">
          <motion.div
            initial={prefersReduced ? false : { opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className="text-center mb-12"
          >
            <span className="lp-kicker">
              <Layers className="w-3.5 h-3.5" />
              {t('services.tag')}
            </span>
            <h2 className="mt-3 text-2xl sm:text-4xl font-heading font-extrabold text-[#0c2647] tracking-tight">
              {t(isWorker ? 'jobs.servicesTitle' : 'services.title')}
            </h2>
            <p className="mt-2.5 text-sm sm:text-base text-[#425674] max-w-2xl mx-auto">
              {t(isWorker ? 'jobs.servicesSubtitle' : 'services.subtitle')}
              {isWorker && (
                <Link to="/profile" className="ml-2 font-bold text-royal underline">
                  {t('jobs.editPreferences')}
                </Link>
              )}
            </p>
          </motion.div>

          {/* 2-Column Charts / Primary Redirect Cards already animated */}
          {/* Subtle section transition animations are GPU-only for 60fps */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <motion.div
              initial={prefersReduced ? false : { opacity: 0, x: -20, y: 12 }}
              whileInView={{ opacity: 1, x: 0, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              whileHover={prefersReduced ? undefined : { y: -6 }}
            >
              <Link
                to="/job-categories"
                className="lp-card-reveal group relative overflow-hidden rounded-3xl p-7 sm:p-8 bg-gradient-to-br from-[#061a36] via-[#0c2d5c] to-[#124fbe] text-white border-2 border-[#ffcb45]/60 hover:border-[#ffcb45] shadow-xl shadow-[#061a36]/20 hover:shadow-2xl hover:shadow-[#124fbe]/25 flex flex-col justify-between gap-6 h-full"
              >
                <div
                  className="pointer-events-none absolute -top-16 -right-16 w-48 h-48 rounded-full bg-[#ffcb45]/20 blur-3xl group-hover:scale-125 transition-transform duration-500"
                  aria-hidden="true"
                />
                <div className="relative flex items-start gap-4">
                  <div className="w-14 h-14 rounded-2xl bg-[#ffcb45] text-[#061a36] flex items-center justify-center shrink-0 shadow-lg group-hover:scale-110 group-hover:-rotate-3 transition-transform duration-300">
                    <Briefcase className="w-7 h-7" />
                  </div>
                  <div>
                    <span className="inline-flex items-center px-3 py-0.5 rounded-full text-[11px] font-extrabold uppercase tracking-wider bg-[#ffcb45]/20 text-[#ffcb45] border border-[#ffcb45]/35 mb-2">
                      {lang === 'mr' ? 'कामगार विभाग' : 'For Workers'}
                    </span>
                    <h3 className="text-2xl sm:text-3xl font-heading font-extrabold leading-tight">
                      {lang === 'mr' ? 'कामगारांसाठी' : 'For Workers'}
                    </h3>
                    <p className="mt-2 text-sm sm:text-base text-[#d9e7ff] leading-relaxed">
                      {lang === 'mr'
                        ? 'सर्व उपलब्ध जॉब श्रेणी पहा, नोंदणी करा आणि संपूर्ण महाराष्ट्रातील कामाचे तपशील व संपर्क मिळवा.'
                        : 'Explore all job categories, register, and unlock verified site openings across Maharashtra.'}
                    </p>
                  </div>
                </div>
                <div className="relative flex items-center justify-between pt-4 border-t border-white/15">
                  <span className="text-xs sm:text-sm font-bold text-[#ffdf78]">
                    {serviceCount || categories.length} {lang === 'mr' ? 'जॉब श्रेणी' : 'Job Categories'}
                  </span>
                  <span className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#ffcb45] text-[#061a36] text-xs sm:text-sm font-extrabold shadow-md group-hover:bg-[#ffdc75] transition-colors">
                    {lang === 'mr' ? 'श्रेणी पहा' : 'Explore Jobs'}
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                  </span>
                </div>
              </Link>
            </motion.div>

            <motion.div
              initial={prefersReduced ? false : { opacity: 0, x: 20, y: 12 }}
              whileInView={{ opacity: 1, x: 0, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.45, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
              whileHover={prefersReduced ? undefined : { y: -6 }}
            >
              <Link
                to="/services"
                className="lp-card-reveal group relative overflow-hidden rounded-3xl p-7 sm:p-8 bg-white text-[#0c2647] border-2 border-[#dae3ef] hover:border-[#124fbe] shadow-xl shadow-[#061a36]/10 hover:shadow-2xl hover:shadow-[#124fbe]/15 flex flex-col justify-between gap-6 h-full"
              >
                <div
                  className="pointer-events-none absolute -top-16 -right-16 w-48 h-48 rounded-full bg-[#124fbe]/10 blur-3xl group-hover:scale-125 transition-transform duration-500"
                  aria-hidden="true"
                />
                <div className="relative flex items-start gap-4">
                  <div className="w-14 h-14 rounded-2xl bg-[#061a36] text-[#ffcb45] flex items-center justify-center shrink-0 shadow-lg group-hover:scale-110 group-hover:rotate-3 transition-transform duration-300">
                    <Wrench className="w-7 h-7" />
                  </div>
                  <div>
                    <span className="inline-flex items-center px-3 py-0.5 rounded-full text-[11px] font-extrabold uppercase tracking-wider bg-[#edf4ff] text-[#124fbe] border border-[#cddcf5] mb-2">
                      {lang === 'mr' ? 'ग्राहक विभाग' : 'For Customers'}
                    </span>
                    <h3 className="text-2xl sm:text-3xl font-heading font-extrabold leading-tight">
                      {lang === 'mr' ? 'ग्राहकांसाठी' : 'For Customers'}
                    </h3>
                    <p className="mt-2 text-sm sm:text-base text-[#425674] leading-relaxed">
                      {lang === 'mr'
                        ? 'तुम्हाला हवी असलेली सेवा निवडा, माहिती पहा आणि थेट सेवा विनंती (Enquiry) पाठवा.'
                        : 'Select the service you need for your home, industry, or project and request a quote directly.'}
                    </p>
                  </div>
                </div>
                <div className="relative flex items-center justify-between pt-4 border-t border-[#e6eef8]">
                  <span className="text-xs sm:text-sm font-bold text-[#124fbe]">
                    {serviceCount || categories.length} {lang === 'mr' ? 'विशेष सेवा' : 'Services Available'}
                  </span>
                  <span className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#061a36] group-hover:bg-[#124fbe] text-white text-xs sm:text-sm font-extrabold shadow-md transition-colors">
                    {lang === 'mr' ? 'सेवा पहा' : 'Request Service'}
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                  </span>
                </div>
              </Link>
            </motion.div>
          </div>
        </div>
      </section>

      {/* 4. HOW IT WORKS — CONNECTED TIMELINE STEPPER */}
      <section className="bg-white py-16 sm:py-20 border-y border-[#dae3ef]">
        <div className="max-w-6xl mx-auto px-4">
          <motion.div
            initial={prefersReduced ? false : { opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className="text-center mb-12"
          >
            <span className="lp-kicker">{t('howItWorks.tag')}</span>
            <h2 className="mt-3 text-2xl sm:text-4xl font-heading font-extrabold text-[#0c2647] tracking-tight">
              {t('howItWorks.title')}
            </h2>
            <p className="mt-2.5 text-sm sm:text-base text-[#425674] max-w-2xl mx-auto">
              {t('howItWorks.subtitle')}
            </p>
          </motion.div>

          <div className="relative grid grid-cols-1 md:grid-cols-4 gap-6">
            {howSteps.map((step, i) => {
              const Icon = step.icon;
              return (
                <motion.div
                  key={step.num}
                  initial={prefersReduced ? false : { opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.42, delay: i * 0.08, ease: [0.22, 1, 0.36, 1] }}
                  className="relative flex md:flex-col items-start md:items-center gap-4 md:text-center bg-[#f4f8ff] md:bg-transparent p-4 md:p-0 rounded-2xl border md:border-0 border-[#dae3ef]"
                >
                  <div
                    className="lp-step-node relative z-10 w-16 h-16 rounded-full bg-gradient-to-br from-[#0c2d5c] to-[#061a36] text-[#ffcb45] flex items-center justify-center shrink-0 border-4 border-white ring-2 ring-[#ffcb45]/60"
                    style={{ animationDelay: `${i * 0.55}s` }}
                  >
                    <Icon className="w-6 h-6" />
                    <span className="absolute -top-1.5 -right-1.5 w-6 h-6 rounded-full bg-[#ffcb45] text-[#061a36] text-xs font-extrabold flex items-center justify-center border-2 border-white shadow-sm">
                      {step.num}
                    </span>
                  </div>
                  <div>
                    <h3 className="font-heading font-extrabold text-lg text-[#0c2647]">
                      {step.title}
                    </h3>
                    <p className="mt-1 text-sm text-[#425674] leading-relaxed">{step.desc}</p>
                  </div>
                  {i < howSteps.length - 1 && (
                    <>
                      <motion.div
                        initial={{ scaleX: prefersReduced ? 1 : 0 }}
                        whileInView={{ scaleX: 1 }}
                        viewport={{ once: true, amount: 0.6 }}
                        transition={{ duration: 0.45, delay: 0.35 + i * 0.5, ease: [0.22, 1, 0.36, 1] }}
                        className="lp-step-connector hidden md:block"
                        aria-hidden="true"
                      />
                      <motion.div
                        initial={{ scaleY: prefersReduced ? 1 : 0 }}
                        whileInView={{ scaleY: 1 }}
                        viewport={{ once: true, amount: 0.6 }}
                        transition={{ duration: 0.45, delay: 0.35 + i * 0.5, ease: [0.22, 1, 0.36, 1] }}
                        className="lp-step-connector-mobile md:hidden"
                        aria-hidden="true"
                      />
                    </>
                  )}
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 5. RECENT JOB OPENINGS PREVIEW */}
      <section className="lp-dark-grid text-white py-16 sm:py-20">
        <div
          className="lp-ambient-orb pointer-events-none absolute -top-24 right-10 w-72 h-72 rounded-full bg-[#124fbe]/25 blur-3xl"
          aria-hidden="true"
        />
        <div className="relative max-w-6xl mx-auto px-4">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <motion.div
              initial={prefersReduced ? false : { opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.45 }}
            >
              <span className="lp-kicker lp-kicker-dark">
                <Zap className="w-3.5 h-3.5 fill-current" />
                {t('jobPreview.tag')}
              </span>
              <h2 className="mt-3 text-2xl sm:text-4xl font-heading font-extrabold text-white tracking-tight">
                {t('jobPreview.title')}
              </h2>
              <p className="mt-1.5 text-sm sm:text-base text-[#cfe0ff]">
                {t(isWorker ? 'jobs.servicesSubtitle' : 'jobPreview.subtitle')}
              </p>
            </motion.div>
            <Link to={user ? '/jobs' : '/register'}>
              <button
                type="button"
                className="lp-cta-gold px-5 py-2.5 rounded-xl font-heading font-extrabold text-sm inline-flex items-center gap-2 cursor-pointer"
              >
                {t('jobPreview.viewAll')}
                <ArrowRight className="w-4 h-4" />
              </button>
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {isWorker && !loading && !jobPreviews.length && (
              <p className="text-sm text-[#cfe0ff]">{t('jobs.noMatches')}</p>
            )}
            {!authLoading && !loading && (isWorker ? jobPreviews : SAMPLE_JOB_PREVIEWS).map((job, i) => (
              <motion.div
                key={job.id}
                initial={prefersReduced ? false : { opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.42, delay: i * 0.08, ease: [0.22, 1, 0.36, 1] }}
                className="lp-glass-card p-5 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-[#ffcb45] text-[#061a36] uppercase">
                      {job.status === 'new'
                        ? t('jobs.statusNew')
                        : job.status === 'ongoing'
                        ? t('jobs.statusOngoing')
                        : t('jobs.statusClosed')}
                    </span>
                    <span className="text-xs font-semibold text-[#ffdf78]">
                      {lang === 'mr' ? job.categoryMr : job.categoryEn}
                    </span>
                  </div>
                  <h3 className="font-heading font-bold text-lg text-white">
                    {lang === 'mr' ? job.titleMr : job.titleEn}
                  </h3>
                  <div className="mt-2.5 flex items-center gap-1.5 text-xs text-[#cfe0ff]">
                    <MapPin className="w-3.5 h-3.5 text-[#ffcb45]" />
                    <span>{job.district}</span>
                  </div>
                  {!isWorker && (
                    <div className="mt-3 text-xs font-mono text-[#e0ecff] bg-[#041126]/60 border border-white/10 px-3 py-1.5 rounded-lg inline-block">
                      {t('jobPreview.contactMasked')}
                    </div>
                  )}
                </div>

                <Link
                  to={isWorker ? '/jobs' : user ? '/subscription' : '/register'}
                  className="mt-5 inline-flex items-center justify-center gap-1.5 w-full py-2.5 rounded-xl bg-white/10 hover:bg-[#ffcb45] text-[#ffcb45] hover:text-[#061a36] border border-[#ffcb45]/30 text-xs font-extrabold transition-all duration-200"
                >
                  {isWorker ? <ArrowRight className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                  {t(isWorker ? 'jobPreview.viewAll' : 'jobPreview.subscribeUnlock')}
                </Link>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* 6. SUBSCRIPTION PACKAGES */}
      <section id="packages" className="lp-light-tech py-16 sm:py-20 scroll-mt-32 md:scroll-mt-24">
        <div className="max-w-5xl mx-auto px-4">
          <motion.div
            initial={prefersReduced ? false : { opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.45 }}
            className="text-center mb-12"
          >
            <span className="lp-kicker">{t('packages.tag')}</span>
            <h2 className="mt-3 text-2xl sm:text-4xl font-heading font-extrabold text-[#0c2647] tracking-tight">
              {t('packages.title')}
            </h2>
            <p className="mt-2.5 text-sm sm:text-base text-[#425674] max-w-xl mx-auto">
              {t('packages.subtitle')}
            </p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
            {packages.map((pkg, i) => {
              const features = lang === 'mr' ? pkg.featuresMr : pkg.featuresEn;
              const isPop = Boolean(pkg.isRecommended);
              const durationMonths = Math.max(1, Math.round(pkg.durationDays / 30));
              return (
                <motion.div
                  key={pkg._id}
                  initial={prefersReduced ? false : { opacity: 0, y: 22 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.15 }}
                  transition={{ duration: 0.45, delay: i * 0.08, ease: [0.22, 1, 0.36, 1] }}
                  className={`rounded-2xl p-6 flex flex-col justify-between transition-transform duration-300 hover:-translate-y-1.5 ${
                    isPop
                      ? 'lp-plan-featured md:scale-105 z-10 py-8'
                      : 'bg-white border border-[#dae3ef] shadow-md hover:shadow-xl hover:border-[#124fbe]/45'
                  }`}
                >
                  <div>
                    {isPop && (
                      <div className="mb-3">
                        <span className="lp-gold-shimmer inline-flex items-center px-3 py-1 rounded-full text-xs font-extrabold text-[#061a36] shadow-sm">
                          {t('packages.recommended')}
                        </span>
                      </div>
                    )}
                    <h3
                      className={`text-xl font-heading font-extrabold ${
                        isPop ? 'text-white' : 'text-[#0c2647]'
                      }`}
                    >
                      {lang === 'mr' ? pkg.nameMr : pkg.nameEn}
                    </h3>
                    <div className="mt-3 flex items-baseline gap-1.5">
                      <span
                        className={`text-3xl sm:text-4xl font-heading font-extrabold ${
                          isPop ? 'text-[#ffcb45]' : 'text-[#0c2647]'
                        }`}
                      >
                        ₹{pkg.priceInr}
                      </span>
                      <span
                        className={`text-xs font-bold ${
                          isPop ? 'text-[#cfe0ff]' : 'text-[#53647a]'
                        }`}
                      >
                        / {durationMonths} {t('packages.months')}
                      </span>
                    </div>

                    <ul
                      className={`mt-5 space-y-2.5 text-sm ${
                        isPop ? 'text-[#e0ecff]' : 'text-[#334b69]'
                      }`}
                    >
                      {(features || []).map((f, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <CheckCircle2
                            className={`w-4 h-4 shrink-0 mt-0.5 ${
                              isPop ? 'text-[#ffcb45]' : 'text-[#124fbe]'
                            }`}
                          />
                          <span>{f}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <Link to={user ? '/subscription' : '/register'} className="mt-6 block">
                    {isPop ? (
                      <button
                        type="button"
                        className="lp-cta-gold w-full py-3 px-4 rounded-xl font-heading font-extrabold text-sm cursor-pointer"
                      >
                        {user ? t('packages.activateCta') : t('packages.cta')}
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="w-full py-3 px-4 rounded-xl bg-[#061a36] hover:bg-[#124fbe] text-white font-heading font-bold text-sm transition-colors duration-200 cursor-pointer"
                      >
                        {user ? t('packages.activateCta') : t('packages.cta')}
                      </button>
                    )}
                  </Link>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 7. FAQ ACCORDION */}
      <section id="faq" className="bg-white py-16 border-t border-[#dae3ef] scroll-mt-32 md:scroll-mt-24">
        <div className="max-w-3xl mx-auto px-4">
          <motion.div
            initial={prefersReduced ? false : { opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.45 }}
            className="text-center mb-10"
          >
            <span className="lp-kicker">{t('faq.tag')}</span>
            <h2 className="mt-3 text-2xl sm:text-4xl font-heading font-extrabold text-[#0c2647] tracking-tight">
              {t('faq.title')}
            </h2>
          </motion.div>

          <div className="space-y-3">
            {faqs.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={idx}
                  className={`rounded-2xl border transition-all duration-200 overflow-hidden ${
                    isOpen
                      ? 'border-[#124fbe]/50 bg-[#f4f8ff] shadow-md shadow-[#061a36]/5'
                      : 'border-[#dae3ef] bg-white hover:border-[#124fbe]/30'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                    className="w-full flex items-center justify-between gap-3 px-5 py-4 text-left font-heading font-bold text-[#0c2647] transition-colors cursor-pointer"
                  >
                    <span className="text-sm sm:text-base">{item.q}</span>
                    <ChevronDown
                      className={`w-5 h-5 shrink-0 transition-transform duration-200 ${
                        isOpen ? 'rotate-180 text-[#124fbe]' : 'text-[#53647a]'
                      }`}
                    />
                  </button>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={prefersReduced ? false : { height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={prefersReduced ? undefined : { height: 0, opacity: 0 }}
                        transition={{ duration: 0.22 }}
                        className="px-5 pb-4 text-sm text-[#425674] leading-relaxed"
                      >
                        {item.a}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 8. CONTACT SECTION */}
      <section id="contact" className="lp-dark-grid text-white py-16 sm:py-20 scroll-mt-32 md:scroll-mt-24">
        <div className="relative max-w-4xl mx-auto px-4 text-center">
          <motion.div
            initial={prefersReduced ? false : { opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.45 }}
          >
            <span className="lp-kicker lp-kicker-dark">{t('contact.tag')}</span>
            <h2 className="mt-3 text-2xl sm:text-4xl font-heading font-extrabold text-white tracking-tight">
              {t('contact.title')}
            </h2>
            <p className="mt-2.5 text-sm sm:text-base text-[#cfe0ff] max-w-xl mx-auto">
              {t('contact.subtitle')}
            </p>
          </motion.div>

          <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 gap-5">
            {CONTACTS.map((c, i) => (
              <motion.div
                key={c.phone}
                initial={prefersReduced ? false : { opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.42, delay: i * 0.1 }}
                className="lp-glass-card p-6 text-left"
              >
                <div className="flex items-center gap-3.5 mb-5">
                  <div className="w-12 h-12 rounded-2xl bg-[#ffcb45] text-[#061a36] flex items-center justify-center shrink-0 shadow-md">
                    <PhoneCall className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="font-heading font-extrabold text-lg text-white">
                      {c.name}
                    </div>
                    <div className="text-sm font-bold text-[#ffdf78]">{c.phone}</div>
                  </div>
                </div>
                <div className="flex gap-2.5">
                  <a href={`tel:${c.phone}`} className="flex-1">
                    <button
                      type="button"
                      className="lp-cta-gold w-full py-2.5 px-3 rounded-xl font-heading font-extrabold text-xs sm:text-sm inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Phone className="w-4 h-4" />
                      {t('contact.callBtn')}
                    </button>
                  </a>
                  <a
                    href={`https://wa.me/91${c.phone}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1"
                  >
                    <button
                      type="button"
                      className="w-full py-2.5 px-3 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-heading font-extrabold text-xs sm:text-sm inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <MessageCircle className="w-4 h-4" />
                      {t('contact.whatsappBtn')}
                    </button>
                  </a>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      <ServiceDetailModal
        service={selectedService}
        onClose={() => setSelectedService(null)}
        onRequestService={(svc) => {
          setSelectedService(null);
          setEnquiryService(svc);
        }}
      />

      <ServiceEnquiryModal
        service={enquiryService}
        onClose={() => setEnquiryService(null)}
      />
    </div>
  );
}
