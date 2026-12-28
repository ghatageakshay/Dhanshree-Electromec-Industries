import { createContext, useContext, useState } from 'react';
import en from './en.json';
import mr from './mr.json';

const translations = { mr, en };

const LanguageContext = createContext(null);

export function LanguageProvider({ children }) {
  const [lang, setLang] = useState(() => localStorage.getItem('de_lang') || 'mr');

  const toggleLanguage = () => {
    const next = lang === 'mr' ? 'en' : 'mr';
    setLang(next);
    localStorage.setItem('de_lang', next);
  };

  const t = (path) => {
    const parts = path.split('.');
    let current = translations[lang] || translations.mr;
    for (const part of parts) {
      current = current?.[part];
    }
    return current ?? path;
  };

  return (
    <LanguageContext.Provider value={{ lang, setLang, toggleLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used inside LanguageProvider');
  return ctx;
}
