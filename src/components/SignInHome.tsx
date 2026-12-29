import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Dumbbell,
  Flame,
  LogIn,
  Scale,
  Sparkles,
  Utensils,
  WifiOff,
} from 'lucide-react';
import MetallicPaint from '@/components/MetallicPaint';
import AnimatedContent from '@/components/AnimatedContent';
import { ForgeButton } from './ForgeButton';
import { PWAInstallButton } from './PWAInstallButton';
import { ContactButton } from './ContactButton';
import { LanguageSwitcher } from './LanguageSwitcher';
import { useLanguage } from '../contexts/LanguageContext';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import type { ToolId } from '../types/forge';

interface SignInHomeProps {
  authLoading: boolean;
  signingIn: boolean;
  authError: string | null;
  onDismissError: () => void;
  onSignIn: () => void;
  onEnterDemo: () => void;
  licensePlanName?: string | null;
  onManageLicense?: () => void;
}

const SUITE_MODULES: {
  index: string;
  id: Exclude<ToolId, 'home'>;
  icon: typeof Sparkles;
}[] = [
  { index: '01', id: 'ai', icon: Sparkles },
  { index: '02', id: 'planner', icon: BookOpen },
  { index: '03', id: 'meals', icon: Utensils },
  { index: '04', id: 'workout', icon: Dumbbell },
  { index: '05', id: 'body', icon: Scale },
  { index: '06', id: 'habits', icon: Flame },
];

export function SignInHome({
  authLoading,
  signingIn,
  authError,
  onDismissError,
  onSignIn,
  onEnterDemo,
  licensePlanName,
  onManageLicense,
}: SignInHomeProps) {
  const { t } = useLanguage();
  const isOnline = useOnlineStatus();
  const logoWrapRef = useRef<HTMLDivElement>(null);
  const [webglOk, setWebglOk] = useState(
    () =>
      typeof document !== 'undefined' &&
      Boolean(document.createElement('canvas').getContext('webgl2')),
  );

  useEffect(() => {
    const wrap = logoWrapRef.current;
    if (!wrap || !webglOk) return;
    const onLost = (e: Event) => {
      e.preventDefault();
      setWebglOk(false);
    };
    wrap.addEventListener('webglcontextlost', onLost, true);
    return () => wrap.removeEventListener('webglcontextlost', onLost, true);
  }, [webglOk]);

  return (
    <div
      data-theme="light"
      className="relative z-10 min-h-dvh h-dvh overflow-y-auto overflow-x-hidden px-5 py-8 sm:px-10 sm:py-12 flex flex-col justify-center"
    >
      <AnimatedContent
        trigger="mount"
        distance={10}
        duration={0.3}
        stagger={0.04}
        scale={1}
        className="w-full max-w-6xl mx-auto my-auto grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-9 items-center"
      >
        {/* Left Column: MetallicPaint Hero Logo + Sign-In Proposition */}
        <section className="lg:col-span-7 glass-board rounded-3xl p-6 sm:p-9 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center gap-6">
            <div
              ref={logoWrapRef}
              className="relative w-full max-w-[230px] sm:w-[210px] aspect-[4/3] bg-transparent shrink-0 flex items-center justify-center"
            >
              {webglOk ? (
                <MetallicPaint
                  imageSrc="/assets/aistudio/maloxie-logo_5b8c7c60.png"
                  backgroundColor="transparent"
                  lightMode
                  color="#e4e4e7"
                  scale={0.86}
                  density={2.0}
                  softness={0.14}
                  dispersion={0.22}
                  distortion={0.04}
                  edgeBend={0.6}
                  speed={0.65}
                  mouseTilt={0.45}
                  dpr={1}
                  className="w-full h-full"
                />
              ) : (
                <img
                  src="/assets/aistudio/maloxie-logo_5b8c7c60.png"
                  alt="Maloxie Forge"
                  className="w-24 h-24 object-contain"
                />
              )}
            </div>

            <div className="space-y-2 min-w-0">
              <div className="text-xs font-medium text-zinc-500">Maloxie Forge</div>
              <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-zinc-950 leading-[1.08] [text-wrap:balance]">
                {t.signIn.heroTitle}
              </h1>
            </div>
          </div>

          <p className="text-sm sm:text-base text-zinc-600 leading-relaxed max-w-2xl">
            {t.signIn.heroDescription}
          </p>

          {!isOnline && !authError && (
            <div className="rounded-2xl bg-amber-50/90 border border-amber-200 px-4 py-3 text-xs text-amber-950 flex items-start gap-2.5">
              <WifiOff className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
              <span className="leading-relaxed">{t.auth.offlineSignInHint}</span>
            </div>
          )}

          {authError && (
            <div className="rounded-2xl bg-rose-50/90 border border-rose-200 px-4 py-3 text-xs text-rose-900 flex items-center justify-between gap-3">
              <span>{authError}</span>
              <button
                type="button"
                onClick={onDismissError}
                className="font-semibold text-rose-950 hover:underline whitespace-nowrap shrink-0"
              >
                {t.auth.dismiss}
              </button>
            </div>
          )}

          <div className="pt-1 space-y-3">
            <div className="flex flex-wrap items-center gap-3.5">
              <ForgeButton
                size="lg"
                disabled={authLoading || signingIn}
                tint="#09090b"
                opacity={0.95}
                onClick={onSignIn}
                className="text-white font-semibold text-sm whitespace-nowrap shrink-0"
              >
                <LogIn className="w-4 h-4 shrink-0" />
                <span>{signingIn ? t.auth.signingIn : t.auth.signInGoogle}</span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </ForgeButton>

              <button
                type="button"
                onClick={onEnterDemo}
                className="text-xs font-medium text-zinc-500 hover:text-zinc-950 underline-offset-4 hover:underline transition px-1.5 py-1 whitespace-nowrap"
              >
                {t.auth.useDemo}
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <PWAInstallButton fullWidth={false} />
              <ContactButton fullWidth={false} />
              <LanguageSwitcher compact className="min-w-[132px]" />
            </div>
          </div>

          <div className="pt-1 flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-500">
            <span>{t.signIn.footerNote}</span>
            {onManageLicense && (
              <button
                type="button"
                onClick={onManageLicense}
                className="font-medium text-zinc-600 hover:text-zinc-950 underline-offset-4 hover:underline transition whitespace-nowrap"
              >
                {licensePlanName
                  ? `${licensePlanName} · Manage / Switch License`
                  : 'Manage / Switch License'}
              </button>
            )}
          </div>
        </section>

        {/* Right Column: Suite Overview List */}
        <aside className="lg:col-span-5 glass-board rounded-3xl p-6 sm:p-7 space-y-4">
          <div className="space-y-1">
            <h2 className="text-lg font-semibold text-zinc-950">{t.signIn.includedTitle}</h2>
            <p className="text-xs text-zinc-500">{t.signIn.includedSubtitle}</p>
          </div>

          <div className="divide-y divide-zinc-950/10">
            {SUITE_MODULES.map((mod) => {
              const Icon = mod.icon;
              return (
                <div key={mod.index} className="py-3 first:pt-1 last:pb-1 flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-zinc-950 text-white flex items-center justify-center shrink-0 mt-0.5">
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline gap-2">
                      <span className="font-mono-num text-[11px] font-medium text-zinc-400">
                        {mod.index}.
                      </span>
                      <span className="text-sm font-semibold text-zinc-950">{t.nav[mod.id]}</span>
                    </div>
                    <p className="text-xs text-zinc-600 leading-relaxed mt-0.5">
                      {t.signIn.modules[mod.id]}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </aside>
      </AnimatedContent>
    </div>
  );
}
