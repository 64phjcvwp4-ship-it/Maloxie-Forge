import {
  ArrowRight,
  BookOpen,
  Dumbbell,
  Flame,
  LogIn,
  Scale,
  Sparkles,
  Utensils,
} from 'lucide-react';
import MetallicPaint from '@/components/MetallicPaint';
import AnimatedContent from '@/components/AnimatedContent';
import { ForgeButton } from './ForgeButton';
import { PWAInstallButton } from './PWAInstallButton';

interface SignInHomeProps {
  authLoading: boolean;
  signingIn: boolean;
  authError: string | null;
  onDismissError: () => void;
  onSignIn: () => void;
}

const SUITE_MODULES = [
  {
    index: '01',
    title: 'Maloxie AI',
    detail: 'Built-in intelligence reading your live logs across all five tools.',
    icon: Sparkles,
  },
  {
    index: '02',
    title: 'Study Planner',
    detail: 'Time-blocked schedules, Pomodoro focus timer, and weighted grades.',
    icon: BookOpen,
  },
  {
    index: '03',
    title: 'Meal Planner',
    detail: 'Multi-week meal calendar, macro targets, recipes, and grocery scaling.',
    icon: Utensils,
  },
  {
    index: '04',
    title: 'Workout Log',
    detail: 'Set-by-set overload tracking, rest timer alerts, and auto PRs.',
    icon: Dumbbell,
  },
  {
    index: '05',
    title: 'Body Progress',
    detail: 'Weight trajectories, 8-site tape logs, clothing fit, and milestones.',
    icon: Scale,
  },
  {
    index: '06',
    title: 'Habit Tracker',
    detail: '7-day consistency grid, streak freezes, and timed habit reminders.',
    icon: Flame,
  },
] as const;

export function SignInHome({
  authLoading,
  signingIn,
  authError,
  onDismissError,
  onSignIn,
}: SignInHomeProps) {
  return (
    <div
      data-theme="light"
      className="relative z-10 h-dvh overflow-y-auto overflow-x-hidden overscroll-y-contain"
    >
      <div className="min-h-full w-full px-5 py-7 sm:px-10 sm:py-12 flex flex-col">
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
              <div className="relative mx-auto sm:mx-0 w-full max-w-[200px] sm:max-w-[230px] sm:w-[210px] aspect-[4/3] bg-transparent shrink-0 flex items-center justify-center">
                {typeof document !== 'undefined' &&
                Boolean(document.createElement('canvas').getContext('webgl2')) ? (
                  <MetallicPaint
                    imageSrc="/assets/aistudio/maloxie-logo_5b8c7c60.png"
                    backgroundColor="transparent"
                    lightMode
                    color="#e4e4e7"
                    scale={0.86}
                    density={2.2}
                    softness={0.14}
                    dispersion={0.28}
                    distortion={0.05}
                    edgeBend={0.65}
                    speed={0.85}
                    mouseTilt={0.6}
                    dpr={1.5}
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
                Sign in to open your unified workspace.
              </h1>
            </div>
          </div>

          <p className="text-sm sm:text-base text-zinc-600 leading-relaxed max-w-2xl">
            Study planning, meal prep, strength logging, body measurements, daily habits, and Maloxie AI live
            under one Google sign-in with real-time cloud sync and offline caching.
          </p>

          {authError && (
            <div className="rounded-2xl bg-rose-50/90 border border-rose-200 px-4 py-3 text-xs text-rose-900 flex items-center justify-between gap-3">
              <span>{authError}</span>
              <button
                type="button"
                onClick={onDismissError}
                className="font-semibold text-rose-950 hover:underline whitespace-nowrap shrink-0"
              >
                Dismiss
              </button>
            </div>
          )}

          <div className="pt-1 flex flex-wrap items-center gap-3">
            <ForgeButton
              size="lg"
              disabled={authLoading || signingIn}
              tint="#09090b"
              opacity={0.95}
              onClick={onSignIn}
              className="text-white font-semibold text-sm whitespace-nowrap shrink-0"
            >
              <LogIn className="w-4 h-4 shrink-0" />
              <span>{signingIn ? 'Signing in...' : 'Sign in with Google'}</span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </ForgeButton>

            <div className="w-full sm:w-auto sm:min-w-[180px]">
              <PWAInstallButton />
            </div>
          </div>

          <p className="text-xs text-zinc-500 pt-1">
            Private per-account workspace · Synced across desktop, iPad, and mobile
          </p>
        </section>

        {/* Right Column: Suite Overview List */}
        <aside className="lg:col-span-5 glass-board rounded-3xl p-6 sm:p-7 space-y-4">
          <div className="space-y-1">
            <h2 className="text-lg font-semibold text-zinc-950">Included in your workspace</h2>
            <p className="text-xs text-zinc-500">
              Six connected tools unlocked immediately after signing in.
            </p>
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
                      <span className="text-sm font-semibold text-zinc-950">{mod.title}</span>
                    </div>
                    <p className="text-xs text-zinc-600 leading-relaxed mt-0.5">{mod.detail}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </aside>
        </AnimatedContent>
      </div>
    </div>
  );
}
