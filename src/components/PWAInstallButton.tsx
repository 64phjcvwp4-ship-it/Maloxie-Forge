import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Download, ExternalLink, MoreVertical, Share, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { ForgeButton, ForgeIconButton } from './ForgeButton';

interface PWAInstallButtonProps {
  compact?: boolean;
}

export function PWAInstallButton({ compact = false }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, isAndroid, isInIframe, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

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

  const handleClick = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (accepted) return;
    }
    setShowGuide(true);
  };

  const buttonLabel = isInstallable ? 'Install App' : 'Add to Home Screen';

  return (
    <>
      <ForgeButton
        size={compact ? 'sm' : 'md'}
        fullWidth={!compact}
        tint="#f4f4f5"
        opacity={0.82}
        onClick={() => void handleClick()}
        className="text-xs font-semibold text-zinc-900 whitespace-nowrap shrink-0"
      >
        {isInstallable ? (
          <Download className="w-3.5 h-3.5 shrink-0" />
        ) : (
          <Smartphone className="w-3.5 h-3.5 shrink-0" />
        )}
        <span>{buttonLabel}</span>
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
                    Add Maloxie Forge to Home Screen
                  </h3>
                  <p className="text-xs text-zinc-600">
                    Launch fullscreen with offline caching across desktop, iOS, and Android.
                  </p>
                </div>
                <ForgeIconButton
                  iconSize="sm"
                  tint="#ffffff"
                  opacity={0.85}
                  aria-label="Close install instructions"
                  onClick={() => setShowGuide(false)}
                  className="text-zinc-600"
                >
                  <X className="w-4 h-4" />
                </ForgeIconButton>
              </div>

              {isInIframe && (
                <div className="rounded-2xl bg-zinc-950/5 border border-zinc-950/10 p-3 space-y-2 text-xs text-zinc-700">
                  <p className="leading-relaxed">
                    You are currently viewing Maloxie Forge inside an embedded preview frame. Open it directly in your browser tab to enable native installation.
                  </p>
                  <a
                    href={typeof window !== 'undefined' ? window.location.href : '/'}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 font-semibold text-zinc-950 hover:underline"
                  >
                    <span>Open in browser tab</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              )}

              {isIOS ? (
                <ol className="space-y-2.5 text-xs text-zinc-700 leading-relaxed">
                  <li className="flex items-start gap-2.5">
                    <span className="w-5 h-5 rounded-md bg-zinc-950 text-white font-semibold flex items-center justify-center shrink-0">
                      1
                    </span>
                    <span>
                      Tap the <Share className="inline w-3.5 h-3.5 mx-0.5 -mt-0.5 text-zinc-950" />{' '}
                      <strong>Share</strong> button in Safari&apos;s toolbar.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="w-5 h-5 rounded-md bg-zinc-950 text-white font-semibold flex items-center justify-center shrink-0">
                      2
                    </span>
                    <span>
                      Scroll down and tap <strong>Add to Home Screen</strong>, then tap{' '}
                      <strong>Add</strong>.
                    </span>
                  </li>
                </ol>
              ) : isAndroid ? (
                <ol className="space-y-2.5 text-xs text-zinc-700 leading-relaxed">
                  <li className="flex items-start gap-2.5">
                    <span className="w-5 h-5 rounded-md bg-zinc-950 text-white font-semibold flex items-center justify-center shrink-0">
                      1
                    </span>
                    <span>
                      Tap the <MoreVertical className="inline w-3.5 h-3.5 mx-0.5 -mt-0.5 text-zinc-950" />{' '}
                      <strong>browser menu</strong> in the top-right corner of Chrome or Edge.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="w-5 h-5 rounded-md bg-zinc-950 text-white font-semibold flex items-center justify-center shrink-0">
                      2
                    </span>
                    <span>
                      Tap <strong>Add to home screen</strong> (or <strong>Install app</strong>) and confirm.
                    </span>
                  </li>
                </ol>
              ) : (
                <ol className="space-y-2.5 text-xs text-zinc-700 leading-relaxed">
                  <li className="flex items-start gap-2.5">
                    <span className="w-5 h-5 rounded-md bg-zinc-950 text-white font-semibold flex items-center justify-center shrink-0">
                      1
                    </span>
                    <span>
                      Click the <strong>Install</strong> icon in your browser&apos;s address bar or open the browser menu.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="w-5 h-5 rounded-md bg-zinc-950 text-white font-semibold flex items-center justify-center shrink-0">
                      2
                    </span>
                    <span>
                      Select <strong>Install Maloxie Forge</strong> (or <strong>Add to Home Screen</strong> on mobile).
                    </span>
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
                Got it
              </ForgeButton>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
