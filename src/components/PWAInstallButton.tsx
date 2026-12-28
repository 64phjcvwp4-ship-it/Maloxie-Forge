import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Download, Share, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { useLanguage } from '../contexts/LanguageContext';
import { ForgeButton, ForgeIconButton } from './ForgeButton';

interface PWAInstallButtonProps {
  fullWidth?: boolean;
  compact?: boolean;
}

export function PWAInstallButton({ fullWidth = true, compact = false }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, isAndroid, install } = usePWAInstall();
  const { t } = useLanguage();
  const [showGuide, setShowGuide] = useState(false);
  const [platform, setPlatform] = useState<'android' | 'ios'>(() => (isIOS ? 'ios' : 'android'));

  useEffect(() => {
    if (isIOS) setPlatform('ios');
    else if (isAndroid) setPlatform('android');
  }, [isIOS, isAndroid]);

  useEffect(() => {
    if (!showGuide) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowGuide(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showGuide]);

  if (isInstalled) {
    return null;
  }

  const handleOpen = () => {
    if (isIOS) setPlatform('ios');
    else setPlatform('android');
    setShowGuide(true);
  };

  return (
    <>
      <ForgeButton
        size={compact ? 'sm' : 'md'}
        fullWidth={compact ? false : fullWidth}
        tint="#f4f4f5"
        opacity={0.78}
        onClick={handleOpen}
        className="text-xs font-semibold text-zinc-900 whitespace-nowrap"
      >
        {isInstallable ? (
          <Download className="w-3.5 h-3.5 shrink-0" />
        ) : (
          <Smartphone className="w-3.5 h-3.5 shrink-0" />
        )}
        <span>{isInstallable ? t.pwa.installApp : t.pwa.addToHomeScreen}</span>
      </ForgeButton>

      {showGuide &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="pwa-install-guide-title"
            onClick={() => setShowGuide(false)}
            className="fixed inset-0 z-[65] bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm rounded-3xl glass-board p-6 space-y-4 text-zinc-950 shadow-2xl"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <h3 id="pwa-install-guide-title" className="text-base font-bold text-zinc-950">
                    {t.pwa.installTitle}
                  </h3>
                  <p className="text-xs text-zinc-600">{t.pwa.installSubtitle}</p>
                </div>
                <ForgeIconButton
                  iconSize="sm"
                  tint="#ffffff"
                  opacity={0.85}
                  aria-label={t.aria.closeDialog}
                  onClick={() => setShowGuide(false)}
                  className="text-zinc-600"
                >
                  <X className="w-4 h-4" />
                </ForgeIconButton>
              </div>

              <div
                role="tablist"
                aria-label="Platform"
                className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-zinc-950/6 border border-zinc-200/80"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={platform === 'android'}
                  onClick={() => setPlatform('android')}
                  className={`px-3 py-2 text-xs font-semibold rounded-lg transition whitespace-nowrap ${
                    platform === 'android'
                      ? 'bg-zinc-950 text-white shadow-sm'
                      : 'text-zinc-600 hover:text-zinc-950'
                  }`}
                >
                  {t.pwa.androidTab}
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={platform === 'ios'}
                  onClick={() => setPlatform('ios')}
                  className={`px-3 py-2 text-xs font-semibold rounded-lg transition whitespace-nowrap ${
                    platform === 'ios'
                      ? 'bg-zinc-950 text-white shadow-sm'
                      : 'text-zinc-600 hover:text-zinc-950'
                  }`}
                >
                  {t.pwa.iosTab}
                </button>
              </div>

              {platform === 'android' ? (
                <div className="space-y-3">
                  {isInstallable && (
                    <div className="space-y-2">
                      <ForgeButton
                        size="md"
                        fullWidth
                        tint="#09090b"
                        opacity={0.94}
                        onClick={() => {
                          void install().then((accepted) => {
                            if (accepted) setShowGuide(false);
                          });
                        }}
                        className="text-white text-xs font-semibold whitespace-nowrap"
                      >
                        <Download className="w-3.5 h-3.5 shrink-0" />
                        <span>{t.pwa.installNowAndroid}</span>
                      </ForgeButton>
                      <p className="text-[11px] text-zinc-500 text-center">
                        {t.pwa.androidHintPrompt}
                      </p>
                    </div>
                  )}

                  <ol className="space-y-2.5 text-xs text-zinc-700 leading-relaxed">
                    <li className="flex items-start gap-2.5">
                      <span className="w-5 h-5 rounded-md bg-zinc-950 text-white font-semibold flex items-center justify-center shrink-0">
                        1
                      </span>
                      <span>{t.pwa.androidStep1}</span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <span className="w-5 h-5 rounded-md bg-zinc-950 text-white font-semibold flex items-center justify-center shrink-0">
                        2
                      </span>
                      <span>{t.pwa.androidStep2}</span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <span className="w-5 h-5 rounded-md bg-zinc-950 text-white font-semibold flex items-center justify-center shrink-0">
                        3
                      </span>
                      <span>{t.pwa.androidStep3}</span>
                    </li>
                  </ol>
                </div>
              ) : (
                <ol className="space-y-2.5 text-xs text-zinc-700 leading-relaxed">
                  <li className="flex items-start gap-2.5">
                    <span className="w-5 h-5 rounded-md bg-zinc-950 text-white font-semibold flex items-center justify-center shrink-0">
                      1
                    </span>
                    <span className="inline-flex flex-wrap items-center gap-1">
                      <Share className="inline w-3.5 h-3.5 text-zinc-950 shrink-0" />
                      <span>{t.pwa.iosStep1}</span>
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="w-5 h-5 rounded-md bg-zinc-950 text-white font-semibold flex items-center justify-center shrink-0">
                      2
                    </span>
                    <span>{t.pwa.iosStep2}</span>
                  </li>
                </ol>
              )}

              <ForgeButton
                size="md"
                fullWidth
                tint="#09090b"
                opacity={0.94}
                onClick={() => setShowGuide(false)}
                className="text-white text-xs font-semibold"
              >
                {t.pwa.gotIt}
              </ForgeButton>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
