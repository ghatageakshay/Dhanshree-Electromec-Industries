import { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Briefcase,
  Lock,
  Search,
  Wrench,
  Zap,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  SERVICE_ICONS,
  SERVICE_IMAGES,
  SERVICE_IMAGE_STYLES,
  ServiceDetailModal,
} from '../components/landing/ServiceDetailModal';
import { SkeletonLoader } from '../components/ui/Feedback';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../i18n/LanguageContext';
import { apiRequest } from '../lib/api';
import './LandingHero.css';

export function WorkerCategoriesPage() {
  const { lang, t } = useLanguage();
  const { user } = useAuth();
  const isMr = lang === 'mr';
  const prefersReduced = useReducedMotion();

  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [selectedService, setSelectedService] = useState(null);

  useEffect(() => {
    window.scrollTo(0, 0);
    let active = true;
    apiRequest('/public/categories')
      .then((res) => {
        if (active) setCategories(res.categories || []);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const filtered = categories.filter((cat) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      (cat.nameEn || '').toLowerCase().includes(q) ||
      (cat.nameMr || '').toLowerCase().includes(q) ||
      (cat.descriptionEn || '').toLowerCase().includes(q) ||
      (cat.descriptionMr || '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="landing-body min-h-screen bg-[#f4f8ff]">
      {/* Hero Banner */}
      <section className="lp-dark-grid text-white py-12 sm:py-16">
        <div
          className="lp-ambient-orb pointer-events-none absolute -top-20 right-10 w-64 h-64 rounded-full bg-[#124fbe]/30 blur-3xl"
          aria-hidden="true"
        />
        <div className="relative max-w-6xl mx-auto px-4 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link
              to="/#services"
              className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#cfe0ff] hover:text-[#ffcb45] transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              {t('common.backHome')}
            </Link>
            <Link
              to="/services"
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/10 hover:bg-[#ffcb45] text-[#ffcb45] hover:text-[#061a36] border border-[#ffcb45]/35 text-xs font-extrabold transition-all"
            >
              <Wrench className="w-3.5 h-3.5" />
              {isMr ? 'ग्राहक सेवा पहा →' : 'Looking to Hire Services? →'}
            </Link>
          </div>

          <motion.div
            initial={prefersReduced ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className="max-w-3xl"
          >
            <span className="lp-kicker lp-kicker-dark">
              <Briefcase className="w-3.5 h-3.5" />
              {isMr ? 'कामगार विभाग' : 'For Workers'}
            </span>
            <h1 className="mt-3 text-3xl sm:text-5xl font-heading font-extrabold tracking-tight">
              {isMr ? 'कामगारांसाठी जॉब श्रेणी' : 'Job Categories for Workers'}
            </h1>
            <p className="mt-2.5 text-sm sm:text-base text-[#d9e7ff] leading-relaxed">
              {isMr
                ? 'तुमच्या कौशल्यानुसार कामाची श्रेणी निवडा, नोंदणी करा आणि संपूर्ण महाराष्ट्रातील कामाचे तपशील व संपर्क मिळवा.'
                : 'Choose your skill category, register as a worker, and unlock verified site openings and contact details across Maharashtra.'}
            </p>
          </motion.div>

          {/* Search Bar */}
          <div className="relative max-w-md pt-1">
            <Search className="w-4 h-4 text-[#061a36]/50 absolute left-3.5 top-4" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={isMr ? 'जॉब श्रेणी शोधा...' : 'Search job categories...'}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white text-[#0c2647] text-sm font-semibold outline-none focus:ring-2 focus:ring-[#ffcb45] shadow-md"
            />
          </div>
        </div>
      </section>

      {/* Categories Grid */}
      <section className="max-w-6xl mx-auto px-4 py-12 pb-24">
        <div className="mb-6 flex items-center justify-between">
          <span className="text-xs sm:text-sm font-bold text-[#425674]">
            {filtered.length} {isMr ? 'जॉब श्रेणी उपलब्ध' : 'job categories available'}
          </span>
          <Link
            to={user ? '/jobs' : '/register'}
            className="text-xs sm:text-sm font-extrabold text-[#124fbe] hover:text-[#061a36] inline-flex items-center gap-1"
          >
            {user ? t('hero.browseJobsCta') : t('hero.registerCta')}
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 6 }).map((_, i) => (
              <SkeletonLoader key={i} className="h-72" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-14 bg-white rounded-2xl border border-[#dae3ef] text-sm text-[#53647a] font-semibold">
            {isMr ? 'कोणतीही जुळणारी श्रेणी सापडली नाही.' : 'No matching categories found.'}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((cat, idx) => {
              const Icon = SERVICE_ICONS[cat.icon] || Zap;
              const imageSrc = SERVICE_IMAGES[cat.slug];
              const title = isMr ? cat.nameMr : cat.nameEn;

              return (
                <motion.div
                  key={cat._id}
                  initial={prefersReduced ? false : { opacity: 0, y: 24, scale: 0.98 }}
                  whileInView={{ opacity: 1, y: 0, scale: 1 }}
                  viewport={{ once: true, amount: 0.1 }}
                  transition={{
                    duration: 0.42,
                    delay: Math.min(idx * 0.045, 0.28),
                    ease: [0.22, 1, 0.36, 1],
                  }}
                >
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => setSelectedService(cat)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelectedService(cat);
                      }
                    }}
                    className="lp-service-card group overflow-hidden h-full flex flex-col justify-between cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#124fbe]"
                  >
                    <div>
                      {imageSrc ? (
                        <div className="relative aspect-[2/1] min-h-48 w-full bg-[#061a36] overflow-hidden">
                          <img
                            src={imageSrc}
                            alt={title}
                            style={SERVICE_IMAGE_STYLES[cat.slug]}
                            className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500 ease-out"
                            loading="lazy"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-[#061a36]/50 via-transparent to-transparent opacity-70 group-hover:opacity-35 transition-opacity duration-300" />
                        </div>
                      ) : (
                        <div className="px-5 pt-5">
                          <div className="w-12 h-12 rounded-2xl bg-[#061a36] text-[#ffcb45] flex items-center justify-center shadow-sm">
                            <Icon className="w-6 h-6" />
                          </div>
                        </div>
                      )}

                      <div className="px-5 pt-4">
                        <h2 className="text-lg font-heading font-extrabold text-[#0c2647] group-hover:text-[#124fbe] transition-colors">
                          {title}
                        </h2>
                        <p className="mt-1.5 text-sm text-[#425674] line-clamp-2 leading-relaxed">
                          {isMr ? cat.descriptionMr : cat.descriptionEn}
                        </p>
                      </div>
                    </div>

                    <div className="mx-5 mb-5 mt-5 pt-3.5 border-t border-[#e6eef8] flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#124fbe] group-hover:text-[#061a36] transition-colors">
                        <span>{t('services.viewDetails')}</span>
                        <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1.5 transition-transform duration-200" />
                      </span>
                      <Link
                        to={user ? '/jobs' : '/register'}
                        onClick={(e) => e.stopPropagation()}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#fff8df] px-2.5 py-1.5 text-[11px] font-extrabold text-[#9a6500] hover:bg-[#ffcb45] hover:text-[#061a36] transition-colors"
                      >
                        <Lock className="w-3 h-3" />
                        {user ? t('hero.browseJobsCta') : t('packages.cta')}
                      </Link>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </section>

      <ServiceDetailModal
        service={selectedService}
        onClose={() => setSelectedService(null)}
      />
    </div>
  );
}
