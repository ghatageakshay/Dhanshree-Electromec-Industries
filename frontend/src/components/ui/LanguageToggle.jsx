import { useLanguage } from '../../i18n/LanguageContext';

export function LanguageToggle({ className = '' }) {
  const { lang, setLang } = useLanguage();

  return (
    <div
      role="group"
      aria-label="Language switcher"
      className={`inline-flex items-center p-0.5 rounded-full bg-white/10 border border-white/20 backdrop-blur-xs ${className}`}
    >
      <button
        type="button"
        onClick={() => {
          setLang('en');
          localStorage.setItem('de_lang', 'en');
        }}
        className={`px-2.5 py-1 rounded-full text-xs font-bold transition-all cursor-pointer ${
          lang === 'en'
            ? 'bg-bright-yellow text-navy shadow-xs'
            : 'text-white/80 hover:text-white'
        }`}
      >
        EN
      </button>
      <button
        type="button"
        onClick={() => {
          setLang('mr');
          localStorage.setItem('de_lang', 'mr');
        }}
        className={`px-2.5 py-1 rounded-full text-xs font-bold transition-all cursor-pointer ${
          lang === 'mr'
            ? 'bg-bright-yellow text-navy shadow-xs'
            : 'text-white/80 hover:text-white'
        }`}
      >
        मराठी
      </button>
    </div>
  );
}
