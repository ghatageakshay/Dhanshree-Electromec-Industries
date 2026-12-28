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
  Layers,
  Lock,
  LogIn,
  MapPin,
  MessageCircle,
  Phone,
  PhoneCall,
  ShieldCheck,
  UserPlus,
  Zap,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { CountUpStat } from '../components/landing/CountUpStat';
import {
  SERVICE_ICONS,
  SERVICE_IMAGES,
  ServiceDetailModal,
} from '../components/landing/ServiceDetailModal';
import { BrandLogo } from '../components/layout/Navbar';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { SkeletonLoader } from '../components/ui/Feedback';
import { Ribbon } from '../components/ui/Ribbon';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../i18n/LanguageContext';
import { apiRequest } from '../lib/api';

const CONTACTS = [
  { name: 'दत्ता बरेवाड', phone: '7620260516' },
  { name: 'प्रदिपकुमार मानखेडकर', phone: '7875393780' },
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
  const { user, subscription } = useAuth();
  const prefersReduced = useReducedMotion();

  const [categories, setCategories] = useState([]);
  const [packages, setPackages] = useState([]);
  const [content, setContent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedService, setSelectedService] = useState(null);
  const [openFaq, setOpenFaq] = useState(0);

  useEffect(() => {
    let active = true;
    Promise.all([
      apiRequest('/public/categories').catch(() => ({ categories: [] })),
      apiRequest('/public/packages').catch(() => ({ packages: [] })),
      apiRequest('/public/content').catch(() => ({ content: null })),
    ]).then(([catRes, pkgRes, contentRes]) => {
      if (!active) return;
      setCategories(catRes.categories || []);
      setPackages(pkgRes.packages || []);
      setContent(contentRes.content || null);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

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
    <div>
      {/* 1. HERO SECTION */}
      <section className="relative bg-gradient-to-br from-[#0F2942] via-[#133252] to-[#1E293B] text-white pt-10 pb-16 sm:pt-14 sm:pb-20 overflow-hidden">
        {/* Subtle Animated Circuit / Grid Background */}
        <div
          className="absolute inset-0 opacity-15 pointer-events-none"
          aria-hidden="true"
          style={{
            backgroundImage:
              'radial-gradient(circle at 1px 1px, rgba(245, 158, 11, 0.45) 1px, transparent 0)',
            backgroundSize: '28px 28px',
          }}
        />
        <div
          className="absolute -top-24 -right-24 w-80 h-80 rounded-full bg-bright-yellow/15 blur-3xl pointer-events-none"
          aria-hidden="true"
        />
        <div
          className="absolute -bottom-24 -left-24 w-80 h-80 rounded-full bg-blue-500/20 blur-3xl pointer-events-none"
          aria-hidden="true"
        />

        <div className="relative max-w-5xl mx-auto px-4 text-center">
          <motion.div
            initial={prefersReduced ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="flex flex-col items-center gap-3.5"
          >
            <BrandLogo className="w-20 h-20 sm:w-24 sm:h-24 shadow-xl" />
            <Ribbon>{t('brand.ribbon')}</Ribbon>
          </motion.div>

          <motion.h1
            initial={prefersReduced ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.08 }}
            className="mt-5 text-3xl sm:text-5xl md:text-6xl font-heading font-extrabold text-white tracking-tight"
          >
            {t('brand.name')}
          </motion.h1>

          <div className="flex items-center justify-center gap-2.5 my-3">
            <span className="h-0.5 w-14 sm:w-24 rounded-full bg-bright-yellow/70" />
            <Zap className="w-5 h-5 text-bright-yellow fill-bright-yellow" />
            <span className="h-0.5 w-14 sm:w-24 rounded-full bg-bright-yellow/70" />
          </div>

          <p className="text-base sm:text-xl font-medium text-slate-200 max-w-2xl mx-auto">
            {t('brand.subtitle')}
          </p>

          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-white/10 border border-white/15 text-amber-300">
              {t('hero.badge1')}
            </span>
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-white/10 border border-white/15 text-sky-200">
              {t('hero.badge2')}
            </span>
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-white/10 border border-white/15 text-emerald-300">
              {t('hero.badge3')}
            </span>
          </div>

          {/* Auth-Aware Primary CTAs */}
          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4">
            {!user ? (
              <>
                <Link to="/register" className="w-full sm:w-auto">
                  <Button variant="primary" size="lg" className="w-full sm:w-auto">
                    <UserPlus className="w-5 h-5" />
                    {t('hero.registerCta')}
                  </Button>
                </Link>
                <Link to="/login" className="w-full sm:w-auto">
                  <Button
                    variant="outline"
                    size="lg"
                    className="w-full sm:w-auto bg-white/10 text-white border-white/25 hover:bg-white/20"
                  >
                    <LogIn className="w-5 h-5" />
                    {t('hero.loginCta')}
                  </Button>
                </Link>
              </>
            ) : (
              <>
                <Link
                  to={user.role === 'admin' ? '/admin' : '/jobs'}
                  className="w-full sm:w-auto"
                >
                  <Button variant="primary" size="lg" className="w-full sm:w-auto">
                    <Briefcase className="w-5 h-5" />
                    {user.role === 'admin' ? t('nav.adminPanel') : t('hero.browseJobsCta')}
                  </Button>
                </Link>
                {user.role === 'worker' && (
                  <Link to="/subscription" className="w-full sm:w-auto">
                    <Button
                      variant="outline"
                      size="lg"
                      className="w-full sm:w-auto bg-white/10 text-white border-white/25 hover:bg-white/20"
                    >
                      <CreditCard className="w-5 h-5 text-bright-yellow" />
                      {t('hero.viewPlansCta')}
                    </Button>
                  </Link>
                )}
              </>
            )}
          </div>

          {/* Glassmorphic Stats Row */}
          <div className="mt-10 grid grid-cols-3 gap-2.5 sm:gap-4 max-w-2xl mx-auto">
            <a
              href="#services"
              className="block rounded-2xl transition-transform hover:scale-[1.03] focus:outline-none focus:ring-2 focus:ring-bright-yellow"
            >
              <CountUpStat
                target={categories.length || 9}
                label={t('hero.statServices')}
                icon={Zap}
                iconColor="text-bright-yellow"
              />
            </a>
            <a
              href="#packages"
              className="block rounded-2xl transition-transform hover:scale-[1.03] focus:outline-none focus:ring-2 focus:ring-bright-yellow"
            >
              <CountUpStat
                target={packages.length || 3}
                label={t('hero.statPlans')}
                icon={Layers}
                iconColor="text-emerald-400"
              />
            </a>
            <a
              href="#contact"
              className="block rounded-2xl transition-transform hover:scale-[1.03] focus:outline-none focus:ring-2 focus:ring-bright-yellow"
            >
              <CountUpStat
                target={CONTACTS.length}
                label={t('hero.statContacts')}
                icon={PhoneCall}
                iconColor="text-orange-400"
              />
            </a>
          </div>
        </div>
      </section>

      {/* 2. ABOUT US & TRUST CREDENTIALS */}
      <section className="bg-white py-12 border-b border-slate-100">
        <div className="max-w-5xl mx-auto px-4 space-y-6">
          <motion.div
            initial={prefersReduced ? false : { opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.4 }}
            className="text-center max-w-3xl mx-auto"
          >
            <Badge variant="new">{t('intro.tag')}</Badge>
            <h2 className="mt-3 text-2xl sm:text-3xl font-heading font-extrabold text-navy">
              {introTitle}
            </h2>
            <p className="mt-3 text-sm sm:text-base text-slate-600 leading-relaxed">
              {introBody}
            </p>
          </motion.div>

          {/* Trust & Credentials Strip */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pt-2">
            {[
              { icon: Award, label: t('intro.trust1'), color: 'text-amber-600 bg-amber-50' },
              { icon: Zap, label: t('intro.trust2'), color: 'text-blue-600 bg-blue-50' },
              { icon: MapPin, label: t('intro.trust3'), color: 'text-orange-600 bg-orange-50' },
              { icon: ShieldCheck, label: t('intro.trust4'), color: 'text-emerald-600 bg-emerald-50' },
            ].map((item, i) => {
              const Icon = item.icon;
              return (
                <div
                  key={i}
                  className="flex items-center gap-2.5 p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80"
                >
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${item.color}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className="text-xs sm:text-sm font-bold text-navy leading-snug">
                    {item.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 3. ALL 9 SERVICES */}
      <section id="services" className="bg-slate-50 py-14 scroll-mt-16">
        <div className="max-w-6xl mx-auto px-4">
          <div className="text-center mb-10">
            <Badge variant="ongoing">{t('services.tag')}</Badge>
            <h2 className="mt-2 text-2xl sm:text-4xl font-heading font-extrabold text-navy">
              {t('services.title')}
            </h2>
            <p className="mt-2 text-sm sm:text-base text-slate-600">
              {t('services.subtitle')}
            </p>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {Array.from({ length: 6 }).map((_, i) => (
                <SkeletonLoader key={i} className="h-48" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {categories.map((cat, idx) => {
                const Icon = SERVICE_ICONS[cat.icon] || Zap;
                const imageSrc = SERVICE_IMAGES[cat.slug];
                const theme = SERVICE_THEMES[cat.slug] || {
                  badge: 'bg-royal text-white',
                  borderTop: 'border-t-4 border-t-royal',
                };
                const title = lang === 'mr' ? cat.nameMr : cat.nameEn;
                const waText = encodeURIComponent(
                  `नमस्कार, मला "${title}" या सेवेबाबत माहिती हवी आहे.`
                );

                return (
                  <motion.div
                    key={cat._id}
                    initial={prefersReduced ? false : { opacity: 0, y: 16 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.15 }}
                    transition={{ duration: 0.3, delay: Math.min(idx * 0.04, 0.25) }}
                  >
                    <Card
                      interactive
                      onClick={() => setSelectedService(cat)}
                      className={`group overflow-hidden h-full flex flex-col justify-between border border-slate-200 hover:shadow-lg transition-shadow ${theme.borderTop}`}
                    >
                      <div>
                        {imageSrc ? (
                          <div className="relative h-44 w-full bg-slate-100 overflow-hidden">
                            <img
                              src={imageSrc}
                              alt={title}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                              loading="lazy"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-navy/40 via-transparent to-transparent" />
                            <div
                              className={`absolute bottom-3 left-4 w-10 h-10 rounded-xl ${theme.badge} flex items-center justify-center shadow-md border-2 border-white`}
                            >
                              <Icon className="w-5 h-5" />
                            </div>
                          </div>
                        ) : (
                          <div className="px-5 pt-5">
                            <div
                              className={`w-12 h-12 rounded-2xl ${theme.badge} flex items-center justify-center shadow-sm mb-2`}
                            >
                              <Icon className="w-6 h-6" />
                            </div>
                          </div>
                        )}

                        <div className="px-5 pt-4">
                          <h3 className="text-lg font-heading font-extrabold text-navy">
                            {title}
                          </h3>
                          <p className="mt-1.5 text-sm text-slate-600 line-clamp-2">
                            {lang === 'mr' ? cat.descriptionMr : cat.descriptionEn}
                          </p>
                        </div>
                      </div>

                      <div className="mx-5 mb-5 mt-5 pt-3 border-t border-slate-100 flex items-center justify-between">
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-poster-red">
                          <span>{t('services.viewDetails')}</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </span>

                        {subscription && (
                          <a
                            href={`https://wa.me/917620260516?text=${waText}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            aria-label={t('services.enquireWhatsapp')}
                            title={t('services.enquireWhatsapp')}
                            className="w-8 h-8 rounded-full bg-emerald-50 text-emerald-600 hover:bg-emerald-600 hover:text-white flex items-center justify-center transition-colors"
                          >
                            <MessageCircle className="w-4 h-4" />
                          </a>
                        )}
                      </div>
                    </Card>
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* 4. HOW IT WORKS — CONNECTED TIMELINE STEPPER */}
      <section className="bg-white py-14 border-y border-slate-100">
        <div className="max-w-6xl mx-auto px-4">
          <div className="text-center mb-10">
            <Badge variant="new">{t('howItWorks.tag')}</Badge>
            <h2 className="mt-2 text-2xl sm:text-4xl font-heading font-extrabold text-navy">
              {t('howItWorks.title')}
            </h2>
            <p className="mt-2 text-sm sm:text-base text-slate-600">
              {t('howItWorks.subtitle')}
            </p>
          </div>

          <div className="relative grid grid-cols-1 md:grid-cols-4 gap-6">
            {/* Horizontal connector line on desktop */}
            <div
              className="hidden md:block absolute top-7 left-[12%] right-[12%] h-0.5 bg-gradient-to-r from-amber-400 via-orange-500 to-emerald-500"
              aria-hidden="true"
            />
            {howSteps.map((step) => {
              const Icon = step.icon;
              return (
                <div
                  key={step.num}
                  className="relative flex md:flex-col items-start md:items-center gap-4 md:text-center bg-slate-50 md:bg-transparent p-4 md:p-0 rounded-2xl border md:border-0 border-slate-200"
                >
                  <div className="relative z-10 w-14 h-14 rounded-full bg-gradient-to-br from-[#F59E0B] to-[#EA580C] text-white flex items-center justify-center shadow-md shrink-0 border-4 border-white">
                    <Icon className="w-6 h-6" />
                    <span className="absolute -top-1 -right-1 w-6 h-6 rounded-full bg-navy text-bright-yellow text-xs font-extrabold flex items-center justify-center border-2 border-white">
                      {step.num}
                    </span>
                  </div>
                  <div>
                    <h3 className="font-heading font-extrabold text-lg text-navy">
                      {step.title}
                    </h3>
                    <p className="mt-1 text-sm text-slate-600">{step.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 5. RECENT JOB OPENINGS PREVIEW */}
      <section className="bg-navy text-white py-14">
        <div className="max-w-6xl mx-auto px-4">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-bright-yellow text-navy">
                {t('jobPreview.tag')}
              </span>
              <h2 className="mt-2 text-2xl sm:text-3xl font-heading font-extrabold text-white">
                {t('jobPreview.title')}
              </h2>
              <p className="mt-1 text-sm text-slate-300">
                {t('jobPreview.subtitle')}
              </p>
            </div>
            <Link to={user ? '/jobs' : '/register'}>
              <Button variant="yellow" size="sm">
                {t('jobPreview.viewAll')}
                <ArrowRight className="w-4 h-4" />
              </Button>
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {SAMPLE_JOB_PREVIEWS.map((job) => (
              <div
                key={job.id}
                className="rounded-2xl bg-white/10 backdrop-blur-sm border border-white/15 p-5 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-bright-yellow text-navy uppercase">
                      {job.status === 'new'
                        ? t('jobs.statusNew')
                        : job.status === 'ongoing'
                        ? t('jobs.statusOngoing')
                        : t('jobs.statusClosed')}
                    </span>
                    <span className="text-xs font-semibold text-amber-300">
                      {lang === 'mr' ? job.categoryMr : job.categoryEn}
                    </span>
                  </div>
                  <h3 className="font-heading font-bold text-lg text-white">
                    {lang === 'mr' ? job.titleMr : job.titleEn}
                  </h3>
                  <div className="mt-2 flex items-center gap-1.5 text-xs text-slate-300">
                    <MapPin className="w-3.5 h-3.5 text-bright-yellow" />
                    <span>{job.district}</span>
                  </div>
                  <div className="mt-3 text-xs font-mono text-slate-300 bg-black/20 px-3 py-1.5 rounded-lg inline-block">
                    {t('jobPreview.contactMasked')}
                  </div>
                </div>

                <Link
                  to={user ? '/subscription' : '/register'}
                  className="mt-4 inline-flex items-center justify-center gap-1.5 w-full py-2 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-bold text-bright-yellow transition-colors"
                >
                  <Lock className="w-3.5 h-3.5" />
                  {t('jobPreview.subscribeUnlock')}
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 6. SUBSCRIPTION PACKAGES */}
      <section id="packages" className="bg-slate-50 py-16 scroll-mt-16">
        <div className="max-w-5xl mx-auto px-4">
          <div className="text-center mb-10">
            <Badge variant="recommended">{t('packages.tag')}</Badge>
            <h2 className="mt-2 text-2xl sm:text-4xl font-heading font-extrabold text-navy">
              {t('packages.title')}
            </h2>
            <p className="mt-2 text-sm sm:text-base text-slate-600">
              {t('packages.subtitle')}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
            {packages.map((pkg) => {
              const features = lang === 'mr' ? pkg.featuresMr : pkg.featuresEn;
              const isPop = Boolean(pkg.isRecommended);
              return (
                <Card
                  key={pkg._id}
                  interactive
                  className={`p-6 flex flex-col justify-between relative transition-all ${
                    isPop
                      ? 'md:scale-105 z-10 border-4 border-bright-yellow shadow-2xl shadow-amber-500/20 bg-white py-8'
                      : 'border border-slate-200 bg-white'
                  }`}
                >
                  <div>
                    {isPop && (
                      <div className="mb-3">
                        <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-extrabold bg-gradient-to-r from-[#F59E0B] to-[#EA580C] text-white shadow-sm">
                          {t('packages.recommended')}
                        </span>
                      </div>
                    )}
                    <h3 className="text-xl font-heading font-extrabold text-navy">
                      {lang === 'mr' ? pkg.nameMr : pkg.nameEn}
                    </h3>
                    <div className="mt-3 flex items-baseline gap-1.5">
                      <span className="text-3xl sm:text-4xl font-heading font-extrabold text-navy">
                        ₹{pkg.priceInr}
                      </span>
                      <span className="text-xs font-bold text-slate-500">
                        / {pkg.durationDays} {t('packages.days')}
                      </span>
                    </div>

                    <ul className="mt-5 space-y-2.5 text-sm text-slate-700">
                      {(features || []).map((f, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <CheckCircle2 className="w-4 h-4 text-emerald shrink-0 mt-0.5" />
                          <span>{f}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <Link to={user ? '/subscription' : '/register'} className="mt-6 block">
                    <Button
                      variant={isPop ? 'primary' : 'secondary'}
                      size="md"
                      className="w-full"
                    >
                      {user ? t('packages.activateCta') : t('packages.cta')}
                    </Button>
                  </Link>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* 7. FAQ ACCORDION */}
      <section className="bg-white py-14 border-t border-slate-100">
        <div className="max-w-3xl mx-auto px-4">
          <div className="text-center mb-8">
            <Badge variant="info">{t('faq.tag')}</Badge>
            <h2 className="mt-2 text-2xl sm:text-3xl font-heading font-extrabold text-navy">
              {t('faq.title')}
            </h2>
          </div>

          <div className="space-y-3">
            {faqs.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={idx}
                  className="rounded-2xl border border-slate-200 bg-slate-50/70 overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                    className="w-full flex items-center justify-between gap-3 px-5 py-4 text-left font-heading font-bold text-navy hover:bg-slate-100/70 transition-colors cursor-pointer"
                  >
                    <span className="text-sm sm:text-base">{item.q}</span>
                    <ChevronDown
                      className={`w-5 h-5 text-poster-red shrink-0 transition-transform ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={prefersReduced ? false : { height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={prefersReduced ? undefined : { height: 0, opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        className="px-5 pb-4 text-sm text-slate-600 leading-relaxed"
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
      <section id="contact" className="bg-slate-50 border-t border-slate-200 py-14 scroll-mt-16">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <Badge variant="info">{t('contact.tag')}</Badge>
          <h2 className="mt-2 text-2xl sm:text-4xl font-heading font-extrabold text-navy">
            {t('contact.title')}
          </h2>
          <p className="mt-2 text-sm sm:text-base text-slate-600 max-w-xl mx-auto">
            {t('contact.subtitle')}
          </p>

          <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {CONTACTS.map((c) => (
              <Card key={c.phone} className="p-5 text-left border border-slate-200">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-11 h-11 rounded-2xl bg-navy text-bright-yellow flex items-center justify-center shrink-0">
                    <PhoneCall className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="font-heading font-extrabold text-lg text-navy">
                      {c.name}
                    </div>
                    <div className="text-sm font-bold text-poster-red">{c.phone}</div>
                  </div>
                </div>
                <div className="flex gap-2.5">
                  <a href={`tel:${c.phone}`} className="flex-1">
                    <Button variant="primary" size="sm" className="w-full">
                      <Phone className="w-4 h-4" />
                      {t('contact.callBtn')}
                    </Button>
                  </a>
                  <a
                    href={`https://wa.me/91${c.phone}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1"
                  >
                    <Button
                      variant="secondary"
                      size="sm"
                      className="w-full bg-emerald border-emerald hover:bg-emerald-600"
                    >
                      <MessageCircle className="w-4 h-4" />
                      {t('contact.whatsappBtn')}
                    </Button>
                  </a>
                </div>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <ServiceDetailModal
        service={selectedService}
        onClose={() => setSelectedService(null)}
      />
    </div>
  );
}
