import { Briefcase, CreditCard, Home, LogIn, ShieldCheck, User } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../i18n/LanguageContext';

export function MobileBottomNav() {
  const { t } = useLanguage();
  const { user } = useAuth();
  const { pathname } = useLocation();

  const items = user?.role === 'worker'
    ? [
        { to: '/', label: t('nav.home'), icon: Home },
        { to: '/jobs', label: t('nav.jobs'), icon: Briefcase },
        { to: '/subscription', label: t('nav.packages'), icon: CreditCard },
        { to: '/profile', label: 'Profile', icon: User },
      ]
    : [
        { to: '/', label: t('nav.home'), icon: Home },
        { to: '/login', label: t('nav.login'), icon: LogIn },
        { to: '/register', label: t('nav.register'), icon: Briefcase },
        { to: '/admin/login', label: t('nav.admin'), icon: ShieldCheck },
      ];

  return (
    <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-navy text-white border-t-2 border-bright-yellow flex justify-around items-center h-14 px-2">
      {items.map((item) => {
        const Icon = item.icon;
        const active = pathname === item.to;
        return (
          <Link
            key={item.to}
            to={item.to}
            className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold px-2 py-1 rounded-lg ${
              active ? 'text-bright-yellow' : 'text-white/80'
            }`}
          >
            <Icon className="w-4 h-4" />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
