import { useEffect, useRef, useState } from 'react';
import {
  Briefcase,
  ChevronDown,
  CreditCard,
  LogOut,
  ShieldCheck,
  User,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../i18n/LanguageContext';
import { LanguageToggle } from '../ui/LanguageToggle';

export function BrandLogo({ className = 'w-11 h-11' }) {
  const { t } = useLanguage();

  return (
    <img
      src="/logo.svg"
      alt={t('brand.logoAlt')}
      className={`${className} rounded-xl bg-white object-contain p-1 border-2 border-bright-yellow shadow-sm`}
    />
  );
}

export function Navbar() {
  const { t } = useLanguage();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const onClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  return (
    <header
      className={`sticky top-0 z-40 bg-navy/95 backdrop-blur-md text-white transition-shadow duration-200 border-b border-white/10 ${
        scrolled ? 'shadow-lg shadow-navy/25' : ''
      }`}
    >
      <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between gap-3">
        <Link to="/" className="flex items-center gap-2.5 min-w-0">
          <BrandLogo className="w-10 h-10 shrink-0" />
          <div className="truncate">
            <div className="font-heading font-extrabold text-base sm:text-lg leading-tight truncate text-white">
              {t('brand.name')}
            </div>
            <div className="text-[11px] text-bright-yellow font-semibold tracking-wide truncate">
              {t('brand.ribbon')}
            </div>
          </div>
        </Link>

        <nav className="flex items-center gap-2.5 sm:gap-3 shrink-0">
          <LanguageToggle />

          {!user ? (
            <>
              <Link
                to="/login"
                className="hidden sm:inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-white text-sm font-semibold transition-colors"
              >
                {t('nav.login')}
              </Link>
              <Link
                to="/admin/login"
                className="hidden md:inline-flex items-center gap-1 text-xs text-slate-300 hover:text-bright-yellow px-2 py-1 transition-colors"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                {t('nav.admin')}
              </Link>
            </>
          ) : (
            <div className="relative" ref={dropdownRef}>
              <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 text-sm font-semibold transition-colors cursor-pointer"
              >
                <span className="w-6 h-6 rounded-full bg-bright-yellow text-navy flex items-center justify-center text-xs font-extrabold">
                  {user.role === 'admin' ? 'A' : 'W'}
                </span>
                <span className="hidden sm:inline max-w-[130px] truncate">
                  {user.mobile || user.email}
                </span>
                <ChevronDown
                  className={`w-4 h-4 text-bright-yellow transition-transform ${
                    menuOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {menuOpen && (
                <div className="absolute right-0 mt-2 w-56 rounded-2xl bg-white text-navy shadow-xl border border-slate-200 py-2 z-50">
                  <div className="px-4 py-2.5 border-b border-slate-100">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                        {user.role === 'admin' ? t('nav.admin') : 'Worker Account'}
                      </span>
                      {user.role === 'admin' && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-blue-100 text-royal">
                          ADMIN
                        </span>
                      )}
                    </div>
                    <div className="text-sm font-bold text-navy truncate mt-0.5">
                      {user.mobile || user.email}
                    </div>
                  </div>

                  {user.role === 'worker' ? (
                    <>
                      <Link
                        to="/subscription"
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2.5 text-sm font-semibold hover:bg-slate-50 transition-colors"
                      >
                        <CreditCard className="w-4 h-4 text-bright-yellow" />
                        <span>{t('nav.myPlan')}</span>
                      </Link>
                      <Link
                        to="/jobs"
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2.5 text-sm font-semibold hover:bg-slate-50 transition-colors"
                      >
                        <Briefcase className="w-4 h-4 text-royal" />
                        <span>{t('nav.savedJobs')}</span>
                      </Link>
                      <Link
                        to="/profile"
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2.5 text-sm font-semibold hover:bg-slate-50 transition-colors"
                      >
                        <User className="w-4 h-4 text-emerald" />
                        <span>{t('nav.myProfile')}</span>
                      </Link>
                    </>
                  ) : (
                    <Link
                      to="/admin"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2.5 text-sm font-semibold hover:bg-slate-50 transition-colors"
                    >
                      <ShieldCheck className="w-4 h-4 text-royal" />
                      <span>{t('nav.adminPanel')}</span>
                    </Link>
                  )}

                  <div className="border-t border-slate-100 mt-1 pt-1">
                    <button
                      type="button"
                      onClick={async () => {
                        setMenuOpen(false);
                        navigate('/', { replace: true });
                        await logout();
                      }}
                      className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm font-bold text-orange-600 hover:bg-orange-50 transition-colors cursor-pointer"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>{t('nav.logout')}</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </nav>
      </div>
    </header>
  );
}
