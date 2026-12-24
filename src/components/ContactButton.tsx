import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, Copy, Mail, X } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { ForgeButton, ForgeIconButton } from './ForgeButton';

export const SUPPORT_EMAIL = 'maloxieforge@gmail.com';

interface ContactButtonProps {
  fullWidth?: boolean;
}

export function ContactButton({ fullWidth = true }: ContactButtonProps) {
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(SUPPORT_EMAIL);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback for restricted clipboard contexts
      const input = document.createElement('input');
      input.value = SUPPORT_EMAIL;
      document.body.appendChild(input);
      input.select();
      document.execCommand?.('copy');
      document.body.removeChild(input);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <>
      <ForgeButton
        size="md"
        fullWidth={fullWidth}
        tint="#f4f4f5"
        opacity={0.78}
        onClick={() => setOpen(true)}
        className="text-xs font-semibold text-zinc-900 whitespace-nowrap"
      >
        <Mail className="w-3.5 h-3.5 shrink-0" />
        <span>{t.contact.buttonLabel}</span>
      </ForgeButton>

      {open &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="contact-support-title"
            onClick={() => setOpen(false)}
            className="fixed inset-0 z-[65] bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm rounded-3xl glass-board p-6 space-y-4 text-zinc-950 shadow-2xl"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <h3 id="contact-support-title" className="text-base font-bold text-zinc-950">
                    {t.contact.title}
                  </h3>
                  <p className="text-xs text-zinc-600 leading-relaxed">{t.contact.subtitle}</p>
                </div>
                <ForgeIconButton
                  iconSize="sm"
                  tint="#ffffff"
                  opacity={0.85}
                  aria-label={t.aria.closeDialog}
                  onClick={() => setOpen(false)}
                  className="text-zinc-600"
                >
                  <X className="w-4 h-4" />
                </ForgeIconButton>
              </div>

              <div className="glass-board-inset rounded-2xl p-3.5 space-y-1">
                <div className="text-[11px] font-medium text-zinc-500">{t.contact.emailLabel}</div>
                <div className="text-sm font-mono-num font-semibold text-zinc-950 break-all">
                  {SUPPORT_EMAIL}
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-2.5">
                <a
                  href={`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent('Maloxie Forge Support')}`}
                  className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-zinc-950 text-white px-4 py-2.5 text-xs font-semibold hover:bg-zinc-800 transition whitespace-nowrap"
                >
                  <Mail className="w-3.5 h-3.5 shrink-0" />
                  <span>{t.contact.openEmailApp}</span>
                </a>
                <button
                  type="button"
                  onClick={() => void handleCopy()}
                  className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-white/90 border border-zinc-200 text-zinc-900 px-4 py-2.5 text-xs font-semibold hover:bg-white transition whitespace-nowrap"
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span>{t.contact.copied}</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 shrink-0" />
                      <span>{t.contact.copyEmail}</span>
                    </>
                  )}
                </button>
              </div>

              <button
                type="button"
                onClick={() => setOpen(false)}
                className="w-full py-2 text-xs font-medium text-zinc-500 hover:text-zinc-950 transition"
              >
                {t.contact.close}
              </button>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
