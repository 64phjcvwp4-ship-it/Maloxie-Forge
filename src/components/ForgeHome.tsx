import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Dumbbell,
  Flame,
  Scale,
  Sparkles,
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
      id: 'planner',
      title: 'Study Planner',
      kicker: 'Monochrome Academic Studio',
      description:
        'Time-blocked daily schedules, Pomodoro focus sessions, weighted grade ledger, exams, and printable sheets.',
      metricLabel: 'Today focus / open tasks',
      metricValue: `${(todayStudyMinutes / 60).toFixed(1)}h · ${openTasksCount} tasks`,
      icon: BookOpen,
    },
    {
      id: 'meals',
      title: 'Meal Planner',
      kicker: 'Culinary & Macro Kitchen',
      description:
        'Multi-week meal calendar, curated recipe library, household-scaled grocery list, macro targets, and prep workflow.',
      metricLabel: 'Planned today / target',
      metricValue: `${todayKcal} / ${mealState.targets.calories} kcal`,
      icon: Utensils,
    },
    {
      id: 'workout',
      title: 'Workout Log',
      kicker: 'Strength & Crystal Ball AI',
      description:
        'Progressive overload set logger, live rest timer, auto-detected PRs & e1RM, deload toggles, and AI coaching.',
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
        '7-day consistency grid, streak freeze tokens, custom notes & tags, local reminders, and AI habit coaching.',
      metricLabel: 'Completed today',
      metricValue: `${habitsDoneToday}/${habits.length} · ${topStreak}d top streak`,
      icon: Flame,
    },
  ];

  return (
    <div className="h-full overflow-y-auto px-5 py-8 sm:px-10 sm:py-11 bg-[#09090b] text-[#fafafa]">
      <div className="max-w-6xl mx-auto space-y-9">
        {/* Hero */}
        <section className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6 pb-7 border-b border-white/[0.11]">
          <div className="max-w-2xl space-y-3">
            <div className="inline-flex items-center gap-2 text-xs font-medium text-[#d4d4d8]">
              <Sparkles className="w-3.5 h-3.5 text-white" />
              <span>Unified Personal Operating System</span>
            </div>
            <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-white leading-[1.08]">
              {user ? `Welcome back, ${user.displayName?.split(' ')[0] || 'Maker'}.` : 'All five Maloxie workspaces, forged under one roof.'}
            </h1>
            <p className="text-sm sm:text-base text-[#a1a1aa] leading-relaxed">
              Study, nutrition, strength training, body metrics, and daily habits share one sign-in, live cloud sync, and Gemini-powered planning across your entire day.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            {user ? (
              <div className="flex items-center gap-2.5 px-4 py-2.5 rounded-xl bg-[#111113] border border-white/[0.14] text-sm">
                <CheckCircle2 className="w-4 h-4 text-white shrink-0" />
                <span className="text-white font-medium">Cloud Sync Active</span>
                <span className="text-[#a1a1aa]">·</span>
                <span className="text-[#a1a1aa] truncate max-w-[180px]">{user.email}</span>
              </div>
            ) : (
              <button
                type="button"
                disabled={authLoading}
                onClick={onSignIn}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white text-[#09090b] font-semibold text-sm hover:bg-zinc-200 transition whitespace-nowrap shrink-0"
              >
                <span>Sign in once with Google</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </section>

        {/* Cross-Module Daily Snapshot Strip */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <div className="forge-surface rounded-2xl p-4">
            <div className="text-xs text-[#a1a1aa]">Study Focus Today</div>
            <div className="mt-1.5 text-2xl font-semibold font-mono-num text-white">
              {(todayStudyMinutes / 60).toFixed(1)}h
            </div>
            <div className="mt-1 text-xs text-[#a1a1aa] tabular-nums">
              Goal {studyState.dailyStudyGoalHours}h · {openTasksCount} open tasks
            </div>
          </div>

          <div className="forge-surface rounded-2xl p-4">
            <div className="text-xs text-[#a1a1aa]">Daily Nutrition Plan</div>
            <div className="mt-1.5 text-2xl font-semibold font-mono-num text-white">
              {todayKcal} kcal
            </div>
            <div className="mt-1 text-xs text-[#a1a1aa] tabular-nums">
              Target {mealState.targets.calories} kcal · {mealState.targets.protein}g P
            </div>
          </div>

          <div className="forge-surface rounded-2xl p-4">
            <div className="text-xs text-[#a1a1aa]">Body Weight Progress</div>
            <div className="mt-1.5 text-2xl font-semibold font-mono-num text-white">
              {latestWeight ? `${latestWeight.weightKg.toFixed(1)} kg` : '—'}
            </div>
            <div className="mt-1 text-xs text-[#a1a1aa] tabular-nums">
              {targetWeightKg ? `Target ${targetWeightKg} kg` : `${weightLogs.length} check-ins`}
            </div>
          </div>

          <div className="forge-surface rounded-2xl p-4">
            <div className="text-xs text-[#a1a1aa]">Habits &amp; Training</div>
            <div className="mt-1.5 text-2xl font-semibold font-mono-num text-white">
              {habitsDoneToday}/{habits.length} done
            </div>
            <div className="mt-1 text-xs text-[#a1a1aa] tabular-nums">
              {workouts.length} workouts · {topStreak}d streak
            </div>
          </div>
        </section>

        {/* Five Suite Launch Cards */}
        <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {modules.map((mod) => {
            const Icon = mod.icon;
            return (
              <button
                key={mod.id}
                type="button"
                onClick={() => onOpenTool(mod.id)}
                className="group text-left forge-surface rounded-2xl p-6 flex flex-col gap-3 hover:bg-[#18181b] hover:border-white/30 transition-all duration-150 focus-visible:outline-2 focus-visible:outline-white"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="w-11 h-11 rounded-xl bg-white text-[#09090b] flex items-center justify-center shrink-0">
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className="text-xs text-[#a1a1aa] truncate">{mod.kicker}</span>
                </div>

                <div>
                  <h2 className="text-xl font-semibold text-white">{mod.title}</h2>
                  <p className="mt-1.5 text-sm text-[#a1a1aa] leading-relaxed">{mod.description}</p>
                </div>

                <div className="mt-auto pt-4 border-t border-white/[0.08] flex items-center justify-between gap-2 text-xs">
                  <div>
                    <div className="text-[#a1a1aa]">{mod.metricLabel}</div>
                    <div className="font-mono-num text-white font-medium mt-0.5">{mod.metricValue}</div>
                  </div>
                  <span className="inline-flex items-center gap-1 font-semibold text-white whitespace-nowrap shrink-0 group-hover:translate-x-0.5 transition-transform">
                    Open
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </button>
            );
          })}
        </section>
      </div>
    </div>
  );
}
