import { MessageCircle, Phone } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../i18n/LanguageContext';

export function FloatingContactButtons() {
  const { t } = useLanguage();
  const { pathname } = useLocation();
  const { subscription } = useAuth();

  if (pathname.startsWith('/admin') || !subscription) {
    return null;
  }

  return (
    <div className="fixed bottom-20 md:bottom-6 right-5 z-30 flex flex-col gap-3 items-end">
      <a
        href="https://wa.me/917620260516"
        target="_blank"
        rel="noopener noreferrer"
        aria-label={t('common.whatsapp')}
        className="group relative flex items-center justify-center w-12 h-12 rounded-full bg-emerald text-white shadow-lg shadow-emerald-600/30 hover:scale-110 transition-transform border-2 border-white"
      >
        <span className="pointer-events-none absolute right-14 px-2.5 py-1 rounded-lg bg-navy text-white text-xs font-bold whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity shadow-md">
          {t('common.whatsappTooltip')}
        </span>
        <MessageCircle className="w-6 h-6" />
      </a>

      <a
        href="tel:7620260516"
        aria-label={t('common.call')}
        className="group relative flex items-center justify-center w-12 h-12 rounded-full bg-gradient-to-r from-[#EA580C] to-[#DC2626] text-white shadow-lg shadow-orange-600/30 hover:scale-110 transition-transform border-2 border-white"
      >
        <span className="pointer-events-none absolute right-14 px-2.5 py-1 rounded-lg bg-navy text-white text-xs font-bold whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity shadow-md">
          {t('common.callTooltip')}
        </span>
        <Phone className="w-5 h-5" />
      </a>
    </div>
  );
}
