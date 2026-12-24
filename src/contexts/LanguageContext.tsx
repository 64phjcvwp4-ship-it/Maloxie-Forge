import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  getLanguageOption,
  LANGUAGE_OPTIONS,
  TRANSLATIONS,
  type LanguageCode,
  type TranslationBundle,
} from '../i18n/translations';

const STORAGE_KEY = 'maloxie:language';

interface LanguageContextValue {
  language: LanguageCode;
  locale: string;
  setLanguage: (lang: LanguageCode) => void;
  t: TranslationBundle;
}

const LanguageContext = createContext<LanguageContextValue>({
  language: 'en',
  locale: 'en-US',
  setLanguage: () => {},
  t: TRANSLATIONS.en,
});

function isValidLanguage(value: unknown): value is LanguageCode {
  return typeof value === 'string' && LANGUAGE_OPTIONS.some((opt) => opt.code === value);
}

function getInitialLanguage(): LanguageCode {
  if (typeof window === 'undefined') return 'en';
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (isValidLanguage(saved)) return saved;
  } catch {
    // Ignore storage errors
  }
  return 'en';
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<LanguageCode>(getInitialLanguage);

  useEffect(() => {
    document.documentElement.lang = language;
    try {
      window.localStorage.setItem(STORAGE_KEY, language);
    } catch {
      // Ignore storage errors
    }
  }, [language]);

  const setLanguage = (next: LanguageCode) => {
    if (isValidLanguage(next)) {
      setLanguageState(next);
    }
  };

  const value = useMemo<LanguageContextValue>(() => {
    const option = getLanguageOption(language);
    return {
      language,
      locale: option.locale,
      setLanguage,
      t: TRANSLATIONS[language],
    };
  }, [language]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage(): LanguageContextValue {
  return useContext(LanguageContext);
}
