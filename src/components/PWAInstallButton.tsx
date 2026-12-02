import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Download, Share, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { ForgeButton, ForgeIconButton } from './ForgeButton';

export function PWAInstallButton() {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  useEffect(() => {
    if (!showIOSGuide) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowIOSGuide(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showIOSGuide]);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <ForgeButton
        size="md"
        fullWidth
        tint="#f4f4f5"
        opacity={0.78}
        onClick={() => void install()}
        className="text-xs font-semibold text-zinc-900 whitespace-nowrap"
      >
        <Download className="w-3.5 h-3.5 shrink-0" />
        <span>Install App</span>
      </ForgeButton>
    );
  }

  if (isIOS) {
    return (
      <>
        <ForgeButton
          size="md"
          fullWidth
          tint="#f4f4f5"
          opacity={0.78}
          onClick={() => setShowIOSGuide(true)}
          className="text-xs font-semibold text-zinc-900 whitespace-nowrap"
        >
          <Smartphone className="w-3.5 h-3.5 shrink-0" />
          <span>Add to Home Screen</span>
        </ForgeButton>

        {showIOSGuide &&
          typeof document !== 'undefined' &&
          createPortal(
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="pwa-ios-guide-title"
              onClick={() => setShowIOSGuide(false)}
              className="fixed inset-0 z-[65] bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
            >
              <div
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-sm rounded-3xl glass-board p-6 space-y-4 text-zinc-950 shadow-2xl"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <h3 id="pwa-ios-guide-title" className="text-base font-bold text-zinc-950">
                      Install Maloxie Forge
                    </h3>
                    <p className="text-xs text-zinc-600">
                      Launch fullscreen with offline caching on iPhone or iPad.
                    </p>
                  </div>
                  <ForgeIconButton
                    iconSize="sm"
                    tint="#ffffff"
                    opacity={0.85}
                    aria-label="Close install instructions"
                    onClick={() => setShowIOSGuide(false)}
                    className="text-zinc-600"
                  >
                    <X className="w-4 h-4" />
                  </ForgeIconButton>
                </div>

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
                      Scroll down and tap <strong>Add to Home Screen</strong>, then confirm{' '}
                      <strong>Add</strong>.
                    </span>
                  </li>
                </ol>

                <ForgeButton
                  size="md"
                  fullWidth
                  tint="#09090b"
                  opacity={0.94}
                  onClick={() => setShowIOSGuide(false)}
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

  return null;
}
