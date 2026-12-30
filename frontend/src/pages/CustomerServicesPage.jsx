import { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Briefcase,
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
import {
  SERVICE_WORKFLOW_STEPS,
  ServiceEnquiryModal,
} from '../components/landing/ServiceEnquiryModal';
import { SkeletonLoader } from '../components/ui/Feedback';
import { useLanguage } from '../i18n/LanguageContext';
import { apiRequest } from '../lib/api';
import './LandingHero.css';

export function CustomerServicesPage() {
  const { lang, t } = useLanguage();
  const isMr = lang === 'mr';
  const prefersReduced = useReducedMotion();

  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [selectedService, setSelectedService] = useState(null);
  const [enquiryService, setEnquiryService] = useState(null);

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
          className="lp-ambient-orb pointer-events-none absolute -top-20 left-10 w-64 h-64 rounded-full bg-[#ffcb45]/20 blur-3xl"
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
              to="/job-categories"
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/10 hover:bg-[#ffcb45] text-[#ffcb45] hover:text-[#061a36] border border-[#ffcb45]/35 text-xs font-extrabold transition-all"
            >
              <Briefcase className="w-3.5 h-3.5" />
              {isMr ? 'कामगार जॉब श्रेणी पहा →' : 'Looking for a Job? →'}
            </Link>
          </div>

          <motion.div
            initial={prefersReduced ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className="max-w-3xl"
          >
            <span className="lp-kicker lp-kicker-dark">
              <Wrench className="w-3.5 h-3.5" />
              {isMr ? 'ग्राहक विभाग' : 'For Customers'}
            </span>
            <h1 className="mt-3 text-3xl sm:text-5xl font-heading font-extrabold tracking-tight">
              {isMr ? 'ग्राहकांसाठी उपलब्ध सेवा' : 'Services for Customers'}
            </h1>
            <p className="mt-2.5 text-sm sm:text-base text-[#d9e7ff] leading-relaxed">
              {isMr
                ? 'तुम्हाला हवी असलेली सेवा निवडा, माहिती पहा आणि थेट सेवा विनंती (Enquiry) पाठवा. आमची टीम तुमच्याशी संपर्क साधेल.'
                : 'Select the service you need, view details, and submit a service enquiry directly — no login required.'}
            </p>
          </motion.div>

          {/* Search Bar */}
          <div className="relative max-w-md pt-1">
            <Search className="w-4 h-4 text-[#061a36]/50 absolute left-3.5 top-4" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={isMr ? 'सेवा शोधा...' : 'Search services...'}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white text-[#0c2647] text-sm font-semibold outline-none focus:ring-2 focus:ring-[#ffcb45] shadow-md"
            />
          </div>
        </div>
      </section>

      {/* 7-Stage Workflow Strip */}
      <section className="bg-white border-b border-[#dae3ef] py-5">
        <div className="max-w-6xl mx-auto px-4 overflow-x-auto">
          <div className="flex items-center gap-2 min-w-max">
            {SERVICE_WORKFLOW_STEPS.map((st, idx) => (
              <div key={st.key} className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#f4f8ff] border border-[#dae3ef] text-xs font-bold text-[#0c2647]">
                  <span className="w-5 h-5 rounded-full bg-[#061a36] text-[#ffcb45] text-[10px] font-extrabold flex items-center justify-center">
                    {idx + 1}
                  </span>
                  <span>{isMr ? st.labelMr : st.labelEn}</span>
                </span>
                {idx < SERVICE_WORKFLOW_STEPS.length - 1 && (
                  <ArrowRight className="w-3.5 h-3.5 text-[#124fbe]" />
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Services Grid */}
      <section className="max-w-6xl mx-auto px-4 py-12 pb-24">
        <div className="mb-6 text-xs sm:text-sm font-bold text-[#425674]">
          {filtered.length} {isMr ? 'सेवा उपलब्ध' : 'services available'}
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 6 }).map((_, i) => (
              <SkeletonLoader key={i} className="h-72" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-14 bg-white rounded-2xl border border-[#dae3ef] text-sm text-[#53647a] font-semibold">
            {isMr ? 'कोणतीही जुळणारी सेवा सापडली नाही.' : 'No matching services found.'}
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

                    <div className="mx-5 mb-5 mt-5 pt-3.5 border-t border-[#e6eef8] space-y-2.5">
                      <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#124fbe] group-hover:text-[#061a36] transition-colors">
                        <span>{t('services.viewDetails')}</span>
                        <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1.5 transition-transform duration-200" />
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setEnquiryService(cat);
                        }}
                        className="lp-cta-gold w-full inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2.5 text-xs font-extrabold cursor-pointer"
                      >
                        <Wrench className="w-3.5 h-3.5" />
                        {isMr ? 'सेवेसाठी विनंती करा' : 'Request a Service'}
                      </button>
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
