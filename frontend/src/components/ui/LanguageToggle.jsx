import { useLanguage } from '../../i18n/LanguageContext';

export function LanguageToggle({ className = '', variant = 'dark' }) {
  const { lang, setLang } = useLanguage();
  const isLight = variant === 'light';

  return (
    <div
      role="group"
      aria-label="Language switcher"
      className={`inline-flex items-center p-0.5 rounded-full border shrink-0 ${
        isLight
          ? 'bg-slate-100 border-slate-300 shadow-xs'
          : 'bg-white/10 border-white/20 backdrop-blur-xs'
      } ${className}`}
    >
      <button
        type="button"
        aria-pressed={lang === 'en'}
        lang="en"
        onClick={() => {
          setLang('en');
          localStorage.setItem('de_lang', 'en');
        }}
        className={`px-2.5 py-1 rounded-full text-xs font-bold transition-all cursor-pointer ${
          lang === 'en'
            ? isLight
              ? 'bg-[#ffcb45] text-[#061a36] shadow-xs'
              : 'bg-bright-yellow text-navy shadow-xs'
            : isLight
            ? 'text-[#0c2647] hover:text-[#124fbe]'
            : 'text-white/80 hover:text-white'
        }`}
      >
        EN
      </button>
      <button
        type="button"
        aria-pressed={lang === 'mr'}
        lang="mr"
        onClick={() => {
          setLang('mr');
          localStorage.setItem('de_lang', 'mr');
        }}
        className={`px-2.5 py-1 rounded-full text-xs font-bold transition-all cursor-pointer ${
          lang === 'mr'
            ? isLight
              ? 'bg-[#ffcb45] text-[#061a36] shadow-xs'
              : 'bg-bright-yellow text-navy shadow-xs'
            : isLight
            ? 'text-[#0c2647] hover:text-[#124fbe]'
            : 'text-white/80 hover:text-white'
        }`}
      >
        मराठी
      </button>
    </div>
  );
}
