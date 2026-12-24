import { Globe } from 'lucide-react';
import { LANGUAGE_OPTIONS, type LanguageCode } from '../i18n/translations';
import { useLanguage } from '../contexts/LanguageContext';

interface LanguageSwitcherProps {
  compact?: boolean;
  className?: string;
}

export function LanguageSwitcher({ compact = false, className = '' }: LanguageSwitcherProps) {
  const { language, setLanguage, t } = useLanguage();

  return (
    <label
      className={`glass-board-inset rounded-xl flex items-center gap-2 text-zinc-900 border border-zinc-200/80 ${
        compact ? 'px-2.5 py-2' : 'w-full px-3 py-2'
      } ${className}`.trim()}
    >
      <Globe className="w-3.5 h-3.5 text-zinc-500 shrink-0" aria-hidden="true" />
      <span className="sr-only">{t.languageLabel}</span>
      <select
        aria-label={t.languageLabel}
        value={language}
        onChange={(e) => setLanguage(e.target.value as LanguageCode)}
        className="w-full min-w-0 bg-transparent text-xs font-semibold text-zinc-900 focus:outline-none cursor-pointer"
      >
        {LANGUAGE_OPTIONS.map((option) => (
          <option key={option.code} value={option.code}>
            {option.nativeName}
          </option>
        ))}
      </select>
    </label>
  );
}
