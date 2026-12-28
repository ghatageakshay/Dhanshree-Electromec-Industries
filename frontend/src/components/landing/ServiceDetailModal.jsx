import { AnimatePresence, motion } from 'framer-motion';
import {
  Cpu,
  Factory,
  Home,
  Lock,
  MessageCircle,
  ShieldCheck,
  Sparkles,
  Sun,
  Users,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../i18n/LanguageContext';
import { Button } from '../ui/Button';

export const SERVICE_ICONS = {
  Zap,
  Cpu,
  Sun,
  Users,
  Wrench,
  Factory,
  Home,
  Sparkles,
  ShieldCheck,
};

export const SERVICE_IMAGES = {
  'lt-ht-works': '/services/lt_and_ht_works.png',
  'transformer-dtc': '/services/transformer.png',
  solar: '/services/solar.png',
  'manpower-supply': '/services/manpower.png',
  'maintenance-services': '/services/mainttaince.png',
  'industrial-wiring': '/services/industrialwiring.png',
  'house-wiring': '/services/housewiring.png',
  'house-keeping': '/services/housekeeping.png',
  'pest-control': '/services/pestcontrol.png',
};

export function ServiceDetailModal({ service, onClose }) {
  const { lang, t } = useLanguage();
  const { user, subscription } = useAuth();

  if (!service) return null;

  const Icon = SERVICE_ICONS[service.icon] || Zap;
  const imageSrc = SERVICE_IMAGES[service.slug];
  const title = lang === 'mr' ? service.nameMr : service.nameEn;
  const desc = lang === 'mr' ? service.descriptionMr : service.descriptionEn;
  const waText = encodeURIComponent(
    `नमस्कार, मला "${title}" या सेवेबाबत माहिती हवी आहे.`
  );

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy/60 backdrop-blur-xs">
        <motion.div
          initial={{ opacity: 0, scale: 0.94, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.94 }}
          className="bg-white rounded-3xl border-4 border-bright-yellow shadow-2xl max-w-md w-full overflow-hidden relative"
        >
          <button
            type="button"
            onClick={onClose}
            aria-label={t('services.close')}
            className="absolute top-3 right-3 z-10 w-9 h-9 rounded-full bg-white/90 text-navy flex items-center justify-center hover:bg-bright-yellow shadow-md transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>

          {imageSrc && (
            <div className="relative h-48 w-full bg-slate-100 overflow-hidden">
              <img
                src={imageSrc}
                alt={title}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-navy/50 via-transparent to-transparent" />
              <div className="absolute bottom-3 left-5 w-11 h-11 rounded-xl bg-royal text-bright-yellow flex items-center justify-center shadow-lg border-2 border-white">
                <Icon className="w-6 h-6" />
              </div>
            </div>
          )}

          <div className="p-6">
          {!imageSrc && (
            <div className="w-14 h-14 rounded-2xl bg-royal text-bright-yellow flex items-center justify-center shadow-md mb-4">
              <Icon className="w-7 h-7" />
            </div>
          )}

          <h3 className="text-2xl font-heading font-extrabold text-navy pr-8">
            {title}
          </h3>
          <p className="mt-2 text-sm sm:text-base text-navy/85 leading-relaxed">
            {desc}
          </p>

          <div className="mt-6 flex flex-col gap-2.5">
            {subscription ? (
              <a
                href={`https://wa.me/917620260516?text=${waText}`}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full"
              >
                <Button variant="primary" size="lg" className="w-full bg-emerald-600 border-emerald-600 hover:bg-emerald-700">
                  <MessageCircle className="w-5 h-5" />
                  {t('services.enquireWhatsapp')}
                </Button>
              </a>
            ) : (
              <Link to={user ? '/subscription' : '/register'} onClick={onClose} className="w-full">
                <Button variant="primary" size="lg" className="w-full">
                  <Lock className="w-4 h-4" />
                  {user ? t('jobPreview.subscribeUnlock') : t('packages.cta')}
                </Button>
              </Link>
            )}
          </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
