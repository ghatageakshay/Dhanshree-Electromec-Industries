import { useEffect, useRef, useState } from 'react';
import {
  Briefcase,
  Building2,
  ChevronDown,
  CircleHelp,
  CreditCard,
  Layers,
  LogOut,
  Phone,
  ShieldCheck,
  User,
} from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../i18n/LanguageContext';
import { LanguageToggle } from '../ui/LanguageToggle';

const landingSections = [
  ['about', 'intro.tag', Building2],
  ['services', 'nav.services', Layers],
  ['packages', 'nav.packages', CreditCard],
  ['faq', 'nav.faq', CircleHelp],
  ['contact', 'nav.contact', Phone],
];

function AccountLinks({ onClose }) {
  const { user, logout } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();

  return (
    <>
      <div className="px-4 py-2.5 border-b border-slate-100">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            {user.role === 'admin' ? t('nav.admin') : t('nav.workerAccount')}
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
            onClick={onClose}
            className="flex items-center gap-2.5 px-4 py-2.5 text-sm font-semibold hover:bg-slate-50 transition-colors"
          >
            <CreditCard className="w-4 h-4 text-bright-yellow" />
            <span>{t('nav.myPlan')}</span>
          </Link>
          <Link
            to="/jobs"
            onClick={onClose}
            className="flex items-center gap-2.5 px-4 py-2.5 text-sm font-semibold hover:bg-slate-50 transition-colors"
          >
            <Briefcase className="w-4 h-4 text-royal" />
            <span>{t('nav.savedJobs')}</span>
          </Link>
          <Link
            to="/profile"
            onClick={onClose}
            className="flex items-center gap-2.5 px-4 py-2.5 text-sm font-semibold hover:bg-slate-50 transition-colors"
          >
            <User className="w-4 h-4 text-emerald" />
            <span>{t('nav.myProfile')}</span>
          </Link>
        </>
      ) : (
        <Link
          to="/admin"
          onClick={onClose}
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
            onClose();
            navigate('/', { replace: true });
            await logout();
          }}
          className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm font-bold text-orange-600 hover:bg-orange-50 transition-colors cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          <span>{t('nav.logout')}</span>
        </button>
      </div>
    </>
  );
}

function SectionMenu() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);
  const menu = useRef(null);
  const toggle = useRef(null);

  useEffect(() => {
    if (!open) return;
    const closeOutside = (event) => {
      if (!menu.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener('pointerdown', closeOutside);
    return () => document.removeEventListener('pointerdown', closeOutside);
  }, [open]);

  return (
    <div
      ref={menu}
      className="md:relative"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && open) {
          setOpen(false);
          toggle.current?.focus();
        }
      }}
    >
      <button
        ref={toggle}
        type="button"
        aria-label={t('nav.menu')}
        aria-expanded={open}
        aria-controls="landing-sections"
        onClick={() => setOpen((value) => !value)}
        className="navbar-menu-toggle"
      >
        <svg width="22" height="22" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          <path d="M3 5h18" />
          <path d="M3 12h18" />
          <path d="M3 19h18" />
        </svg>
      </button>
      <div
        id="landing-sections"
        hidden={!open}
        className="absolute inset-x-3 top-full mt-2 max-h-[60dvh] overflow-y-auto rounded-xl border border-slate-200 bg-white p-2 shadow-xl md:left-auto md:right-0 md:w-64"
      >
        {landingSections.map(([id, label, Icon]) => (
          <a
            key={id}
            href={`#${id}`}
            onClick={() => setOpen(false)}
            className="flex min-h-12 items-center gap-3 rounded-lg px-3 text-sm font-medium text-navy hover:bg-blue-50 focus-visible:bg-blue-50"
          >
            <Icon size={18} className="text-blue-700" aria-hidden="true" />
            {t(label)}
          </a>
        ))}
        {user && (
          <div className="mt-1 border-t border-slate-200 md:hidden">
            <AccountLinks onClose={() => setOpen(false)} />
          </div>
        )}
      </div>
    </div>
  );
}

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
  const { t, lang } = useLanguage();
  const isLanding = useLocation().pathname === '/';
  const { user } = useAuth();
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
      lang={lang}
      className={`sticky top-0 z-40 backdrop-blur-md transition-shadow duration-200 ${
        isLanding ? 'landing-header' : 'bg-navy/95 text-white border-b border-white/10'
      } ${
        scrolled ? 'shadow-lg shadow-navy/25' : ''
      }`}
    >
      <div className="navbar-inner max-w-6xl mx-auto px-4 h-16 flex items-center justify-between gap-3">
        <Link to="/" className="navbar-brand flex items-center gap-2.5 min-w-0">
          <BrandLogo className="w-10 h-10 shrink-0" />
          <div className="truncate">
            <div className="navbar-name font-heading font-extrabold text-base sm:text-lg leading-tight truncate text-white">
              {t(isLanding && lang === 'mr' ? 'hero.companyName' : 'brand.name')}
            </div>
            <div lang={isLanding ? 'en' : lang} className="navbar-subtitle text-[11px] text-bright-yellow font-semibold tracking-wide truncate">
              {isLanding && lang === 'mr' && <span>{t('hero.headerCompany')} </span>}
              {t(isLanding ? 'hero.headerSubtitle' : 'brand.ribbon')}
            </div>
          </div>
        </Link>

        <nav className="flex items-center gap-2.5 sm:gap-3 shrink-0">
          {!isLanding && <LanguageToggle />}

          {!user ? (
            <>
              <Link
                to="/login"
                className="hidden md:inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-white text-sm font-semibold transition-colors"
              >
                {isLanding && <User aria-hidden="true" />}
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
            <div className={isLanding ? 'relative hidden md:block' : 'relative'} ref={dropdownRef}>
              <button
                type="button"
                aria-expanded={menuOpen}
                aria-label={user.mobile || user.email || t('nav.myProfile')}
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
                  <AccountLinks onClose={() => setMenuOpen(false)} />
                </div>
              )}
            </div>
          )}
          {isLanding && (
            <>
              <LanguageToggle className="navbar-languages" />
              <SectionMenu />
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
