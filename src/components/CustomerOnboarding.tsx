import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowLeft,
  ArrowRight,
  Bell,
  BookOpen,
  Check,
  CheckCircle2,
  Dumbbell,
  Flame,
  Scale,
  SlidersHorizontal,
  Sparkles,
  Utensils,
  X,
} from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { getTodayIso } from '../data/seedData';
import type { HabitItem, MealPlannerState, ToolId } from '../types/forge';
import { ForgeButton, ForgeIconButton } from './ForgeButton';
import { LanguageSwitcher } from './LanguageSwitcher';
import { PWAInstallButton } from './PWAInstallButton';
import {
  getNotificationPermission,
  requestNotificationPermission,
  sendForgeNotification,
  type NotificationPermissionState,
} from '../lib/notifications';

const ONBOARDING_STORAGE_PREFIX = 'maloxie:customer_onboarding:v1:';

export type OnboardingFocusId = Exclude<ToolId, 'home' | 'ai'>;

export interface CustomerOnboardingRecord {
  completed: boolean;
  focusAreas: OnboardingFocusId[];
  completedAt: number;
  checklistDismissed: boolean;
}

export interface CustomerOnboardingResult {
  displayName?: string;
  weightUnit: 'kg' | 'lbs';
  bodyUnitSystem: 'metric' | 'imperial';
  currencyCode: MealPlannerState['currencyCode'];
  focusAreas: OnboardingFocusId[];
  dailyStudyGoalHours?: number;
  dailyCalories?: number;
  dailyProtein?: number;
  bodyGoalTitle?: string;
  targetWeightKg?: number;
  starterHabit?: Omit<HabitItem, 'id'>;
  launchTool: ToolId;
}

function getStorageKey(scopeKey: string): string {
  return `${ONBOARDING_STORAGE_PREFIX}${scopeKey}`;
}

export function loadCustomerOnboarding(scopeKey: string): CustomerOnboardingRecord | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(getStorageKey(scopeKey));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CustomerOnboardingRecord>;
    if (!parsed || typeof parsed.completed !== 'boolean') return null;
    return {
      completed: parsed.completed,
      focusAreas: Array.isArray(parsed.focusAreas)
        ? (parsed.focusAreas.filter((id) =>
            ['planner', 'meals', 'workout', 'body', 'habits'].includes(String(id)),
          ) as OnboardingFocusId[])
        : [],
      completedAt: typeof parsed.completedAt === 'number' ? parsed.completedAt : Date.now(),
      checklistDismissed: Boolean(parsed.checklistDismissed),
    };
  } catch {
    return null;
  }
}

export function hasCompletedCustomerOnboarding(scopeKey: string): boolean {
  return loadCustomerOnboarding(scopeKey)?.completed === true;
}

export function saveCustomerOnboarding(
  scopeKey: string,
  record: CustomerOnboardingRecord,
): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(getStorageKey(scopeKey), JSON.stringify(record));
  } catch {
    // Ignore storage quota / privacy errors
  }
}

export function markOnboardingChecklistDismissed(scopeKey: string): void {
  const existing = loadCustomerOnboarding(scopeKey);
  saveCustomerOnboarding(scopeKey, {
    completed: existing?.completed ?? true,
    focusAreas: existing?.focusAreas ?? [],
    completedAt: existing?.completedAt ?? Date.now(),
    checklistDismissed: true,
  });
}

const FOCUS_OPTIONS: {
  id: OnboardingFocusId;
  icon: typeof BookOpen;
  accentBg: string;
  accentText: string;
  tagline: string;
}[] = [
  {
    id: 'planner',
    icon: BookOpen,
    accentBg: 'bg-[#7F011F]',
    accentText: 'text-[#7F011F]',
    tagline: 'Tasks, time blocks, Pomodoro focus & grades',
  },
  {
    id: 'meals',
    icon: Utensils,
    accentBg: 'bg-[#A84A28]',
    accentText: 'text-[#A84A28]',
    tagline: 'Weekly meals, macros & smart grocery list',
  },
  {
    id: 'workout',
    icon: Dumbbell,
    accentBg: 'bg-[#d97706]',
    accentText: 'text-[#b45309]',
    tagline: 'Sets, reps, PR tracking & rest timer',
  },
  {
    id: 'body',
    icon: Scale,
    accentBg: 'bg-[#1d4ed8]',
    accentText: 'text-[#1d4ed8]',
    tagline: 'Weight trends, measurements & milestones',
  },
  {
    id: 'habits',
    icon: Flame,
    accentBg: 'bg-[#6d28d9]',
    accentText: 'text-[#6d28d9]',
    tagline: 'Daily streaks, reminders & freeze days',
  },
];

const CURRENCY_OPTIONS: { code: MealPlannerState['currencyCode']; label: string }[] = [
  { code: 'USD', label: 'USD ($)' },
  { code: 'EUR', label: 'EUR (€)' },
  { code: 'GBP', label: 'GBP (£)' },
  { code: 'ZAR', label: 'ZAR (R)' },
];

interface CustomerOnboardingProps {
  open: boolean;
  initialDisplayName?: string;
  initialWeightUnit: 'kg' | 'lbs';
  initialBodyUnitSystem: 'metric' | 'imperial';
  initialCurrencyCode: MealPlannerState['currencyCode'];
  initialFocusAreas?: OnboardingFocusId[];
  planName?: string | null;
  onComplete: (result: CustomerOnboardingResult) => void;
  onSkip: () => void;
}

export function CustomerOnboarding({
  open,
  initialDisplayName = '',
  initialWeightUnit,
  initialBodyUnitSystem,
  initialCurrencyCode,
  initialFocusAreas = [],
  planName,
  onComplete,
  onSkip,
}: CustomerOnboardingProps) {
  const { t } = useLanguage();
  const [step, setStep] = useState(0);
  const [displayName, setDisplayName] = useState(initialDisplayName);
  const [unitSystem, setUnitSystem] = useState<'metric' | 'imperial'>(initialBodyUnitSystem);
  const [currencyCode, setCurrencyCode] =
    useState<MealPlannerState['currencyCode']>(initialCurrencyCode);
  const [focusAreas, setFocusAreas] = useState<OnboardingFocusId[]>(initialFocusAreas);

  // Blank optional goal fields — never pre-fill fake sample numbers
  const [studyHoursInput, setStudyHoursInput] = useState('');
  const [caloriesInput, setCaloriesInput] = useState('');
  const [proteinInput, setProteinInput] = useState('');
  const [bodyGoalTitleInput, setBodyGoalTitleInput] = useState('');
  const [targetWeightInput, setTargetWeightInput] = useState('');
  const [starterHabitName, setStarterHabitName] = useState('');
  const [starterHabitReminder, setStarterHabitReminder] = useState('');
  const [notifPermission, setNotifPermission] = useState<NotificationPermissionState>(() =>
    getNotificationPermission(),
  );

  useEffect(() => {
    if (!open) return;
    setStep(0);
    setDisplayName(initialDisplayName);
    setUnitSystem(initialBodyUnitSystem);
    setCurrencyCode(initialCurrencyCode);
    setFocusAreas(initialFocusAreas);
    setStudyHoursInput('');
    setCaloriesInput('');
    setProteinInput('');
    setBodyGoalTitleInput('');
    setTargetWeightInput('');
    setStarterHabitName('');
    setStarterHabitReminder('');
    setNotifPermission(getNotificationPermission());

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onSkip();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    open,
    initialDisplayName,
    initialWeightUnit,
    initialBodyUnitSystem,
    initialCurrencyCode,
    initialFocusAreas,
    onSkip,
  ]);

  const showAllGoals = focusAreas.length === 0;
  const weightUnitLabel = unitSystem === 'imperial' ? 'lbs' : 'kg';

  const launchTool: ToolId = useMemo(() => {
    if (focusAreas.length > 0) return focusAreas[0];
    return 'home';
  }, [focusAreas]);

  const configuredSummaryCount = useMemo(() => {
    let count = 0;
    if (studyHoursInput.trim()) count += 1;
    if (caloriesInput.trim() || proteinInput.trim()) count += 1;
    if (bodyGoalTitleInput.trim() || targetWeightInput.trim()) count += 1;
    if (starterHabitName.trim()) count += 1;
    return count;
  }, [studyHoursInput, caloriesInput, proteinInput, bodyGoalTitleInput, targetWeightInput, starterHabitName]);

  if (!open || typeof document === 'undefined') {
    return null;
  }

  const totalSteps = 4;
  const progressPct = Math.round(((step + 1) / totalSteps) * 100);

  const toggleFocus = (id: OnboardingFocusId) => {
    setFocusAreas((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  };

  const handleFinish = () => {
    const parsedStudyHours = Number(studyHoursInput);
    const parsedCalories = Number(caloriesInput);
    const parsedProtein = Number(proteinInput);
    const parsedWeight = Number(targetWeightInput);

    const targetWeightKg =
      targetWeightInput.trim() && Number.isFinite(parsedWeight) && parsedWeight > 0
        ? unitSystem === 'imperial'
          ? Number((parsedWeight / 2.20462).toFixed(1))
          : Number(parsedWeight.toFixed(1))
        : undefined;

    const starterHabit: Omit<HabitItem, 'id'> | undefined = starterHabitName.trim()
      ? {
          name: starterHabitName.trim().slice(0, 80),
          category: 'Focus',
          streak: 0,
          streakFreeze: 1,
          frozenToday: false,
          completedToday: false,
          history: [false, false, false, false, false, false, false],
          notes: [],
          tags: [],
          lastActiveDate: getTodayIso(),
          reminderTime: starterHabitReminder.trim(),
          color: '#6d28d9',
        }
      : undefined;

    onComplete({
      displayName: displayName.trim() || undefined,
      weightUnit: unitSystem === 'imperial' ? 'lbs' : 'kg',
      bodyUnitSystem: unitSystem,
      currencyCode,
      focusAreas,
      dailyStudyGoalHours:
        studyHoursInput.trim() && Number.isFinite(parsedStudyHours) && parsedStudyHours > 0
          ? Math.min(16, parsedStudyHours)
          : undefined,
      dailyCalories:
        caloriesInput.trim() && Number.isFinite(parsedCalories) && parsedCalories > 0
          ? Math.round(parsedCalories)
          : undefined,
      dailyProtein:
        proteinInput.trim() && Number.isFinite(parsedProtein) && parsedProtein > 0
          ? Math.round(parsedProtein)
          : undefined,
      bodyGoalTitle: bodyGoalTitleInput.trim() || undefined,
      targetWeightKg,
      starterHabit,
      launchTool,
    });
  };

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="onboarding-title"
      className="fixed inset-0 z-[65] flex items-center justify-center p-4 sm:p-6 bg-zinc-950/45 backdrop-blur-sm"
    >
      <div className="relative w-full max-w-2xl max-h-[90dvh] overflow-y-auto glass-board bg-white/95 rounded-3xl shadow-2xl border border-white/80 p-6 sm:p-8 space-y-6">
        {/* Header */}
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src="/assets/aistudio/maloxie-logo_5b8c7c60.png"
              alt="Maloxie Forge"
              className="w-10 h-10 object-contain shrink-0"
            />
            <div className="min-w-0">
              <div className="text-[11px] font-semibold text-zinc-500 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-zinc-700" />
                <span>
                  Step {step + 1} of {totalSteps}
                  {planName ? ` · ${planName}` : ''}
                </span>
              </div>
              <h2
                id="onboarding-title"
                className="font-display text-xl sm:text-2xl font-bold tracking-tight text-zinc-950 truncate"
              >
                {step === 0 && 'Welcome to Maloxie Forge'}
                {step === 1 && 'What are you focusing on?'}
                {step === 2 && 'Set your starting goals'}
                {step === 3 && 'Your workspace is ready'}
              </h2>
            </div>
          </div>
          <ForgeIconButton
            iconSize="sm"
            tint="#f4f4f5"
            opacity={0.9}
            onClick={onSkip}
            aria-label="Skip onboarding"
            className="text-zinc-600 hover:text-zinc-950 shrink-0"
          >
            <X className="w-4 h-4" />
          </ForgeIconButton>
        </div>

        {/* Progress Bar */}
        <div className="h-1.5 w-full rounded-full bg-zinc-200/80 overflow-hidden">
          <div
            className="h-full rounded-full bg-zinc-950 transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        {/* Step 1: Welcome & Preferences */}
        {step === 0 && (
          <div className="space-y-5">
            <p className="text-sm text-zinc-600 leading-relaxed">
              Let&apos;s tailor your workspace in under a minute. Everything can be changed later,
              and your data starts completely clean for your own entries.
            </p>

            <div className="space-y-1.5">
              <label htmlFor="onboard-name" className="block text-xs font-semibold text-zinc-800">
                What should we call you?
              </label>
              <input
                id="onboard-name"
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="e.g., Jordan"
                className="w-full rounded-xl bg-white border border-zinc-300/90 px-3.5 py-2.5 text-sm text-zinc-950 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-zinc-950/20 focus:border-zinc-950 transition"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <span className="block text-xs font-semibold text-zinc-800">Units</span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setUnitSystem('metric')}
                    className={`rounded-xl border px-3 py-2.5 text-xs font-semibold transition text-left ${
                      unitSystem === 'metric'
                        ? 'bg-zinc-950 text-white border-zinc-950'
                        : 'bg-white text-zinc-700 border-zinc-200 hover:border-zinc-400'
                    }`}
                  >
                    Metric
                    <span
                      className={`block text-[10px] font-normal mt-0.5 ${
                        unitSystem === 'metric' ? 'text-zinc-300' : 'text-zinc-500'
                      }`}
                    >
                      kg · cm
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setUnitSystem('imperial')}
                    className={`rounded-xl border px-3 py-2.5 text-xs font-semibold transition text-left ${
                      unitSystem === 'imperial'
                        ? 'bg-zinc-950 text-white border-zinc-950'
                        : 'bg-white text-zinc-700 border-zinc-200 hover:border-zinc-400'
                    }`}
                  >
                    Imperial
                    <span
                      className={`block text-[10px] font-normal mt-0.5 ${
                        unitSystem === 'imperial' ? 'text-zinc-300' : 'text-zinc-500'
                      }`}
                    >
                      lbs · in
                    </span>
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="onboard-currency" className="block text-xs font-semibold text-zinc-800">
                  Grocery Currency
                </label>
                <select
                  id="onboard-currency"
                  value={currencyCode}
                  onChange={(e) =>
                    setCurrencyCode(e.target.value as MealPlannerState['currencyCode'])
                  }
                  className="w-full rounded-xl bg-white border border-zinc-300/90 px-3.5 py-2.5 text-sm text-zinc-950 focus:outline-none focus:ring-2 focus:ring-zinc-950/20 focus:border-zinc-950 transition"
                >
                  {CURRENCY_OPTIONS.map((opt) => (
                    <option key={opt.code} value={opt.code}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="block text-xs font-semibold text-zinc-800">Language</span>
              <LanguageSwitcher compact className="max-w-[200px]" />
            </div>
          </div>
        )}

        {/* Step 2: Focus Areas */}
        {step === 1 && (
          <div className="space-y-4">
            <p className="text-sm text-zinc-600 leading-relaxed">
              Select the tools you plan to use first. You still have access to the full suite
              anytime.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {FOCUS_OPTIONS.map((opt) => {
                const Icon = opt.icon;
                const selected = focusAreas.includes(opt.id);
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => toggleFocus(opt.id)}
                    className={`flex items-start gap-3 rounded-2xl border p-3.5 text-left transition ${
                      selected
                        ? 'bg-zinc-950 text-white border-zinc-950 shadow-sm'
                        : 'bg-white/85 text-zinc-900 border-zinc-200 hover:border-zinc-400'
                    }`}
                  >
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                        selected ? 'bg-white/15 text-white' : `${opt.accentBg} text-white`
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold">{t.nav[opt.id]}</span>
                        {selected && <Check className="w-4 h-4 text-emerald-400 shrink-0" />}
                      </div>
                      <p
                        className={`text-xs mt-0.5 leading-snug ${
                          selected ? 'text-zinc-300' : 'text-zinc-500'
                        }`}
                      >
                        {opt.tagline}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Step 3: Optional Blank Starter Goals */}
        {step === 2 && (
          <div className="space-y-4">
            <p className="text-sm text-zinc-600 leading-relaxed">
              Add any targets you already know — or leave fields blank and fill them in later inside
              each tool.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {(showAllGoals || focusAreas.includes('planner')) && (
                <div className="space-y-1.5">
                  <label
                    htmlFor="onboard-study-hours"
                    className="block text-xs font-semibold text-zinc-800"
                  >
                    Daily Study Goal (hours)
                  </label>
                  <input
                    id="onboard-study-hours"
                    type="number"
                    min="0.5"
                    max="16"
                    step="0.5"
                    value={studyHoursInput}
                    onChange={(e) => setStudyHoursInput(e.target.value)}
                    placeholder="Optional"
                    className="w-full rounded-xl bg-white border border-zinc-300/90 px-3.5 py-2.5 text-sm font-mono-num text-zinc-950 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-zinc-950/20"
                  />
                </div>
              )}

              {(showAllGoals || focusAreas.includes('meals')) && (
                <>
                  <div className="space-y-1.5">
                    <label
                      htmlFor="onboard-calories"
                      className="block text-xs font-semibold text-zinc-800"
                    >
                      Daily Calories (kcal)
                    </label>
                    <input
                      id="onboard-calories"
                      type="number"
                      min="500"
                      max="10000"
                      value={caloriesInput}
                      onChange={(e) => setCaloriesInput(e.target.value)}
                      placeholder="Optional"
                      className="w-full rounded-xl bg-white border border-zinc-300/90 px-3.5 py-2.5 text-sm font-mono-num text-zinc-950 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-zinc-950/20"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label
                      htmlFor="onboard-protein"
                      className="block text-xs font-semibold text-zinc-800"
                    >
                      Daily Protein (g)
                    </label>
                    <input
                      id="onboard-protein"
                      type="number"
                      min="10"
                      max="500"
                      value={proteinInput}
                      onChange={(e) => setProteinInput(e.target.value)}
                      placeholder="Optional"
                      className="w-full rounded-xl bg-white border border-zinc-300/90 px-3.5 py-2.5 text-sm font-mono-num text-zinc-950 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-zinc-950/20"
                    />
                  </div>
                </>
              )}

              {(showAllGoals || focusAreas.includes('body')) && (
                <>
                  <div className="space-y-1.5">
                    <label
                      htmlFor="onboard-body-goal"
                      className="block text-xs font-semibold text-zinc-800"
                    >
                      Body Goal Title
                    </label>
                    <input
                      id="onboard-body-goal"
                      type="text"
                      value={bodyGoalTitleInput}
                      onChange={(e) => setBodyGoalTitleInput(e.target.value)}
                      placeholder="e.g., Lean bulk, Maintain..."
                      className="w-full rounded-xl bg-white border border-zinc-300/90 px-3.5 py-2.5 text-sm text-zinc-950 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-zinc-950/20"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label
                      htmlFor="onboard-target-weight"
                      className="block text-xs font-semibold text-zinc-800"
                    >
                      Target Weight ({weightUnitLabel})
                    </label>
                    <input
                      id="onboard-target-weight"
                      type="number"
                      step="0.1"
                      min="20"
                      max="600"
                      value={targetWeightInput}
                      onChange={(e) => setTargetWeightInput(e.target.value)}
                      placeholder="Optional"
                      className="w-full rounded-xl bg-white border border-zinc-300/90 px-3.5 py-2.5 text-sm font-mono-num text-zinc-950 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-zinc-950/20"
                    />
                  </div>
                </>
              )}

              {(showAllGoals || focusAreas.includes('habits')) && (
                <>
                  <div className="space-y-1.5">
                    <label
                      htmlFor="onboard-habit-name"
                      className="block text-xs font-semibold text-zinc-800"
                    >
                      First Daily Habit
                    </label>
                    <input
                      id="onboard-habit-name"
                      type="text"
                      value={starterHabitName}
                      onChange={(e) => setStarterHabitName(e.target.value)}
                      placeholder="e.g., Drink water, Read 20m..."
                      className="w-full rounded-xl bg-white border border-zinc-300/90 px-3.5 py-2.5 text-sm text-zinc-950 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-zinc-950/20"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label
                      htmlFor="onboard-habit-time"
                      className="block text-xs font-semibold text-zinc-800"
                    >
                      Habit Reminder Time
                    </label>
                    <input
                      id="onboard-habit-time"
                      type="time"
                      value={starterHabitReminder}
                      onChange={(e) => setStarterHabitReminder(e.target.value)}
                      className="w-full rounded-xl bg-white border border-zinc-300/90 px-3.5 py-2.5 text-sm font-mono-num text-zinc-950 focus:outline-none focus:ring-2 focus:ring-zinc-950/20"
                    />
                  </div>
                </>
              )}
            </div>
          </div>
        )}

        {/* Step 4: Finish & Optional Extras */}
        {step === 3 && (
          <div className="space-y-4">
            <p className="text-sm text-zinc-600 leading-relaxed">
              Here&apos;s your personalized setup. You can also turn on reminders or install Maloxie
              Forge to your home screen for fast offline access.
            </p>

            <div className="glass-board-inset rounded-2xl p-4 space-y-2.5 text-xs">
              <div className="flex items-center justify-between gap-3">
                <span className="text-zinc-500">Units &amp; Currency</span>
                <span className="font-semibold text-zinc-950">
                  {unitSystem === 'metric' ? 'Metric (kg · cm)' : 'Imperial (lbs · in)'} ·{' '}
                  {currencyCode}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-zinc-500">Starting Focus</span>
                <span className="font-semibold text-zinc-950 text-right">
                  {focusAreas.length > 0
                    ? focusAreas.map((id) => t.nav[id]).join(', ')
                    : 'Full Workspace'}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-zinc-500">Custom Targets Saved</span>
                <span className="font-semibold text-zinc-950">
                  {configuredSummaryCount > 0 ? `${configuredSummaryCount} added` : 'Set anytime'}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {notifPermission === 'default' && (
                <ForgeButton
                  size="sm"
                  tint="#f4f4f5"
                  opacity={0.9}
                  onClick={() => {
                    void requestNotificationPermission().then((perm) => {
                      setNotifPermission(perm);
                      if (perm === 'granted') {
                        void sendForgeNotification({
                          title: t.alerts.notificationsActiveTitle,
                          body: t.alerts.notificationsActiveBody,
                          tag: 'forge-onboarding-ready',
                          chime: true,
                        });
                      }
                    });
                  }}
                  className="text-xs font-semibold text-zinc-900 whitespace-nowrap"
                >
                  <Bell className="w-3.5 h-3.5 shrink-0" />
                  <span>{t.alerts.enableAlerts}</span>
                </ForgeButton>
              )}
              {notifPermission === 'granted' && (
                <div className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs font-semibold text-emerald-800">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  <span>Alerts enabled</span>
                </div>
              )}
              <PWAInstallButton fullWidth={false} />
            </div>
          </div>
        )}

        {/* Footer Actions */}
        <div className="pt-4 border-t border-zinc-950/10 flex flex-wrap items-center justify-between gap-3">
          <div>
            {step > 0 ? (
              <ForgeButton
                size="sm"
                tint="#f4f4f5"
                opacity={0.9}
                onClick={() => setStep((s) => Math.max(0, s - 1))}
                className="text-xs font-semibold text-zinc-800"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back</span>
              </ForgeButton>
            ) : (
              <button
                type="button"
                onClick={onSkip}
                className="text-xs font-medium text-zinc-500 hover:text-zinc-950 transition px-1 py-1"
              >
                Skip for now
              </button>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            {step < totalSteps - 1 ? (
              <ForgeButton
                size="md"
                tint="#09090b"
                opacity={0.95}
                onClick={() => setStep((s) => Math.min(totalSteps - 1, s + 1))}
                className="text-white text-xs font-semibold whitespace-nowrap"
              >
                <span>{step === 2 ? 'Continue' : 'Next'}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </ForgeButton>
            ) : (
              <ForgeButton
                size="md"
                tint="#09090b"
                opacity={0.95}
                onClick={handleFinish}
                className="text-white text-xs font-semibold whitespace-nowrap"
              >
                <Check className="w-3.5 h-3.5" />
                <span>
                  {launchTool === 'home' ? 'Launch Workspace' : `Open ${t.nav[launchTool]}`}
                </span>
              </ForgeButton>
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}

interface OnboardingChecklistProps {
  setupComplete: boolean;
  hasStudyActivity: boolean;
  hasMealPlanned: boolean;
  hasFitnessEntry: boolean;
  hasHabit: boolean;
  onOpenWizard: () => void;
  onOpenTool: (tool: ToolId) => void;
  onDismiss: () => void;
}

export function OnboardingChecklist({
  setupComplete,
  hasStudyActivity,
  hasMealPlanned,
  hasFitnessEntry,
  hasHabit,
  onOpenWizard,
  onOpenTool,
  onDismiss,
}: OnboardingChecklistProps) {
  const items: {
    id: string;
    label: string;
    done: boolean;
    onClick: () => void;
  }[] = [
    {
      id: 'setup',
      label: 'Personalize units, currency & goals',
      done: setupComplete,
      onClick: onOpenWizard,
    },
    {
      id: 'study',
      label: 'Add a study task or session',
      done: hasStudyActivity,
      onClick: () => onOpenTool('planner'),
    },
    {
      id: 'meals',
      label: "Plan today's meal",
      done: hasMealPlanned,
      onClick: () => onOpenTool('meals'),
    },
    {
      id: 'fitness',
      label: 'Log a workout or weight check-in',
      done: hasFitnessEntry,
      onClick: () => onOpenTool('workout'),
    },
    {
      id: 'habit',
      label: 'Create your first daily habit',
      done: hasHabit,
      onClick: () => onOpenTool('habits'),
    },
  ];

  const completedCount = items.filter((item) => item.done).length;
  const pct = Math.round((completedCount / items.length) * 100);

  return (
    <section className="glass-board rounded-3xl p-5 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-zinc-700" />
            <h2 className="text-sm font-semibold text-zinc-950">First Steps Checklist</h2>
            <span className="font-mono-num text-xs font-medium text-zinc-500">
              {completedCount}/{items.length}
            </span>
          </div>
          <p className="text-xs text-zinc-600">
            {completedCount === items.length
              ? 'All set — your Maloxie Forge workspace is up and running.'
              : 'Complete a few quick actions to get the most out of your workspace.'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenWizard}
            className="text-xs font-semibold text-zinc-700 hover:text-zinc-950 underline-offset-4 hover:underline transition whitespace-nowrap"
          >
            Setup Wizard
          </button>
          <button
            type="button"
            onClick={onDismiss}
            className="p-1.5 rounded-xl text-zinc-400 hover:text-zinc-900 hover:bg-zinc-950/5 transition"
            aria-label="Dismiss checklist"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="h-1.5 w-full rounded-full bg-zinc-200/80 overflow-hidden">
        <div
          className="h-full rounded-full bg-emerald-600 transition-all duration-300"
          style={{ width: `${pct}%` }}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
        {items.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={item.onClick}
            className={`flex items-start gap-2 rounded-2xl border px-3 py-2.5 text-left text-xs transition ${
              item.done
                ? 'bg-emerald-50/80 border-emerald-200/80 text-emerald-950'
                : 'bg-white/80 border-zinc-200/80 text-zinc-800 hover:border-zinc-400'
            }`}
          >
            <CheckCircle2
              className={`w-4 h-4 shrink-0 mt-0.5 ${
                item.done ? 'text-emerald-600' : 'text-zinc-300'
              }`}
            />
            <span className={`font-medium leading-snug ${item.done ? 'line-through opacity-75' : ''}`}>
              {item.label}
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}
