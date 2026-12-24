import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  Clock,
  Dumbbell,
  Flame,
  Scale,
  Sparkles,
  Trophy,
  Utensils,
  X,
} from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import type { ToolId } from '../types/forge';
import { ForgeButton, ForgeIconButton } from './ForgeButton';

const GUIDE_STORAGE_PREFIX = 'maloxie:onboarding_seen:';
const EXAMPLES_STORAGE_PREFIX = 'maloxie:examples_dismissed:';

export function hasSeenGuide(scopeKey: string): boolean {
  if (typeof window === 'undefined') return true;
  try {
    return window.localStorage.getItem(`${GUIDE_STORAGE_PREFIX}${scopeKey}`) === '1';
  } catch {
    return false;
  }
}

export function markGuideSeen(scopeKey: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(`${GUIDE_STORAGE_PREFIX}${scopeKey}`, '1');
  } catch {
    // Ignore storage errors
  }
}

export function hasDismissedExamples(scopeKey: string): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(`${EXAMPLES_STORAGE_PREFIX}${scopeKey}`) === '1';
  } catch {
    return false;
  }
}

export function markExamplesDismissed(scopeKey: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(`${EXAMPLES_STORAGE_PREFIX}${scopeKey}`, '1');
  } catch {
    // Ignore storage errors
  }
}

interface GettingStartedGuideProps {
  open: boolean;
  onClose: () => void;
  onOpenTool: (tool: ToolId) => void;
}

export function GettingStartedGuide({ open, onClose, onOpenTool }: GettingStartedGuideProps) {
  const { t } = useLanguage();
  const [stepIndex, setStepIndex] = useState(0);

  useEffect(() => {
    if (!open) return;
    setStepIndex(0);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open || typeof document === 'undefined') {
    return null;
  }

  const steps: {
    key: 'study' | 'meals' | 'fitness' | 'habitsAi';
    tool: ToolId;
    icon: typeof BookOpen;
    title: string;
    desc: string;
    tip: string;
    action: string;
    visual: React.ReactNode;
  }[] = [
    {
      key: 'study',
      tool: 'planner',
      icon: BookOpen,
      title: t.guide.steps.study.title,
      desc: t.guide.steps.study.desc,
      tip: t.guide.steps.study.tip,
      action: t.guide.steps.study.action,
      visual: (
        <div className="glass-board-inset rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-[#7F011F] text-white flex items-center justify-center shrink-0">
                <Clock className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-semibold text-zinc-950 truncate">
                  {t.guide.steps.study.blockTitle}
                </div>
                <div className="font-mono-num text-[11px] text-zinc-500">09:00 – 10:30</div>
              </div>
            </div>
            <div className="rounded-xl bg-zinc-950 text-white px-2.5 py-1 font-mono-num text-xs font-semibold shrink-0">
              25:00
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center gap-2 rounded-xl bg-white/85 border border-zinc-200/80 px-3 py-2 text-xs">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span className="text-zinc-900 font-medium truncate">
                {t.guide.steps.study.taskTitle}
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-zinc-200 overflow-hidden">
              <div className="h-full w-2/3 rounded-full bg-[#7F011F]" />
            </div>
          </div>
        </div>
      ),
    },
    {
      key: 'meals',
      tool: 'meals',
      icon: Utensils,
      title: t.guide.steps.meals.title,
      desc: t.guide.steps.meals.desc,
      tip: t.guide.steps.meals.tip,
      action: t.guide.steps.meals.action,
      visual: (
        <div className="glass-board-inset rounded-2xl p-4 space-y-3">
          <div className="flex items-center gap-3">
            <img
              src="/assets/aistudio/recipe_salmon_bowl_1795692436896_10a8e16b.jpg"
              alt={t.guide.steps.meals.recipeTitle}
              loading="lazy"
              decoding="async"
              className="w-16 h-16 rounded-xl object-cover shrink-0 border border-white/80 shadow-xs"
            />
            <div className="min-w-0 space-y-1">
              <div className="text-xs font-semibold text-zinc-950 truncate">
                {t.guide.steps.meals.recipeTitle}
              </div>
              <div className="font-mono-num text-[11px] font-medium text-[#A84A28]">
                {t.guide.steps.meals.macroLabel}
              </div>
              <div className="grid grid-cols-3 gap-1.5 pt-0.5">
                <div className="h-1.5 rounded-full bg-[#A84A28]" />
                <div className="h-1.5 rounded-full bg-emerald-600" />
                <div className="h-1.5 rounded-full bg-zinc-300" />
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between text-[11px] text-zinc-600 border-t border-zinc-950/8 pt-2">
            <span className="inline-flex items-center gap-1">
              <Check className="w-3 h-3 text-emerald-600" />
              Salmon · Rice · Avocado
            </span>
            <span className="font-mono-num font-semibold text-zinc-950">2,150 kcal</span>
          </div>
        </div>
      ),
    },
    {
      key: 'fitness',
      tool: 'workout',
      icon: Dumbbell,
      title: t.guide.steps.fitness.title,
      desc: t.guide.steps.fitness.desc,
      tip: t.guide.steps.fitness.tip,
      action: t.guide.steps.fitness.action,
      visual: (
        <div className="glass-board-inset rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-xs font-semibold text-zinc-950 truncate">
                {t.guide.steps.fitness.exerciseTitle}
              </div>
              <div className="font-mono-num text-[11px] text-zinc-600">
                {t.guide.steps.fitness.prLabel}
              </div>
            </div>
            <span className="w-8 h-8 rounded-lg bg-amber-500/15 text-amber-700 flex items-center justify-center shrink-0">
              <Trophy className="w-4 h-4" />
            </span>
          </div>

          <div className="flex items-center gap-3 rounded-xl bg-white/85 border border-zinc-200/80 px-3 py-2">
            <Scale className="w-4 h-4 text-blue-700 shrink-0" />
            <svg viewBox="0 0 120 28" className="w-full h-7" aria-hidden="true">
              <path
                d="M2 22 C24 20, 38 16, 56 15 C76 14, 92 9, 118 5"
                fill="none"
                stroke="#1d4ed8"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
              <circle cx="118" cy="5" r="3" fill="#1d4ed8" />
            </svg>
            <span className="font-mono-num text-[11px] font-semibold text-zinc-900 whitespace-nowrap shrink-0">
              {t.guide.steps.fitness.trendLabel}
            </span>
          </div>
        </div>
      ),
    },
    {
      key: 'habitsAi',
      tool: 'ai',
      icon: Sparkles,
      title: t.guide.steps.habitsAi.title,
      desc: t.guide.steps.habitsAi.desc,
      tip: t.guide.steps.habitsAi.tip,
      action: t.guide.steps.habitsAi.action,
      visual: (
        <div className="glass-board-inset rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-950 min-w-0">
              <Flame className="w-3.5 h-3.5 text-violet-700 shrink-0" />
              <span className="truncate">{t.guide.steps.habitsAi.habitTitle}</span>
            </div>
            <div className="flex items-center gap-1 shrink-0" aria-hidden="true">
              {[1, 1, 1, 1, 1, 1, 0].map((done, i) => (
                <span
                  key={i}
                  className={`w-3.5 h-3.5 rounded-sm ${
                    done ? 'bg-violet-700' : 'bg-zinc-200'
                  }`}
                />
              ))}
            </div>
          </div>

          <div className="rounded-xl bg-zinc-950 text-white p-3 space-y-1.5">
            <div className="text-[11px] text-zinc-400">“{t.guide.steps.habitsAi.aiPrompt}”</div>
            <div className="text-xs text-white leading-snug">{t.guide.steps.habitsAi.aiReply}</div>
          </div>
        </div>
      ),
    },
  ];

  const current = steps[stepIndex];
  const Icon = current.icon;
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === steps.length - 1;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="getting-started-title"
      onClick={onClose}
      className="fixed inset-0 z-[65] bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-3xl glass-board p-6 space-y-5 text-zinc-950 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <h2 id="getting-started-title" className="text-lg font-bold tracking-tight text-zinc-950">
              {t.guide.modalTitle}
            </h2>
            <p className="text-xs text-zinc-600">{t.guide.modalSubtitle}</p>
          </div>
          <ForgeIconButton
            iconSize="sm"
            tint="#ffffff"
            opacity={0.85}
            aria-label={t.aria.closeDialog}
            onClick={onClose}
            className="text-zinc-600"
          >
            <X className="w-4 h-4" />
          </ForgeIconButton>
        </div>

        {/* Visual example preview card */}
        <div className="space-y-3">
          {current.visual}

          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <span className="w-7 h-7 rounded-lg bg-zinc-950 text-white flex items-center justify-center shrink-0">
                <Icon className="w-3.5 h-3.5" />
              </span>
              <h3 className="text-sm font-bold text-zinc-950">{current.title}</h3>
            </div>
            <p className="text-xs text-zinc-600 leading-relaxed">{current.desc}</p>
            <p className="text-[11px] font-medium text-zinc-500 leading-relaxed">{current.tip}</p>
          </div>
        </div>

        {/* Progress indicator */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-1.5" role="tablist" aria-label="Guide steps">
            {steps.map((s, idx) => (
              <button
                key={s.key}
                type="button"
                role="tab"
                aria-selected={idx === stepIndex}
                aria-label={`${idx + 1} / ${steps.length}`}
                onClick={() => setStepIndex(idx)}
                className={`h-1.5 rounded-full transition-all ${
                  idx === stepIndex ? 'w-6 bg-zinc-950' : 'w-2 bg-zinc-300 hover:bg-zinc-400'
                }`}
              />
            ))}
          </div>

          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenTool(current.tool);
            }}
            className="inline-flex items-center gap-1 text-xs font-semibold text-zinc-950 hover:underline whitespace-nowrap"
          >
            <span>{current.action}</span>
            <ArrowRight className="w-3 h-3" />
          </button>
        </div>

        {/* Navigation footer */}
        <div className="flex items-center justify-between gap-2 pt-1 border-t border-zinc-950/10">
          {isFirst ? (
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-2 text-xs font-medium text-zinc-500 hover:text-zinc-950 transition"
            >
              {t.guide.skip}
            </button>
          ) : (
            <ForgeButton
              size="sm"
              tint="#f4f4f5"
              opacity={0.85}
              onClick={() => setStepIndex((i) => Math.max(0, i - 1))}
              className="text-xs font-semibold text-zinc-900"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{t.guide.back}</span>
            </ForgeButton>
          )}

          {isLast ? (
            <ForgeButton
              size="sm"
              tint="#09090b"
              opacity={0.94}
              onClick={onClose}
              className="text-xs font-semibold text-white"
            >
              <span>{t.guide.getStarted}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </ForgeButton>
          ) : (
            <ForgeButton
              size="sm"
              tint="#09090b"
              opacity={0.94}
              onClick={() => setStepIndex((i) => Math.min(steps.length - 1, i + 1))}
              className="text-xs font-semibold text-white"
            >
              <span>{t.guide.next}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </ForgeButton>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}

interface QuickExamplesStripProps {
  onOpenTool: (tool: ToolId) => void;
  onDismiss: () => void;
}

export function QuickExamplesStrip({ onOpenTool, onDismiss }: QuickExamplesStripProps) {
  const { t } = useLanguage();

  return (
    <section className="glass-board rounded-3xl p-5 sm:p-6 space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-zinc-950">{t.guide.examplesHeading}</h2>
          <p className="text-xs text-zinc-500 mt-0.5">{t.guide.examplesSubheading}</p>
        </div>
        <button
          type="button"
          onClick={onDismiss}
          className="inline-flex items-center gap-1 text-xs font-medium text-zinc-500 hover:text-zinc-950 whitespace-nowrap shrink-0"
        >
          <span>{t.guide.dismissExamples}</span>
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
        <button
          type="button"
          onClick={() => onOpenTool('planner')}
          className="text-left glass-board-inset rounded-2xl p-3.5 hover:bg-white/80 transition space-y-2.5"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-950">
              <BookOpen className="w-3.5 h-3.5 text-[#7F011F]" />
              {t.nav.planner}
            </span>
            <span className="font-mono-num text-[11px] font-semibold text-zinc-900">25:00</span>
          </div>
          <div className="text-xs text-zinc-600 truncate">{t.guide.steps.study.blockTitle}</div>
          <div className="h-1.5 w-full rounded-full bg-zinc-200 overflow-hidden">
            <div className="h-full w-2/3 rounded-full bg-[#7F011F]" />
          </div>
        </button>

        <button
          type="button"
          onClick={() => onOpenTool('meals')}
          className="text-left glass-board-inset rounded-2xl p-3.5 hover:bg-white/80 transition flex items-center gap-3"
        >
          <img
            src="/assets/aistudio/recipe_salmon_bowl_1795692436896_10a8e16b.jpg"
            alt={t.guide.steps.meals.recipeTitle}
            loading="lazy"
            decoding="async"
            className="w-12 h-12 rounded-xl object-cover shrink-0 border border-white/80"
          />
          <div className="min-w-0 space-y-0.5">
            <div className="text-xs font-semibold text-zinc-950 truncate">
              {t.guide.steps.meals.recipeTitle}
            </div>
            <div className="font-mono-num text-[11px] text-[#A84A28]">
              {t.guide.steps.meals.macroLabel}
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onOpenTool('habits')}
          className="text-left glass-board-inset rounded-2xl p-3.5 hover:bg-white/80 transition space-y-2.5"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-950 truncate">
              <Flame className="w-3.5 h-3.5 text-violet-700 shrink-0" />
              <span className="truncate">{t.guide.steps.habitsAi.habitTitle}</span>
            </span>
          </div>
          <div className="flex items-center gap-1" aria-hidden="true">
            {[1, 1, 1, 1, 1, 1, 0].map((done, i) => (
              <span
                key={i}
                className={`h-2.5 flex-1 rounded-sm ${done ? 'bg-violet-700' : 'bg-zinc-200'}`}
              />
            ))}
          </div>
        </button>
      </div>
    </section>
  );
}
