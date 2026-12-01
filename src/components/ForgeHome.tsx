import {
  ArrowRight,
  BookOpen,
  Calendar,
  CheckCircle2,
  Dumbbell,
  Flame,
  Scale,
  Sparkles,
  TrendingUp,
  Utensils,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import type {
  HabitItem,
  MealPlannerState,
  MealRecipe,
  StudyPlannerState,
  ToolId,
  WeightLogItem,
  WorkoutLogItem,
} from '../types/forge';
import { BUILT_IN_RECIPES, getTodayIso } from '../data/seedData';
import { ForgeButton } from './ForgeButton';
import AnimatedContent from '@/components/AnimatedContent';

interface ForgeHomeProps {
  user: User | null;
  authLoading: boolean;
  onSignIn: () => void;
  onOpenTool: (tool: ToolId) => void;
  studyState: StudyPlannerState;
  mealState: MealPlannerState;
  workouts: WorkoutLogItem[];
  weightLogs: WeightLogItem[];
  targetWeightKg?: number;
  habits: HabitItem[];
}

export function ForgeHome({
  user,
  authLoading,
  onSignIn,
  onOpenTool,
  studyState,
  mealState,
  workouts,
  weightLogs,
  targetWeightKg,
  habits,
}: ForgeHomeProps) {
  const today = getTodayIso();
  const now = new Date(`${today}T12:00:00`);
  const dayNumber = String(now.getDate()).padStart(2, '0');
  const weekdayLabel = now.toLocaleDateString('en-US', { weekday: 'long' });
  const monthLabel = now.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });

  // Compute live cross-app summary metrics
  const todayStudyMinutes = studyState.sessions
    .filter((s) => s.date === today)
    .reduce((sum, s) => sum + s.minutes, 0);
  const openTasksCount = studyState.tasks.filter((t) => !t.completed).length;

  const allRecipes: MealRecipe[] = [...BUILT_IN_RECIPES, ...mealState.customRecipes];
  const todayMeals = mealState.daysMap[today] || {};
  const todayMealIds = [todayMeals.breakfast, todayMeals.lunch, todayMeals.dinner, todayMeals.snack].filter(
    Boolean,
  ) as string[];
  const todayKcal = todayMealIds.reduce((sum, id) => {
    const rec = allRecipes.find((r) => r.id === id);
    return sum + (rec?.calories ?? 0);
  }, 0);

  const latestWorkout = workouts[0];
  const latestWeight = weightLogs[weightLogs.length - 1];
  const weightDelta =
    latestWeight && weightLogs.length > 1
      ? Number((latestWeight.weightKg - weightLogs[0].weightKg).toFixed(1))
      : 0;

  const habitsDoneToday = habits.filter((h) => h.completedToday).length;
  const topStreak = habits.reduce((max, h) => Math.max(max, h.streak), 0);

  // Live daily momentum ring percentage across study goal, habits, and meals
  const studyRatio = Math.min(1, todayStudyMinutes / Math.max(30, studyState.dailyStudyGoalHours * 60));
  const habitRatio = habits.length > 0 ? habitsDoneToday / habits.length : 0;
  const mealRatio = Math.min(1, todayKcal / Math.max(500, mealState.targets.calories));
  const dailyMomentumPct = Math.round(((studyRatio + habitRatio + mealRatio) / 3) * 100);
  const ringRadius = 48;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - dailyMomentumPct / 100);

  const todayBlocks = studyState.timeBlocks.filter((b) => b.date === today).slice(0, 3);
  const openTasksPreview = studyState.tasks.filter((t) => !t.completed).slice(0, 3);

  const modules: {
    id: Exclude<ToolId, 'home'>;
    title: string;
    kicker: string;
    description: string;
    metricLabel: string;
    metricValue: string;
    icon: typeof BookOpen;
  }[] = [
    {
      id: 'ai',
      title: 'Maloxie AI',
      kicker: 'Built-In Data Intelligence',
      description:
        'One unified assistant reading your live study blocks, macro deficits, PRs, body trends, and habit streaks.',
      metricLabel: 'Coverage · Engine',
      metricValue: 'All 5 Modules · Built-in',
      icon: Sparkles,
    },
    {
      id: 'planner',
      title: 'Study Planner',
      kicker: 'Academic Studio',
      description:
        'Time-blocked daily schedules, Pomodoro focus sessions, weighted grade ledger, exams, and printable sheets.',
      metricLabel: 'Today focus · open tasks',
      metricValue: `${(todayStudyMinutes / 60).toFixed(1)}h · ${openTasksCount} tasks`,
      icon: BookOpen,
    },
    {
      id: 'meals',
      title: 'Meal Planner',
      kicker: 'Culinary & Macro Kitchen',
      description:
        'Multi-week meal calendar, curated recipe library, household-scaled grocery list, macro targets, and prep workflow.',
      metricLabel: 'Planned today · target',
      metricValue: `${todayKcal} / ${mealState.targets.calories} kcal`,
      icon: Utensils,
    },
    {
      id: 'workout',
      title: 'Workout Log',
      kicker: 'Strength & Overload',
      description:
        'Progressive overload set logger, live rest timer, auto-detected PRs & e1RM, deload toggles, and split templates.',
      metricLabel: 'Latest session',
      metricValue: latestWorkout
        ? `${Math.round(latestWorkout.totalVolumeKg).toLocaleString()} kg · ${latestWorkout.totalSets} sets`
        : 'Ready to log first session',
      icon: Dumbbell,
    },
    {
      id: 'body',
      title: 'Body Progress',
      kicker: 'Measurements & Transformation',
      description:
        'Weight & body-fat trend charts, 8-site tape logs, progress photo comparison, clothing fit, and non-scale wins.',
      metricLabel: 'Latest weigh-in',
      metricValue: latestWeight
        ? `${latestWeight.weightKg.toFixed(1)} kg (${weightDelta > 0 ? `+${weightDelta}` : weightDelta} kg)`
        : 'No weigh-ins yet',
      icon: Scale,
    },
    {
      id: 'habits',
      title: 'Habit Tracker',
      kicker: 'Daily Rituals & Streaks',
      description:
        '7-day consistency grid, streak freeze tokens, custom notes & tags, local reminders, and daily streak tracking.',
      metricLabel: 'Completed today',
      metricValue: `${habitsDoneToday}/${habits.length} · ${topStreak}d top streak`,
      icon: Flame,
    },
  ];

  return (
    <div data-theme="light" className="h-full overflow-y-auto overflow-x-hidden px-5 py-7 sm:px-9 sm:py-9 bg-transparent text-zinc-950">
      <AnimatedContent
        trigger="mount"
        distance={16}
        duration={0.45}
        stagger={0.055}
        scale={0.99}
        className="max-w-6xl mx-auto space-y-6"
      >
        {/* Top Greeting Bar */}
        <header className="glass-board rounded-3xl px-6 py-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-zinc-950">
              {user
                ? `Welcome back, ${user.displayName?.split(' ')[0] || 'Maker'}`
                : 'Maloxie Forge Overview'}
            </h1>
            <p className="text-sm text-zinc-600">
              Study, nutrition, strength, body composition, and daily rituals synced in one glass workspace.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            {user ? (
              <div className="glass-board-inset flex items-center gap-2.5 px-4 py-2 rounded-2xl text-xs">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span className="text-zinc-950 font-semibold">Cloud Sync Active</span>
                <span className="text-zinc-400">·</span>
                <span className="text-zinc-600 truncate max-w-[180px]">{user.email}</span>
              </div>
            ) : (
              <ForgeButton
                size="md"
                disabled={authLoading}
                tint="#09090b"
                opacity={0.94}
                onClick={onSignIn}
                className="text-white font-semibold text-xs whitespace-nowrap shrink-0"
              >
                <span>Sign in with Google</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </ForgeButton>
            )}
          </div>
        </header>

        {/* Hero Bento Row: Monochrome Glass Momentum Spotlight + Today Agenda Glass Board */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          <div className="lg:col-span-8 glass-board-home-accent rounded-3xl p-6 sm:p-7 text-white flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
            <div className="space-y-4 flex-1 min-w-0">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-xl bg-white/10 border border-white/15 text-xs text-zinc-200 font-medium">
                <TrendingUp className="w-3.5 h-3.5 text-white" />
                <span>Daily Workspace Momentum</span>
              </div>

              <div className="space-y-1.5">
                <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-white leading-tight">
                  Your workspace is at {dailyMomentumPct}% capacity today.
                </h2>
                <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed max-w-lg">
                  Combined progress across your daily study goal, habit check-ins, and planned macro intake.
                </p>
              </div>

              <div className="grid grid-cols-3 gap-2.5 pt-1">
                <div className="rounded-2xl bg-white/10 border border-white/15 px-3.5 py-2.5 backdrop-blur-md">
                  <div className="font-mono-num text-lg font-bold text-white">
                    {(todayStudyMinutes / 60).toFixed(1)}h
                  </div>
                  <div className="text-[11px] text-zinc-300">Study Focus</div>
                </div>
                <div className="rounded-2xl bg-white/10 border border-white/15 px-3.5 py-2.5 backdrop-blur-md">
                  <div className="font-mono-num text-lg font-bold text-white">
                    {habitsDoneToday}/{habits.length}
                  </div>
                  <div className="text-[11px] text-zinc-300">Habits Done</div>
                </div>
                <div className="rounded-2xl bg-white/10 border border-white/15 px-3.5 py-2.5 backdrop-blur-md">
                  <div className="font-mono-num text-lg font-bold text-white">{todayKcal}</div>
                  <div className="text-[11px] text-zinc-300">Planned kcal</div>
                </div>
              </div>

              <div className="pt-1 flex flex-wrap items-center gap-2.5">
                <ForgeButton
                  size="sm"
                  tint="#ffffff"
                  opacity={0.94}
                  onClick={() => onOpenTool('ai')}
                  className="text-zinc-950 font-semibold text-xs whitespace-nowrap"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Ask Maloxie AI</span>
                </ForgeButton>
                <ForgeButton
                  size="sm"
                  tint="#27272a"
                  opacity={0.9}
                  onClick={() => onOpenTool('planner')}
                  className="text-white font-semibold text-xs whitespace-nowrap"
                >
                  <span>Open Study Planner</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </ForgeButton>
              </div>
            </div>

            {/* Radial Progress Gauge */}
            <div className="relative w-36 h-36 sm:w-40 sm:h-40 rounded-3xl bg-white/8 border border-white/15 backdrop-blur-xl flex items-center justify-center shrink-0 self-center">
              <svg className="w-32 h-32 -rotate-90" viewBox="0 0 120 120" aria-hidden="true">
                <circle
                  cx="60"
                  cy="60"
                  r={ringRadius}
                  fill="none"
                  stroke="rgba(255,255,255,0.14)"
                  strokeWidth="9"
                />
                <circle
                  cx="60"
                  cy="60"
                  r={ringRadius}
                  fill="none"
                  stroke="#ffffff"
                  strokeWidth="9"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringOffset}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="font-mono-num text-2xl font-bold text-white">{dailyMomentumPct}%</span>
                <span className="text-[11px] text-zinc-300">Daily Pace</span>
              </div>
            </div>
          </div>

          {/* Right: Today Agenda Mini Glass Board */}
          <div className="lg:col-span-4 glass-board rounded-3xl p-6 flex flex-col justify-between gap-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-baseline gap-2.5">
                <span className="font-display text-4xl font-bold tracking-tight text-zinc-950 tabular-nums">
                  {dayNumber}
                </span>
                <div>
                  <div className="text-sm font-semibold text-zinc-950">{weekdayLabel}</div>
                  <div className="text-xs text-zinc-500">{monthLabel}</div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onOpenTool('planner')}
                className="w-9 h-9 rounded-xl glass-board-inset flex items-center justify-center text-zinc-700 hover:text-zinc-950 transition"
                aria-label="Open calendar schedule"
              >
                <Calendar className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2">
              {todayBlocks.length > 0 ? (
                todayBlocks.map((blk) => (
                  <button
                    key={blk.id}
                    type="button"
                    onClick={() => onOpenTool('planner')}
                    className="w-full text-left glass-board-inset rounded-2xl px-3.5 py-2.5 hover:bg-white/75 transition flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-zinc-950 truncate">{blk.title}</div>
                      <div className="text-[11px] font-mono-num text-zinc-500">
                        {blk.startTime} – {blk.endTime}
                      </div>
                    </div>
                    <ArrowRight className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                  </button>
                ))
              ) : openTasksPreview.length > 0 ? (
                openTasksPreview.map((task) => (
                  <button
                    key={task.id}
                    type="button"
                    onClick={() => onOpenTool('planner')}
                    className="w-full text-left glass-board-inset rounded-2xl px-3.5 py-2.5 hover:bg-white/75 transition flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-zinc-950 truncate">{task.title}</div>
                      <div className="text-[11px] text-zinc-500 capitalize">{task.priority} priority</div>
                    </div>
                    <ArrowRight className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                  </button>
                ))
              ) : (
                <div className="glass-board-inset rounded-2xl px-3.5 py-4 text-xs text-zinc-500">
                  No scheduled study blocks yet for today.
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Cross-Module Glass KPI Strip */}
        <AnimatedContent
          trigger="mount"
          distance={16}
          duration={0.46}
          delay={0.08}
          stagger={0.045}
          scale={0.985}
          className="grid grid-cols-2 lg:grid-cols-4 gap-4"
        >
          <button
            type="button"
            onClick={() => onOpenTool('planner')}
            className="text-left glass-board glass-lift rounded-3xl p-5 flex flex-col justify-between gap-4"
          >
            <div className="flex items-start justify-between gap-2">
              <span className="text-xs font-medium text-zinc-500">Study Focus</span>
              <span className="w-8 h-8 rounded-xl glass-board-inset flex items-center justify-center text-zinc-900 shrink-0">
                <BookOpen className="w-4 h-4" />
              </span>
            </div>
            <div className="text-3xl font-bold font-mono-num text-zinc-950 tracking-tight">
              {(todayStudyMinutes / 60).toFixed(1)}h
            </div>
            <div className="text-xs text-zinc-600 tabular-nums">
              Goal {studyState.dailyStudyGoalHours}h · {openTasksCount} open tasks
            </div>
          </button>

          <button
            type="button"
            onClick={() => onOpenTool('meals')}
            className="text-left glass-board glass-lift rounded-3xl p-5 flex flex-col justify-between gap-4"
          >
            <div className="flex items-start justify-between gap-2">
              <span className="text-xs font-medium text-zinc-500">Daily Nutrition</span>
              <span className="w-8 h-8 rounded-xl glass-board-inset flex items-center justify-center text-zinc-900 shrink-0">
                <Utensils className="w-4 h-4" />
              </span>
            </div>
            <div className="text-3xl font-bold font-mono-num text-zinc-950 tracking-tight">
              {todayKcal} kcal
            </div>
            <div className="text-xs text-zinc-600 tabular-nums">
              Target {mealState.targets.calories} · {mealState.targets.protein}g P
            </div>
          </button>

          <button
            type="button"
            onClick={() => onOpenTool('body')}
            className="text-left glass-board-home-accent glass-lift rounded-3xl p-5 flex flex-col justify-between gap-4 text-white"
          >
            <div className="flex items-start justify-between gap-2">
              <span className="text-xs font-medium text-zinc-300">Body Progress</span>
              <span className="w-8 h-8 rounded-xl bg-white/12 border border-white/20 flex items-center justify-center text-white shrink-0">
                <Scale className="w-4 h-4" />
              </span>
            </div>
            <div className="text-3xl font-bold font-mono-num text-white tracking-tight">
              {latestWeight ? `${latestWeight.weightKg.toFixed(1)} kg` : '—'}
            </div>
            <div className="text-xs text-zinc-300 tabular-nums">
              {targetWeightKg
                ? `Delta ${weightDelta > 0 ? `+${weightDelta}` : weightDelta} kg · Goal ${targetWeightKg} kg`
                : `${weightLogs.length} check-ins logged`}
            </div>
          </button>

          <button
            type="button"
            onClick={() => onOpenTool('habits')}
            className="text-left glass-board glass-lift rounded-3xl p-5 flex flex-col justify-between gap-4"
          >
            <div className="flex items-start justify-between gap-2">
              <span className="text-xs font-medium text-zinc-500">Habits &amp; Training</span>
              <span className="w-8 h-8 rounded-xl glass-board-inset flex items-center justify-center text-zinc-900 shrink-0">
                <Flame className="w-4 h-4" />
              </span>
            </div>
            <div className="text-3xl font-bold font-mono-num text-zinc-950 tracking-tight">
              {habitsDoneToday}/{habits.length}
            </div>
            <div className="text-xs text-zinc-600 tabular-nums">
              {workouts.length} workouts · {topStreak}d top streak
            </div>
          </button>
        </AnimatedContent>

        {/* Five Suite Launch Glass Boards */}
        <AnimatedContent
          trigger="mount"
          distance={18}
          duration={0.48}
          delay={0.14}
          stagger={0.05}
          scale={0.985}
          className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5"
        >
          {modules.map((mod) => {
            const Icon = mod.icon;
            return (
              <button
                key={mod.id}
                type="button"
                onClick={() => onOpenTool(mod.id)}
                className="group text-left glass-board glass-lift rounded-3xl p-6 flex flex-col gap-3.5 focus-visible:outline-2 focus-visible:outline-zinc-950"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-zinc-950 text-white shadow-sm flex items-center justify-center shrink-0">
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className="text-xs text-zinc-500 truncate">{mod.kicker}</span>
                </div>

                <div>
                  <h2 className="text-xl font-semibold text-zinc-950">{mod.title}</h2>
                  <p className="mt-1.5 text-sm text-zinc-600 leading-relaxed">{mod.description}</p>
                </div>

                <div className="mt-auto pt-4 border-t border-zinc-950/10 flex items-center justify-between gap-2 text-xs">
                  <div>
                    <div className="text-zinc-500">{mod.metricLabel}</div>
                    <div className="font-mono-num text-zinc-950 font-semibold mt-0.5">{mod.metricValue}</div>
                  </div>
                  <span className="inline-flex items-center gap-1 font-semibold text-zinc-950 whitespace-nowrap shrink-0 group-hover:translate-x-0.5 transition-transform">
                    Open
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </button>
            );
          })}
        </AnimatedContent>
      </AnimatedContent>
    </div>
  );
}
