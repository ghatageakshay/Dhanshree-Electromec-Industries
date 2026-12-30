import { useLayoutEffect, useRef } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  Building2,
  Cog,
  Cpu,
  Factory,
  HardHat,
  Home,
  Landmark,
  Lock,
  MessageCircle,
  Shield,
  ShieldCheck,
  Sparkles,
  Sun,
  UserCheck,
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
  HardHat,
  Shield,
  Landmark,
  Cog,
  Building2,
  UserCheck,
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
  'civil-engineering-work': '/services/civil-engineering-work.jpg',
  'security-services': '/services/security-services.png',
  'banking-finance': '/services/banking-finance.png',
  'industrial-manufacturing': '/services/industrial-manufacturing.png',
  'private-company': '/services/private-company.png',
  'govt-private-manpower': '/services/govt-private-manpower.png',
};

// Keep faces and equipment in view in both the card and the wider detail dialog.
export const SERVICE_IMAGE_STYLES = {
  'civil-engineering-work': { objectPosition: '50% 40%', transform: 'scale(1.03)' },
  'security-services': { objectPosition: '50% 22%' },
  'banking-finance': { objectPosition: '50% 80%', transform: 'scale(1.01)' },
  'industrial-manufacturing': { objectPosition: '50% 24%' },
  'private-company': { objectPosition: '50% 20%', transform: 'scale(1.03)' },
  'govt-private-manpower': { objectPosition: '50% 35%', transform: 'scale(1.01)' },
};

export function ServiceDetailModal({ service, onClose, onRequestService }) {
  const { lang, t } = useLanguage();
  const { user, subscription } = useAuth();
  const dialog = useRef(null);
  const reducedMotion = useReducedMotion();

  useLayoutEffect(() => {
    const panel = dialog.current;
    if (!panel) return;
    const trigger = document.activeElement;
    panel.showModal();
    return () => {
      panel.close();
      trigger?.focus({ preventScroll: true });
    };
  }, [service]);

  if (!service) return null;

  const Icon = SERVICE_ICONS[service.icon] || Zap;
  const imageSrc = SERVICE_IMAGES[service.slug];
  const title = lang === 'mr' ? service.nameMr : service.nameEn;
  const desc = lang === 'mr' ? service.descriptionMr : service.descriptionEn;
  const waText = encodeURIComponent(
    lang === 'mr'
      ? `नमस्कार, मला "${title}" या सेवेबाबत माहिती हवी आहे.`
      : `Hello, I would like more information about "${title}" service.`
  );
  const customerWaText = encodeURIComponent(
    lang === 'mr'
      ? `नमस्कार, मला ग्राहक म्हणून "${title}" ही सेवा घ्यायची आहे. कृपया संपर्क करा.`
      : `Hello, I would like to get "${title}" service as a customer. Please contact me.`
  );

  return (
    <dialog
      ref={dialog}
      aria-label={title}
      lang={lang}
      onCancel={onClose}
      className="m-auto w-full max-w-lg bg-transparent p-4 backdrop:bg-navy/60 backdrop:backdrop-blur-xs"
    >
        <motion.div
          initial={reducedMotion ? false : { opacity: 0, scale: 0.96, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          className="bg-white rounded-2xl border border-[#dae3ef] shadow-2xl w-full overflow-hidden relative"
        >
          <button
            type="button"
            onClick={onClose}
            aria-label={t('services.close')}
            className="absolute top-3 right-3 z-10 w-9 h-9 rounded-full bg-[#061a36]/80 text-white flex items-center justify-center hover:bg-[#ffcb45] hover:text-[#061a36] shadow-md transition-colors cursor-pointer backdrop-blur-xs"
          >
            <X className="w-5 h-5" />
          </button>

          {imageSrc ? (
            <div className="relative h-52 w-full bg-[#061a36] overflow-hidden">
              <img
                src={imageSrc}
                alt={title}
                style={SERVICE_IMAGE_STYLES[service.slug]}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#061a36]/55 via-transparent to-transparent" />
            </div>
          ) : (
            <div className="px-6 pt-6">
              <div className="w-12 h-12 rounded-2xl bg-[#061a36] text-[#ffcb45] flex items-center justify-center shadow-md">
                <Icon className="w-6 h-6" />
              </div>
            </div>
          )}

          <div className="p-6">
          <h3 className="text-2xl font-heading font-extrabold text-[#0c2647] pr-8">
            {title}
          </h3>
          <p className="mt-2 text-sm sm:text-base text-[#425674] leading-relaxed">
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
                <button
                  type="button"
                  className="lp-cta-gold w-full py-3.5 px-5 rounded-xl font-heading font-extrabold text-sm sm:text-base inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Lock className="w-4 h-4" />
                  {user ? t('jobPreview.subscribeUnlock') : t('packages.cta')}
                </button>
              </Link>
            )}
            {onRequestService ? (
              <button
                type="button"
                onClick={() => onRequestService(service)}
                className="lp-cta-gold w-full py-3.5 px-5 rounded-xl font-heading font-extrabold text-sm sm:text-base inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Wrench className="w-4 h-4" />
                {lang === 'mr' ? 'सेवेसाठी विनंती करा (Request a Service)' : 'Request a Service'}
              </button>
            ) : (
              <a
                href={`https://wa.me/917620260516?text=${customerWaText}`}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full"
              >
                <Button
                  variant="outline"
                  size="lg"
                  className="w-full border-emerald-200 text-emerald-700 hover:bg-emerald-50"
                >
                  <Wrench className="w-5 h-5" />
                  {t('services.getService')}
                </Button>
              </a>
            )}
          </div>
          </div>
        </motion.div>
    </dialog>
  );
}
