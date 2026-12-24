import { createPortal } from 'react-dom';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { useLanguage } from '../contexts/LanguageContext';

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();
  const { t } = useLanguage();

  if (isOnline || typeof document === 'undefined') {
    return null;
  }

  return createPortal(
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-4 left-4 z-[65] flex items-center gap-2 rounded-xl bg-zinc-950/90 text-white px-3.5 py-2 text-xs font-medium shadow-lg backdrop-blur-md border border-white/15 no-print"
    >
      <WifiOff className="w-3.5 h-3.5 text-amber-300 shrink-0" />
      <span>{t.alerts.offlineBanner}</span>
    </div>,
    document.body,
  );
}
