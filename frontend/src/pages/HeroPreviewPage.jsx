import { motion, useReducedMotion } from 'framer-motion';
import { PhoneCall, Sun, UserPlus, LogIn, Zap } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../i18n/LanguageContext';
import { BrandLogo } from '../components/layout/Navbar';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Ribbon } from '../components/ui/Ribbon';
import { SwooshDivider } from '../components/ui/SwooshDivider';

function TransmissionScene() {
  const prefersReduced = useReducedMotion();

  return (
    <div className="relative w-full max-w-4xl mx-auto mt-6 pointer-events-none select-none" aria-hidden="true">
      {/* Animated Solar Sun */}
      <motion.div
        animate={prefersReduced ? undefined : { rotate: 360 }}
        transition={{ duration: 28, repeat: Infinity, ease: 'linear' }}
        className="absolute -top-6 right-6 sm:right-14 w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-bright-yellow/30 flex items-center justify-center"
      >
        <div className="w-11 h-11 sm:w-14 sm:h-14 rounded-full bg-bright-yellow shadow-lg shadow-bright-yellow/50 flex items-center justify-center">
          <Sun className="w-6 h-6 sm:w-8 sm:h-8 text-poster-red" />
        </div>
      </motion.div>

      {/* Transmission Towers & Transformer Vector Artwork */}
      <svg
        viewBox="0 0 900 180"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-28 sm:h-40"
      >
        {/* Power lines */}
        <path
          d="M110 42 Q 280 86 450 42 Q 620 86 790 42"
          stroke="#04377C"
          strokeWidth="2.5"
          strokeDasharray="6 4"
        />
        <path
          d="M90 68 Q 270 108 450 68 Q 630 108 810 68"
          stroke="#C30807"
          strokeWidth="2"
        />

        {/* Left Transmission Tower */}
        <g stroke="#032366" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M110 22 L82 165 M110 22 L138 165" />
          <path d="M72 42 H148 M64 68 H156 M88 115 H132" />
          <path d="M88 115 L138 165 M132 115 L82 165" />
        </g>

        {/* Center Substation / Transformer (DTC) */}
        <g transform="translate(385, 78)">
          <rect x="0" y="22" width="130" height="65" rx="8" fill="#04377C" stroke="#032366" strokeWidth="3" />
          <rect x="14" y="34" width="38" height="42" rx="4" fill="#D5ECF4" />
          <rect x="62" y="34" width="54" height="18" rx="4" fill="#FFC20E" />
          <rect x="62" y="58" width="54" height="18" rx="4" fill="#C30807" />
          {/* Insulators */}
          <rect x="22" y="4" width="10" height="18" rx="2" fill="#C30807" />
          <rect x="60" y="4" width="10" height="18" rx="2" fill="#C30807" />
          <rect x="98" y="4" width="10" height="18" rx="2" fill="#C30807" />
        </g>

        {/* Right Transmission Tower */}
        <g stroke="#032366" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M790 22 L762 165 M790 22 L818 165" />
          <path d="M752 42 H828 M744 68 H836 M768 115 H812" />
          <path d="M768 115 L818 165 M812 115 L762 165" />
        </g>

        {/* Ground line */}
        <rect x="0" y="164" width="900" height="16" rx="8" fill="#032366" />
      </svg>
    </div>
  );
}

export function HeroPreviewPage() {
  const { t } = useLanguage();
  const prefersReduced = useReducedMotion();

  return (
    <div>
      {/* Hero Section */}
      <section className="relative bg-gradient-to-b from-sky-blue via-sky-blue/70 to-white pt-8 sm:pt-12 overflow-hidden">
        <div className="max-w-5xl mx-auto px-4 text-center">
          {/* Client Logo + Government Contractor Ribbon */}
          <motion.div
            initial={prefersReduced ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="flex flex-col items-center gap-3"
          >
            <BrandLogo className="w-20 h-20 sm:w-24 sm:h-24" />
            <Ribbon>{t('brand.ribbon')}</Ribbon>
          </motion.div>

          {/* Company Name */}
          <motion.h1
            initial={prefersReduced ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.08 }}
            className="mt-4 text-3xl sm:text-5xl md:text-6xl font-heading font-extrabold text-poster-red tracking-tight drop-shadow-sm"
          >
            {t('brand.name')}
          </motion.h1>

          {/* Lightning accent line */}
          <div className="flex items-center justify-center gap-2 my-2">
            <span className="h-1 w-14 sm:w-24 rounded-full bg-bright-yellow" />
            <Zap className="w-5 h-5 text-poster-red fill-bright-yellow" />
            <span className="h-1 w-14 sm:w-24 rounded-full bg-bright-yellow" />
          </div>

          <p className="text-base sm:text-xl font-bold text-navy max-w-2xl mx-auto">
            {t('brand.subtitle')}
          </p>

          {/* Highlight chips */}
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
            <Badge variant="new">{t('hero.badge1')}</Badge>
            <Badge variant="ongoing">{t('hero.badge2')}</Badge>
            <Badge variant="info">{t('hero.badge3')}</Badge>
          </div>

          {/* Primary CTAs */}
          <div className="mt-7 flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4">
            <Link to="/register" className="w-full sm:w-auto">
              <Button variant="primary" size="lg" className="w-full sm:w-auto">
                <UserPlus className="w-5 h-5" />
                {t('hero.registerCta')}
              </Button>
            </Link>
            <Link to="/login" className="w-full sm:w-auto">
              <Button variant="secondary" size="lg" className="w-full sm:w-auto">
                <LogIn className="w-5 h-5" />
                {t('hero.loginCta')}
              </Button>
            </Link>
          </div>

          {/* Direct Contacts */}
          <div className="mt-6 inline-flex flex-wrap items-center justify-center gap-3 bg-white/90 border-2 border-royal/25 rounded-2xl px-4 py-2.5 shadow-sm text-xs sm:text-sm font-semibold text-navy">
            <span className="text-poster-red font-bold">{t('hero.contactPrompt')}:</span>
            <a href="tel:7620260516" className="inline-flex items-center gap-1 hover:text-poster-red">
              <PhoneCall className="w-3.5 h-3.5 text-royal" />
              दत्ता बरेवाड (7620260516)
            </a>
            <span className="hidden sm:inline text-royal/40">|</span>
            <a href="tel:7875393780" className="inline-flex items-center gap-1 hover:text-poster-red">
              <PhoneCall className="w-3.5 h-3.5 text-royal" />
              प्रदिपकुमार मानखेडकर (7875393780)
            </a>
          </div>

          <TransmissionScene />
        </div>

        {/* Curved Red & Yellow Swoosh Divider */}
        <SwooshDivider />
      </section>

      {/* Phase 1 Component Preview Strip */}
      <section className="max-w-5xl mx-auto px-4 py-10 pb-24">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card interactive className="p-5">
            <Badge variant="new">Phase 1 Ready</Badge>
            <h3 className="mt-3 text-lg font-bold text-navy">11 MongoDB Collections</h3>
            <p className="mt-1 text-sm text-royal/85">
              Users, WorkerProfiles, Locations, Categories, Jobs, Packages, Subscriptions, Payments, MessageLogs, Consents &amp; AuditLogs.
            </p>
          </Card>

          <Card interactive className="p-5">
            <Badge variant="ongoing">Auth &amp; Security</Badge>
            <h3 className="mt-3 text-lg font-bold text-navy">OTP + Admin 2FA</h3>
            <p className="mt-1 text-sm text-royal/85">
              Rate-limited mobile OTP for workers, email + password + 2FA for admins, plus DPDP consent logging.
            </p>
          </Card>

          <Card interactive className="p-5">
            <Badge variant="recommended">Bilingual UI</Badge>
            <h3 className="mt-3 text-lg font-bold text-navy">मराठी &amp; English</h3>
            <p className="mt-1 text-sm text-royal/85">
              Poster-inspired Navy, Royal Blue, Red &amp; Yellow tokens with Baloo 2 and Noto Sans Devanagari fonts.
            </p>
          </Card>
        </div>
      </section>
    </div>
  );
}
