import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Dumbbell,
  Flame,
  Layers,
  Scale,
  Send,
  Sparkles,
  Utensils,
} from 'lucide-react';
import Strands from '@/components/Strands';
import AnimatedContent from '@/components/AnimatedContent';
import { ForgeButton } from './ForgeButton';
import type {
  HabitItem,
  MealPlannerState,
  StudyPlannerState,
  ToolId,
  WorkoutTemplateItem,
} from '../types/forge';
import {
  askMaloxieAi,
  computeWorkspaceDiagnostics,
  type MaloxieAction,
  type MaloxieResponse,
  type MaloxieScope,
  type MaloxieWorkspaceSnapshot,
} from '../lib/maloxieAi';

interface MaloxieAIViewProps {
  initialScope?: MaloxieScope;
  snapshot: MaloxieWorkspaceSnapshot;
  onOpenTool: (tool: ToolId) => void;
  onUpdateStudy: (next: StudyPlannerState) => void;
  onUpdateMeal: (next: MealPlannerState) => void;
  onSaveWorkoutTemplate: (template: WorkoutTemplateItem) => void;
  onCreateHabit: (habit: HabitItem) => void;
  onToggleDeloadWeek: (active: boolean) => void;
}

const SCOPE_OPTIONS: { id: MaloxieScope; label: string; icon: typeof Layers }[] = [
  { id: 'all', label: 'All Workspace', icon: Layers },
  { id: 'planner', label: 'Study', icon: BookOpen },
  { id: 'meals', label: 'Meals', icon: Utensils },
  { id: 'workout', label: 'Workout', icon: Dumbbell },
  { id: 'body', label: 'Body', icon: Scale },
  { id: 'habits', label: 'Habits', icon: Flame },
];

const QUICK_PROMPTS: Record<MaloxieScope, string[]> = {
  all: [
    'Give me my unified daily briefing',
    'Where is my biggest bottleneck today?',
    'Coordinate nutrition and training for today',
  ],
  planner: [
    'Build a 90 min active-recall study sprint',
    'Which exam needs the most attention right now?',
    'How should I allocate today’s focus blocks?',
  ],
  meals: [
    'Create a high-protein dinner to close today’s gap',
    'Design a high-protein breakfast for tomorrow',
    'How are my macros and grocery budget pacing?',
  ],
  workout: [
    'Generate my next progressive-overload template',
    'Build a Push split calibrated to my PRs',
    'Should I deload or push heavier this week?',
  ],
  body: [
    'Analyze my weight loss & recomposition pace',
    'Estimate weeks remaining to my target weight',
    'How do my waist measurements compare to weight?',
  ],
  habits: [
    'Audit my 7-day habit streaks & freeze risk',
    'Suggest a cue-stacked habit to round out my routine',
    'Which rituals need attention before tonight?',
  ],
};

const SCOPE_TO_TOOL: Record<Exclude<MaloxieScope, 'all'>, ToolId> = {
  planner: 'planner',
  meals: 'meals',
  workout: 'workout',
  body: 'body',
  habits: 'habits',
};

export function MaloxieAIView({
  initialScope = 'all',
  snapshot,
  onOpenTool,
  onUpdateStudy,
  onUpdateMeal,
  onSaveWorkoutTemplate,
  onCreateHabit,
  onToggleDeloadWeek,
}: MaloxieAIViewProps) {
  const [scope, setScope] = useState<MaloxieScope>(initialScope);
  const [promptInput, setPromptInput] = useState('');
  const [pulseOrb, setPulseOrb] = useState(false);
  const [appliedActionIds, setAppliedActionIds] = useState<Record<string, string>>({});

  useEffect(() => {
    setScope(initialScope);
  }, [initialScope]);

  const diagnostics = useMemo(() => computeWorkspaceDiagnostics(snapshot), [snapshot]);

  const [history, setHistory] = useState<MaloxieResponse[]>(() => [
    askMaloxieAi('Give me my unified daily briefing', initialScope, snapshot),
  ]);

  // Refresh baseline briefing whenever scope changes
  const selectScope = (nextScope: MaloxieScope) => {
    setScope(nextScope);
    setPulseOrb(true);
    window.setTimeout(() => setPulseOrb(false), 1100);
    const defaultPrompt = QUICK_PROMPTS[nextScope][0];
    const nextResp = askMaloxieAi(defaultPrompt, nextScope, snapshot);
    setHistory((prev) => [nextResp, ...prev.slice(0, 5)]);
  };

  const runPrompt = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    setPulseOrb(true);
    window.setTimeout(() => setPulseOrb(false), 1400);
    const resp = askMaloxieAi(trimmed, scope, snapshot);
    setHistory((prev) => [resp, ...prev.slice(0, 7)]);
    setPromptInput('');
  };

  const applyAction = (responseId: string, action: MaloxieAction) => {
    if (action.kind === 'study_sprint') {
      onUpdateStudy({
        ...snapshot.studyState,
        tasks: [...action.tasks, ...snapshot.studyState.tasks],
        timeBlocks: [...snapshot.studyState.timeBlocks, action.timeBlock].sort((a, b) =>
          a.startTime.localeCompare(b.startTime),
        ),
      });
      setAppliedActionIds((prev) => ({
        ...prev,
        [responseId]: 'Added 3 tasks and scheduled time block in Study Planner.',
      }));
      return;
    }

    if (action.kind === 'meal_recipe') {
      const existingDay = snapshot.mealState.daysMap[action.assignDate] || {};
      onUpdateMeal({
        ...snapshot.mealState,
        customRecipes: [action.recipe, ...snapshot.mealState.customRecipes],
        favoriteIds: [action.recipe.id, ...snapshot.mealState.favoriteIds],
        daysMap: {
          ...snapshot.mealState.daysMap,
          [action.assignDate]: {
            ...existingDay,
            [action.slot]: action.recipe.id,
          },
        },
      });
      setAppliedActionIds((prev) => ({
        ...prev,
        [responseId]: `Saved "${action.recipe.title}" and assigned to today's ${action.slot}.`,
      }));
      return;
    }

    if (action.kind === 'workout_template') {
      onSaveWorkoutTemplate(action.template);
      setAppliedActionIds((prev) => ({
        ...prev,
        [responseId]: `Saved "${action.template.name}" to your Workout Log templates.`,
      }));
      return;
    }

    if (action.kind === 'create_habit') {
      onCreateHabit(action.habit);
      setAppliedActionIds((prev) => ({
        ...prev,
        [responseId]: `Added "${action.habit.name}" to Habit Tracker.`,
      }));
      return;
    }

    if (action.kind === 'toggle_deload') {
      onToggleDeloadWeek(action.nextDeload);
      setAppliedActionIds((prev) => ({
        ...prev,
        [responseId]: action.nextDeload
          ? 'Enabled Deload Week across training.'
          : 'Restored Standard Overload mode.',
      }));
    }
  };

  return (
    <div data-theme="light" className="h-full overflow-y-auto overflow-x-hidden px-5 py-7 sm:px-9 sm:py-9 bg-transparent text-zinc-950">
      <AnimatedContent
        trigger="mount"
        distance={16}
        duration={0.45}
        stagger={0.05}
        scale={0.99}
        className="max-w-6xl mx-auto space-y-6"
      >
        {/* Hero Glass Card with Strands Orb */}
        <header className="glass-board rounded-3xl p-6 sm:p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-4 flex-1 min-w-0">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-xl bg-zinc-950 text-white text-xs font-medium">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Maloxie AI · Built-In Data Intelligence</span>
            </div>

            <div className="space-y-1.5">
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-zinc-950">
                Unified Workspace Intelligence
              </h1>
              <p className="text-sm text-zinc-600 max-w-2xl leading-relaxed">
                One built-in assistant analyzing your live study blocks, macro deficits, strength PRs, body composition
                trends, and habit streaks — zero external API keys required.
              </p>
            </div>

            {/* Scope Selector */}
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              {SCOPE_OPTIONS.map((opt) => {
                const Icon = opt.icon;
                const active = scope === opt.id;
                return (
                  <ForgeButton
                    key={opt.id}
                    size="xs"
                    radius={12}
                    tint={active ? '#09090b' : '#ffffff'}
                    opacity={active ? 0.94 : 0.85}
                    onClick={() => selectScope(opt.id)}
                    className={`text-xs font-semibold whitespace-nowrap shrink-0 ${
                      active ? 'text-white' : 'text-zinc-700 hover:text-zinc-950'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span>{opt.label}</span>
                  </ForgeButton>
                );
              })}
            </div>
          </div>

          {/* React Bits Strands Glass Orb */}
          <div className="relative w-44 h-44 sm:w-48 sm:h-48 rounded-3xl glass-board-home-accent flex items-center justify-center shrink-0 self-center overflow-hidden">
            <Strands
              colors={['#f4f4f5', '#d4d4d8', '#a1a1aa', '#ffffff', '#71717a', '#3f3f46', '#18181b']}
              count={3}
              speed={0.85}
              amplitude={1.05}
              waviness={1.1}
              thickness={1.05}
              glow={1.15}
              saturation={0.2}
              intensity={1.1}
              glass
              glassSize={1.04}
              refraction={1.05}
              dispersion={0.85}
              rim={1.15}
              energy={pulseOrb ? 0.95 : 0.62}
              listening={pulseOrb}
              interactive
              clickPulse
              lightMode={false}
              className="w-full h-full cursor-pointer"
            />
            <span className="pointer-events-none absolute bottom-2.5 inset-x-0 text-center text-[10px] font-mono-num uppercase tracking-widest text-zinc-300/85">
              Maloxie Core
            </span>
          </div>
        </header>

        {/* Live Telemetry Strip (strictly computed from user workspace data) */}
        <section className="grid grid-cols-2 lg:grid-cols-5 gap-3.5">
          <div className="glass-board rounded-2xl p-4 space-y-1">
            <div className="text-[11px] font-medium text-zinc-500">Study Focus</div>
            <div className="font-mono-num text-xl font-bold text-zinc-950">
              {(diagnostics.study.todayMinutes / 60).toFixed(1)}h / {snapshot.studyState.dailyStudyGoalHours}h
            </div>
            <div className="text-[11px] text-zinc-600 tabular-nums">
              {diagnostics.study.openTasks.length} open tasks
            </div>
          </div>

          <div className="glass-board rounded-2xl p-4 space-y-1">
            <div className="text-[11px] font-medium text-zinc-500">Nutrition Today</div>
            <div className="font-mono-num text-xl font-bold text-zinc-950">
              {diagnostics.meals.todayMacros.protein}g P
            </div>
            <div className="text-[11px] text-zinc-600 tabular-nums">
              {diagnostics.meals.todayMacros.calories} / {snapshot.mealState.targets.calories} kcal
            </div>
          </div>

          <div className="glass-board rounded-2xl p-4 space-y-1">
            <div className="text-[11px] font-medium text-zinc-500">Training Balance</div>
            <div className="font-mono-num text-xl font-bold text-zinc-950">
              {diagnostics.workout.recommendedSplit} Next
            </div>
            <div className="text-[11px] text-zinc-600 tabular-nums">
              Focus: {diagnostics.workout.undertrainedGroup}
            </div>
          </div>

          <div className="glass-board rounded-2xl p-4 space-y-1">
            <div className="text-[11px] font-medium text-zinc-500">Body Trend</div>
            <div className="font-mono-num text-xl font-bold text-zinc-950">
              {diagnostics.body.latestWeight ? `${diagnostics.body.latestWeight.weightKg.toFixed(1)} kg` : '—'}
            </div>
            <div className="text-[11px] text-zinc-600 tabular-nums">
              {diagnostics.body.weeklyRateKg > 0 ? '+' : ''}
              {diagnostics.body.weeklyRateKg} kg/wk
            </div>
          </div>

          <div className="glass-board rounded-2xl p-4 space-y-1 col-span-2 lg:col-span-1">
            <div className="text-[11px] font-medium text-zinc-500">Habit Consistency</div>
            <div className="font-mono-num text-xl font-bold text-zinc-950">
              {diagnostics.habits.doneToday}/{diagnostics.habits.total} Today
            </div>
            <div className="text-[11px] text-zinc-600 tabular-nums">
              {diagnostics.habits.consistency7DayPct}% 7-day rate
            </div>
          </div>
        </section>

        {/* Unified Prompt Bar + Quick Prompts */}
        <section className="glass-board rounded-3xl p-5 space-y-3.5">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              runPrompt(promptInput);
            }}
            className="flex flex-col sm:flex-row gap-2.5"
          >
            <input
              type="text"
              value={promptInput}
              onChange={(e) => setPromptInput(e.target.value)}
              placeholder={`Ask Maloxie AI about ${
                scope === 'all' ? 'your workspace, macros, study sprint, lifts, or streaks' : scope
              }...`}
              className="flex-1 min-w-0 px-4 py-2.5 rounded-2xl bg-white/80 border border-zinc-200 text-sm text-zinc-950 placeholder:text-zinc-500 focus:outline-none focus:border-zinc-950"
            />
            <ForgeButton
              type="submit"
              size="md"
              tint="#09090b"
              opacity={0.94}
              className="text-white text-xs font-semibold whitespace-nowrap shrink-0"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Ask Maloxie AI</span>
            </ForgeButton>
          </form>

          <div className="flex flex-wrap items-center gap-2">
            {QUICK_PROMPTS[scope].map((qp) => (
              <button
                key={qp}
                type="button"
                onClick={() => runPrompt(qp)}
                className="px-3 py-1.5 rounded-xl glass-board-inset text-xs font-medium text-zinc-700 hover:text-zinc-950 hover:bg-white/90 transition text-left"
              >
                {qp}
              </button>
            ))}
          </div>
        </section>

        {/* Grounded Response Stack */}
        <section className="space-y-4">
          {history.map((resp, idx) => {
            const appliedMessage = appliedActionIds[resp.id];
            const targetTool = resp.scope !== 'all' ? SCOPE_TO_TOOL[resp.scope] : null;
            return (
              <article
                key={resp.id}
                className={`rounded-3xl p-6 space-y-5 ${
                  idx === 0 ? 'glass-board-home-accent text-white' : 'glass-board text-zinc-950'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div
                      className={`text-xs font-medium ${idx === 0 ? 'text-zinc-300' : 'text-zinc-500'}`}
                    >
                      Maloxie AI · {resp.scope === 'all' ? 'Workspace Overview' : resp.scope.toUpperCase()} · “
                      {resp.query}”
                    </div>
                    <h2
                      className={`text-lg sm:text-xl font-bold tracking-tight ${
                        idx === 0 ? 'text-white' : 'text-zinc-950'
                      }`}
                    >
                      {resp.headline}
                    </h2>
                  </div>

                  {targetTool && (
                    <ForgeButton
                      size="xs"
                      tint={idx === 0 ? '#ffffff' : '#09090b'}
                      opacity={0.94}
                      onClick={() => onOpenTool(targetTool)}
                      className={`text-xs font-semibold whitespace-nowrap shrink-0 ${
                        idx === 0 ? 'text-zinc-950' : 'text-white'
                      }`}
                    >
                      <span>Open Module</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </ForgeButton>
                  )}
                </div>

                <p
                  className={`text-sm leading-relaxed ${
                    idx === 0 ? 'text-zinc-200' : 'text-zinc-700'
                  }`}
                >
                  {resp.summary}
                </p>

                {/* Metrics Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {resp.metrics.map((m) => (
                    <div
                      key={m.label}
                      className={`rounded-2xl p-3.5 ${
                        idx === 0
                          ? 'bg-white/10 border border-white/15 backdrop-blur-md'
                          : 'glass-board-inset'
                      }`}
                    >
                      <div className={`text-[11px] ${idx === 0 ? 'text-zinc-300' : 'text-zinc-500'}`}>
                        {m.label}
                      </div>
                      <div
                        className={`font-mono-num text-base font-bold mt-0.5 ${
                          idx === 0 ? 'text-white' : 'text-zinc-950'
                        }`}
                      >
                        {m.value}
                      </div>
                      <div className={`text-[11px] mt-0.5 ${idx === 0 ? 'text-zinc-400' : 'text-zinc-600'}`}>
                        {m.detail}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Recommendations */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {resp.recommendations.map((rec, i) => (
                    <div
                      key={i}
                      className={`rounded-2xl p-4 space-y-1 ${
                        idx === 0
                          ? 'bg-white/8 border border-white/12'
                          : 'glass-board-inset'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`text-sm font-semibold ${
                            idx === 0 ? 'text-white' : 'text-zinc-950'
                          }`}
                        >
                          {rec.title}
                        </span>
                        <span
                          className={`text-[11px] font-mono-num shrink-0 ${
                            idx === 0 ? 'text-zinc-300' : 'text-zinc-500'
                          }`}
                        >
                          {rec.tag}
                        </span>
                      </div>
                      <p
                        className={`text-xs leading-relaxed ${
                          idx === 0 ? 'text-zinc-300' : 'text-zinc-600'
                        }`}
                      >
                        {rec.detail}
                      </p>
                    </div>
                  ))}
                </div>

                {/* Executable Action */}
                {resp.action && (
                  <div
                    className={`pt-4 border-t flex flex-wrap items-center justify-between gap-3 ${
                      idx === 0 ? 'border-white/15' : 'border-zinc-200'
                    }`}
                  >
                    {appliedMessage ? (
                      <div className="flex items-center gap-2 text-xs font-medium text-emerald-400">
                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                        <span className={idx === 0 ? 'text-emerald-300' : 'text-emerald-700'}>
                          {appliedMessage}
                        </span>
                      </div>
                    ) : (
                      <ForgeButton
                        size="sm"
                        tint={idx === 0 ? '#ffffff' : '#09090b'}
                        opacity={0.95}
                        onClick={() => applyAction(resp.id, resp.action!)}
                        className={`text-xs font-semibold whitespace-nowrap shrink-0 ${
                          idx === 0 ? 'text-zinc-950' : 'text-white'
                        }`}
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>{resp.action.label}</span>
                      </ForgeButton>
                    )}

                    {appliedMessage && (
                      <ForgeButton
                        size="xs"
                        tint={idx === 0 ? '#ffffff' : '#09090b'}
                        opacity={0.92}
                        onClick={() => {
                          if (resp.action?.kind === 'study_sprint') onOpenTool('planner');
                          else if (resp.action?.kind === 'meal_recipe') onOpenTool('meals');
                          else if (resp.action?.kind === 'workout_template') onOpenTool('workout');
                          else if (resp.action?.kind === 'create_habit') onOpenTool('habits');
                          else onOpenTool('body');
                        }}
                        className={`text-xs font-semibold whitespace-nowrap shrink-0 ${
                          idx === 0 ? 'text-zinc-950' : 'text-white'
                        }`}
                      >
                        <span>View Updated Tool</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </ForgeButton>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </section>
      </AnimatedContent>
    </div>
  );
}
