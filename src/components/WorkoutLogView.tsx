import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  Award,
  Check,
  Clock,
  Dumbbell,
  Flame,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Sparkles,
  Target,
  Trash2,
  Trophy,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type {
  MuscleGroup,
  PersonalRecordItem,
  TrainingGoalItem,
  WorkoutExerciseEntry,
  WorkoutLogItem,
  WorkoutSet,
  WorkoutTemplateItem,
} from '../types/forge';
import { EXERCISE_LIBRARY, formatShortDate, getTodayIso } from '../data/seedData';

interface WorkoutLogViewProps {
  preferredWeightUnit: 'kg' | 'lbs';
  onChangeWeightUnit: (unit: 'kg' | 'lbs') => void;
  activeDeloadWeek: boolean;
  onToggleDeloadWeek: (active: boolean) => void;
  workouts: WorkoutLogItem[];
  templates: WorkoutTemplateItem[];
  personalRecords: PersonalRecordItem[];
  trainingGoals: TrainingGoalItem[];
  onSaveWorkout: (workout: WorkoutLogItem) => void;
  onDeleteWorkout: (workoutId: string) => void;
  onSaveTemplate: (template: WorkoutTemplateItem) => void;
  onDeleteTemplate: (templateId: string) => void;
  onSaveGoal: (goal: TrainingGoalItem) => void;
  onAchieveGoal: (goalId: string) => void;
  onDeleteGoal: (goalId: string) => void;
}

type WorkoutTab = 'logger' | 'history' | 'templates' | 'records';

const MUSCLE_GROUPS: MuscleGroup[] = [
  'Chest',
  'Back',
  'Legs',
  'Shoulders',
  'Arms',
  'Core',
  'Full Body',
];

const DEFAULT_WARMUPS = [
  '5 min cardio ramp & joint circles',
  'Thoracic & hip mobility openers',
  '2 progressive warm-up ramp sets',
];

export function calcE1RM(weightKg: number, reps: number): number {
  if (weightKg <= 0 || reps <= 0) return 0;
  if (reps === 1) return Number(weightKg.toFixed(1));
  return Number((weightKg * (1 + reps / 30)).toFixed(1));
}

function toDisplayWeight(kg: number, unit: 'kg' | 'lbs'): number {
  if (unit === 'kg') return Number(kg.toFixed(1));
  return Number((kg * 2.20462).toFixed(1));
}

function fromDisplayWeight(val: number, unit: 'kg' | 'lbs'): number {
  if (unit === 'kg') return Number(val.toFixed(2));
  return Number((val / 2.20462).toFixed(2));
}

export function WorkoutLogView({
  preferredWeightUnit,
  onChangeWeightUnit,
  activeDeloadWeek,
  onToggleDeloadWeek,
  workouts,
  templates,
  personalRecords,
  trainingGoals,
  onSaveWorkout,
  onDeleteWorkout,
  onSaveTemplate,
  onDeleteTemplate,
  onSaveGoal,
  onAchieveGoal,
  onDeleteGoal,
}: WorkoutLogViewProps) {
  const today = getTodayIso();
  const [tab, setTab] = useState<WorkoutTab>('logger');

  // Active Session State
  const [sessionTitle, setSessionTitle] = useState('Push A — Upper Chest & Delts');
  const [sessionDate, setSessionDate] = useState(today);
  const [templateName, setTemplateName] = useState<string>('Push A — Upper Chest & Delts');
  const [energyLevel, setEnergyLevel] = useState(8);
  const [sleepHours, setSleepHours] = useState(7.5);
  const [injuryNotes, setInjuryNotes] = useState('');
  const [checkedWarmups, setCheckedWarmups] = useState<string[]>([DEFAULT_WARMUPS[0]]);
  const [exercises, setExercises] = useState<WorkoutExerciseEntry[]>(() => [
    {
      id: `wex-${Date.now()}-1`,
      name: 'Barbell Bench Press',
      muscleGroup: 'Chest',
      restSeconds: 150,
      sets: [
        { id: `ws-${Date.now()}-1`, reps: 8, weightKg: 82.5, rpe: 8, completed: false },
        { id: `ws-${Date.now()}-2`, reps: 8, weightKg: 82.5, rpe: 8.5, completed: false },
        { id: `ws-${Date.now()}-3`, reps: 6, weightKg: 85, rpe: 9, completed: false },
      ],
    },
    {
      id: `wex-${Date.now()}-2`,
      name: 'Overhead Barbell Press',
      muscleGroup: 'Shoulders',
      restSeconds: 120,
      sets: [
        { id: `ws-${Date.now()}-4`, reps: 8, weightKg: 52.5, rpe: 8, completed: false },
        { id: `ws-${Date.now()}-5`, reps: 8, weightKg: 52.5, rpe: 8.5, completed: false },
      ],
    },
  ]);

  // Add Exercise Picker
  const [newExName, setNewExName] = useState(EXERCISE_LIBRARY[0].name);
  const [customExName, setCustomExName] = useState('');
  const [newExMuscle, setNewExMuscle] = useState<MuscleGroup>('Chest');

  // Rest Timer
  const [restRemaining, setRestRemaining] = useState(0);
  const [restRunning, setRestRunning] = useState(false);
  const [restLabel, setRestLabel] = useState('Rest Timer');

  // Save Feedback
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  // Template Builder
  const [tplName, setTplName] = useState('');
  const [tplSplit, setTplSplit] = useState<WorkoutTemplateItem['splitType']>('Upper');
  const [tplDesc, setTplDesc] = useState('');

  // AI Crystal Ball Coach
  const [aiGoal, setAiGoal] = useState('Build upper-body hypertrophy and pressing strength');
  const [aiEquipment, setAiEquipment] = useState('Full gym (barbells, dumbbells, cables)');
  const [aiDaysPerWeek, setAiDaysPerWeek] = useState(4);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiResult, setAiResult] = useState<{
    templateName: string;
    splitType: string;
    coachNote: string;
    exercises: {
      name: string;
      muscleGroup: string;
      targetSets: number;
      targetReps: string;
      targetRpe: number;
      restSeconds: number;
      cue: string;
    }[];
  } | null>(null);

  // Training Goal Form
  const [goalTitle, setGoalTitle] = useState('');
  const [goalExercise, setGoalExercise] = useState('Barbell Back Squat');
  const [goalMetric, setGoalMetric] = useState<TrainingGoalItem['metricType']>('weight');
  const [goalStart, setGoalStart] = useState('100');
  const [goalTarget, setGoalTarget] = useState('120');
  const [goalDate, setGoalDate] = useState(today);

  useEffect(() => {
    if (!restRunning) return;
    const id = window.setInterval(() => {
      setRestRemaining((prev) => {
        if (prev <= 1) {
          setRestRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [restRunning]);

  const startRestTimer = (seconds: number, exerciseName: string) => {
    setRestRemaining(Math.max(15, seconds));
    setRestLabel(exerciseName);
    setRestRunning(true);
  };

  const liveMetrics = useMemo(() => {
    let totalSets = 0;
    let totalVolumeKg = 0;
    for (const ex of exercises) {
      for (const s of ex.sets) {
        if (s.completed && !s.isWarmup) {
          totalSets += 1;
          totalVolumeKg += s.reps * s.weightKg;
        }
      }
    }
    return {
      totalSets,
      totalVolumeKg: Number(totalVolumeKg.toFixed(1)),
    };
  }, [exercises]);

  const weeklyVolumeChart = useMemo(() => {
    return [...workouts]
      .slice(0, 8)
      .reverse()
      .map((w) => ({
        date: formatShortDate(w.date),
        volume: Math.round(toDisplayWeight(w.totalVolumeKg, preferredWeightUnit)),
        sets: w.totalSets,
      }));
  }, [workouts, preferredWeightUnit]);

  const loadTemplateIntoSession = (tpl: WorkoutTemplateItem) => {
    const scaleSets = activeDeloadWeek ? (n: number) => Math.max(1, Math.round(n * 0.6)) : (n: number) => n;
    setSessionTitle(tpl.name);
    setTemplateName(tpl.name);
    setExercises(
      tpl.exercises.map((ex, idx) => {
        const prevPr = personalRecords.find(
          (p) => p.exerciseName.toLowerCase() === ex.name.toLowerCase(),
        );
        const suggestedKg = prevPr
          ? Number((prevPr.bestWeightKg * (activeDeloadWeek ? 0.72 : 0.92)).toFixed(1))
          : 40;
        const count = scaleSets(ex.targetSets);
        const parsedReps = parseInt(ex.targetReps, 10) || 8;
        return {
          id: `wex-${Date.now()}-${idx}`,
          name: ex.name,
          muscleGroup: ex.muscleGroup,
          restSeconds: ex.restSeconds || 120,
          sets: Array.from({ length: count }, (_, sIdx) => ({
            id: `ws-${Date.now()}-${idx}-${sIdx}`,
            reps: parsedReps,
            weightKg: suggestedKg,
            rpe: activeDeloadWeek ? 6.5 : 8,
            completed: false,
          })),
        };
      }),
    );
    setTab('logger');
  };

  const handleAddExercise = () => {
    const chosenName = customExName.trim() || newExName;
    if (!chosenName) return;
    const libMatch = EXERCISE_LIBRARY.find((e) => e.name === chosenName);
    setExercises((prev) => [
      ...prev,
      {
        id: `wex-${Date.now()}`,
        name: chosenName,
        muscleGroup: libMatch?.muscleGroup || newExMuscle,
        restSeconds: 120,
        sets: [
          { id: `ws-${Date.now()}-1`, reps: 8, weightKg: 40, rpe: activeDeloadWeek ? 6.5 : 8, completed: false },
          { id: `ws-${Date.now()}-2`, reps: 8, weightKg: 40, rpe: activeDeloadWeek ? 6.5 : 8, completed: false },
        ],
      },
    ]);
    setCustomExName('');
  };

  const updateSet = (exId: string, setId: string, patch: Partial<WorkoutSet>) => {
    setExercises((prev) =>
      prev.map((ex) =>
        ex.id === exId
          ? {
              ...ex,
              sets: ex.sets.map((s) => (s.id === setId ? { ...s, ...patch } : s)),
            }
          : ex,
      ),
    );
  };

  const handleFinishSession = () => {
    if (!sessionTitle.trim() || exercises.length === 0) return;

    // If user didn't tick sets individually, treat non-empty sets as completed on save
    const normalizedExercises = exercises.map((ex) => {
      const anyChecked = ex.sets.some((s) => s.completed);
      return {
        ...ex,
        sets: anyChecked ? ex.sets : ex.sets.map((s) => ({ ...s, completed: true })),
      };
    });

    let totalSets = 0;
    let totalVolumeKg = 0;
    for (const ex of normalizedExercises) {
      for (const s of ex.sets) {
        if (s.completed && !s.isWarmup) {
          totalSets += 1;
          totalVolumeKg += s.reps * s.weightKg;
        }
      }
    }

    const log: WorkoutLogItem = {
      id: `wk-${Date.now()}`,
      date: sessionDate,
      title: sessionTitle.trim().slice(0, 120),
      ...(templateName ? { templateName: templateName.slice(0, 100) } : {}),
      isDeload: activeDeloadWeek,
      energyLevel: Math.min(10, Math.max(1, energyLevel)),
      sleepHours: Math.min(24, Math.max(0, sleepHours)),
      ...(injuryNotes.trim() ? { injuryNotes: injuryNotes.trim().slice(0, 600) } : {}),
      warmupItems: checkedWarmups,
      exercises: normalizedExercises,
      totalVolumeKg: Number(totalVolumeKg.toFixed(1)),
      totalSets,
    };

    onSaveWorkout(log);
    setSavedNotice(`Saved "${log.title}" (${Math.round(toDisplayWeight(log.totalVolumeKg, preferredWeightUnit)).toLocaleString()} ${preferredWeightUnit} across ${log.totalSets} sets).`);
    window.setTimeout(() => setSavedNotice(null), 5000);
  };

  const handleAskAiCoach = async () => {
    setAiLoading(true);
    setAiError(null);
    try {
      const recentSummary = workouts
        .slice(0, 3)
        .map((w) => `${w.date}: ${w.title} (${w.totalSets} sets, ${w.totalVolumeKg} kg)`)
        .join('; ');
      const res = await fetch('/api/ai/workout-coach', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          goal: aiGoal,
          equipment: aiEquipment,
          daysPerWeek: aiDaysPerWeek,
          isDeload: activeDeloadWeek,
          recentSummary,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not generate workout program.');
      setAiResult(data);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Request failed');
    } finally {
      setAiLoading(false);
    }
  };

  const restMm = String(Math.floor(restRemaining / 60)).padStart(2, '0');
  const restSs = String(restRemaining % 60).padStart(2, '0');

  const prTotalCount = personalRecords.length;
  const totalLoggedSessions = workouts.length;
  const latestVolumeDisplay = workouts[0]
    ? Math.round(toDisplayWeight(workouts[0].totalVolumeKg, preferredWeightUnit)).toLocaleString()
    : '0';

  return (
    <div className="h-full overflow-y-auto bg-[#0b0b0e] text-[#f3f1ee]">
      <div className="max-w-6xl mx-auto px-5 py-7 sm:px-8 sm:py-9 space-y-7">
        {/* Header */}
        <header className="rounded-2xl bg-[#131318] border border-white/[0.085] p-6 sm:p-7 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-medium text-[#e89b3c]">
              <Dumbbell className="w-4 h-4" />
              <span>Maloxie Workout Log</span>
              <span aria-hidden="true">·</span>
              <span>{activeDeloadWeek ? 'Deload Week Active' : 'Standard Overload'}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#f3f1ee]">
              Strength &amp; Progressive Overload
            </h1>
            <p className="text-sm text-[#a39f99] max-w-xl">
              Track working sets, RPE, live rest timers, auto-detected PRs, and Gemini AI Crystal Ball programming.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="px-4 py-2 rounded-xl bg-[#1a1a21] border border-white/[0.08] text-xs">
              <div className="text-[#a39f99]">Sessions Logged</div>
              <div className="font-mono-num font-semibold text-base text-[#f3f1ee]">
                {totalLoggedSessions} · {prTotalCount} PRs
              </div>
            </div>
            <div className="px-4 py-2 rounded-xl bg-[#1a1a21] border border-white/[0.08] text-xs">
              <div className="text-[#a39f99]">Last Volume</div>
              <div className="font-mono-num font-semibold text-base text-[#e89b3c]">
                {latestVolumeDisplay} {preferredWeightUnit}
              </div>
            </div>

            <div className="flex items-center gap-1 p-1 rounded-xl bg-[#1a1a21] border border-white/[0.08]">
              {(['kg', 'lbs'] as const).map((u) => (
                <button
                  key={u}
                  type="button"
                  onClick={() => onChangeWeightUnit(u)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition whitespace-nowrap shrink-0 ${
                    preferredWeightUnit === u
                      ? 'bg-[#e89b3c] text-[#1a0e04]'
                      : 'text-[#a39f99] hover:text-[#f3f1ee]'
                  }`}
                >
                  {u.toUpperCase()}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => onToggleDeloadWeek(!activeDeloadWeek)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition whitespace-nowrap shrink-0 ${
                activeDeloadWeek
                  ? 'bg-sky-500/20 border-sky-400/40 text-sky-200'
                  : 'bg-[#1a1a21] border-white/[0.085] text-[#a39f99] hover:text-[#f3f1ee]'
              }`}
            >
              {activeDeloadWeek ? 'Deload Mode: ON' : 'Deload Mode: OFF'}
            </button>
          </div>
        </header>

        {/* Sub-Navigation */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[#131318] border border-white/[0.085]">
            {(
              [
                ['logger', 'Active Session'],
                ['history', 'History & Volume'],
                ['templates', 'Templates & AI Coach'],
                ['records', 'PRs & Goals'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition whitespace-nowrap shrink-0 ${
                  tab === id
                    ? 'bg-[#e89b3c] text-[#1a0e04]'
                    : 'text-[#a39f99] hover:text-[#f3f1ee]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {/* Live Rest Timer Pill */}
          <div className="flex items-center gap-2.5 px-3.5 py-2 rounded-xl bg-[#131318] border border-white/[0.085] text-xs">
            <Clock className="w-3.5 h-3.5 text-[#e89b3c]" />
            <span className="text-[#a39f99] truncate max-w-[140px]">{restLabel}</span>
            <span className="font-mono-num font-semibold text-sm text-[#f3f1ee]">
              {restMm}:{restSs}
            </span>
            <button
              type="button"
              onClick={() => {
                if (restRemaining === 0) setRestRemaining(90);
                setRestRunning((r) => !r);
              }}
              className="p-1 rounded bg-[#1a1a21] hover:bg-white/10 text-[#f3f1ee]"
              aria-label={restRunning ? 'Pause rest timer' : 'Start rest timer'}
            >
              {restRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            </button>
            <button
              type="button"
              onClick={() => setRestRemaining((prev) => prev + 30)}
              className="px-2 py-0.5 rounded bg-[#1a1a21] hover:bg-white/10 font-mono-num text-[#e89b3c]"
            >
              +30s
            </button>
            <button
              type="button"
              onClick={() => {
                setRestRunning(false);
                setRestRemaining(0);
              }}
              className="p-1 rounded bg-[#1a1a21] hover:bg-white/10 text-[#a39f99]"
              aria-label="Reset rest timer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {savedNotice && (
          <div className="rounded-xl bg-emerald-500/15 border border-emerald-400/30 px-4 py-3 text-sm text-emerald-200 flex items-center justify-between gap-3">
            <span>{savedNotice}</span>
            <button type="button" onClick={() => setTab('history')} className="text-xs font-semibold underline shrink-0">
              View History
            </button>
          </div>
        )}

        {/* TAB 1: ACTIVE SESSION LOGGER */}
        {tab === 'logger' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-8 space-y-5">
              {/* Session Header Inputs */}
              <section className="forge-surface rounded-2xl p-5 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                  <label className="sm:col-span-6 space-y-1 text-xs text-[#a39f99]">
                    <span>Workout Title</span>
                    <input
                      type="text"
                      value={sessionTitle}
                      maxLength={120}
                      onChange={(e) => setSessionTitle(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-[#1a1a21] border border-white/[0.08] text-sm text-[#f3f1ee] focus:outline-none focus:border-[#e89b3c]"
                    />
                  </label>
                  <label className="sm:col-span-3 space-y-1 text-xs text-[#a39f99]">
                    <span>Date</span>
                    <input
                      type="date"
                      value={sessionDate}
                      onChange={(e) => setSessionDate(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-[#1a1a21] border border-white/[0.08] text-xs font-mono-num text-[#f3f1ee]"
                    />
                  </label>
                  <label className="sm:col-span-3 space-y-1 text-xs text-[#a39f99]">
                    <span>Load Template</span>
                    <select
                      value=""
                      onChange={(e) => {
                        const found = templates.find((t) => t.id === e.target.value);
                        if (found) loadTemplateIntoSession(found);
                      }}
                      className="w-full px-3 py-2 rounded-lg bg-[#1a1a21] border border-white/[0.08] text-xs text-[#f3f1ee]"
                    >
                      <option value="">Choose split...</option>
                      {templates.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                  <label className="space-y-1 text-xs text-[#a39f99]">
                    <span>Readiness Energy ({energyLevel}/10)</span>
                    <input
                      type="range"
                      min={1}
                      max={10}
                      value={energyLevel}
                      onChange={(e) => setEnergyLevel(Number(e.target.value))}
                      className="w-full accent-[#e89b3c]"
                    />
                  </label>
                  <label className="space-y-1 text-xs text-[#a39f99]">
                    <span>Sleep Hours</span>
                    <input
                      type="number"
                      min={0}
                      max={24}
                      step={0.5}
                      value={sleepHours}
                      onChange={(e) => setSleepHours(Number(e.target.value))}
                      className="w-full px-3 py-1.5 rounded-lg bg-[#1a1a21] border border-white/[0.08] text-xs font-mono-num text-[#f3f1ee]"
                    />
                  </label>
                  <label className="space-y-1 text-xs text-[#a39f99]">
                    <span>Mobility / Joint Notes</span>
                    <input
                      type="text"
                      value={injuryNotes}
                      maxLength={600}
                      onChange={(e) => setInjuryNotes(e.target.value)}
                      placeholder="Optional cue or stiffness note..."
                      className="w-full px-3 py-1.5 rounded-lg bg-[#1a1a21] border border-white/[0.08] text-xs text-[#f3f1ee]"
                    />
                  </label>
                </div>
              </section>

              {/* Exercises & Sets */}
              {exercises.map((ex) => {
                const pr = personalRecords.find(
                  (p) => p.exerciseName.toLowerCase() === ex.name.toLowerCase(),
                );
                return (
                  <section key={ex.id} className="forge-surface rounded-2xl p-5 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2 text-xs text-[#a39f99]">
                          <span>{ex.muscleGroup}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono-num">Rest {ex.restSeconds}s</span>
                          {pr && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-[#e89b3c] font-mono-num">
                                PR {toDisplayWeight(pr.bestWeightKg, preferredWeightUnit)} {preferredWeightUnit} ×{' '}
                                {pr.bestWeightReps} (e1RM {toDisplayWeight(pr.bestEstimated1RMKg, preferredWeightUnit)})
                              </span>
                            </>
                          )}
                        </div>
                        <h2 className="text-lg font-semibold text-[#f3f1ee] mt-0.5">{ex.name}</h2>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => startRestTimer(ex.restSeconds, ex.name)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1a1a21] border border-white/[0.08] text-xs font-medium text-[#e89b3c] hover:bg-white/5 whitespace-nowrap shrink-0"
                        >
                          <Clock className="w-3.5 h-3.5" />
                          Start Rest
                        </button>
                        <button
                          type="button"
                          onClick={() => setExercises((prev) => prev.filter((item) => item.id !== ex.id))}
                          className="p-1.5 rounded-lg text-[#a39f99] hover:text-rose-300"
                          aria-label="Remove exercise"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-xs">
                        <thead>
                          <tr className="text-[#a39f99] border-b border-white/[0.07]">
                            <th className="py-2 pr-2 text-left font-medium">Set</th>
                            <th className="py-2 px-2 text-left font-medium">Weight ({preferredWeightUnit})</th>
                            <th className="py-2 px-2 text-left font-medium">Reps</th>
                            <th className="py-2 px-2 text-left font-medium">RPE</th>
                            <th className="py-2 px-2 text-right font-medium">e1RM</th>
                            <th className="py-2 pl-2 text-right font-medium">Done</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/[0.05]">
                          {ex.sets.map((s, idx) => {
                            const e1rm = calcE1RM(s.weightKg, s.reps);
                            return (
                              <tr key={s.id} className={s.completed ? 'bg-emerald-500/[0.06]' : ''}>
                                <td className="py-2 pr-2 font-mono-num text-[#a39f99]">{idx + 1}</td>
                                <td className="py-2 px-2">
                                  <input
                                    type="number"
                                    step="0.5"
                                    min={0}
                                    value={toDisplayWeight(s.weightKg, preferredWeightUnit)}
                                    onChange={(e) =>
                                      updateSet(ex.id, s.id, {
                                        weightKg: fromDisplayWeight(Number(e.target.value) || 0, preferredWeightUnit),
                                      })
                                    }
                                    className="w-20 px-2.5 py-1.5 rounded-lg bg-[#1a1a21] border border-white/[0.08] font-mono-num text-[#f3f1ee]"
                                  />
                                </td>
                                <td className="py-2 px-2">
                                  <input
                                    type="number"
                                    min={0}
                                    max={100}
                                    value={s.reps}
                                    onChange={(e) =>
                                      updateSet(ex.id, s.id, { reps: Number(e.target.value) || 0 })
                                    }
                                    className="w-16 px-2.5 py-1.5 rounded-lg bg-[#1a1a21] border border-white/[0.08] font-mono-num text-[#f3f1ee]"
                                  />
                                </td>
                                <td className="py-2 px-2">
                                  <input
                                    type="number"
                                    step="0.5"
                                    min={5}
                                    max={10}
                                    value={s.rpe}
                                    onChange={(e) =>
                                      updateSet(ex.id, s.id, { rpe: Number(e.target.value) || 8 })
                                    }
                                    className="w-16 px-2.5 py-1.5 rounded-lg bg-[#1a1a21] border border-white/[0.08] font-mono-num text-[#f3f1ee]"
                                  />
                                </td>
                                <td className="py-2 px-2 text-right font-mono-num text-[#a39f99]">
                                  {toDisplayWeight(e1rm, preferredWeightUnit)}
                                </td>
                                <td className="py-2 pl-2 text-right">
                                  <div className="inline-flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const nextDone = !s.completed;
                                        updateSet(ex.id, s.id, { completed: nextDone });
                                        if (nextDone) startRestTimer(ex.restSeconds, ex.name);
                                      }}
                                      className={`w-7 h-7 rounded-lg border flex items-center justify-center transition ${
                                        s.completed
                                          ? 'bg-emerald-500 border-emerald-500 text-[#051a10]'
                                          : 'border-white/20 text-[#a39f99] hover:border-white/40'
                                      }`}
                                      aria-label="Mark set complete"
                                    >
                                      <Check className="w-4 h-4" />
                                    </button>
                                    {ex.sets.length > 1 && (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setExercises((prev) =>
                                            prev.map((item) =>
                                              item.id === ex.id
                                                ? { ...item, sets: item.sets.filter((st) => st.id !== s.id) }
                                                : item,
                                            ),
                                          )
                                        }
                                        className="p-1 text-[#a39f99]/60 hover:text-rose-300"
                                        aria-label="Remove set"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                    )}
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        const lastSet = ex.sets[ex.sets.length - 1];
                        setExercises((prev) =>
                          prev.map((item) =>
                            item.id === ex.id
                              ? {
                                  ...item,
                                  sets: [
                                    ...item.sets,
                                    {
                                      id: `ws-${Date.now()}`,
                                      reps: lastSet?.reps || 8,
                                      weightKg: lastSet?.weightKg || 40,
                                      rpe: lastSet?.rpe || 8,
                                      completed: false,
                                    },
                                  ],
                                }
                              : item,
                          ),
                        );
                      }}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#e89b3c] hover:brightness-110"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Add Set
                    </button>
                  </section>
                );
              })}

              {/* Add Exercise Bar */}
              <section className="forge-surface rounded-2xl p-4 flex flex-wrap items-center gap-2.5">
                <select
                  value={newExName}
                  onChange={(e) => setNewExName(e.target.value)}
                  className="flex-1 min-w-[200px] px-3 py-2 rounded-lg bg-[#1a1a21] border border-white/[0.08] text-xs text-[#f3f1ee]"
                >
                  {EXERCISE_LIBRARY.map((lib) => (
                    <option key={lib.name} value={lib.name}>
                      {lib.name} ({lib.muscleGroup})
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={customExName}
                  onChange={(e) => setCustomExName(e.target.value)}
                  placeholder="Or custom exercise..."
                  className="flex-1 min-w-[160px] px-3 py-2 rounded-lg bg-[#1a1a21] border border-white/[0.08] text-xs text-[#f3f1ee]"
                />
                <select
                  value={newExMuscle}
                  onChange={(e) => setNewExMuscle(e.target.value as MuscleGroup)}
                  className="px-3 py-2 rounded-lg bg-[#1a1a21] border border-white/[0.08] text-xs text-[#f3f1ee]"
                >
                  {MUSCLE_GROUPS.map((mg) => (
                    <option key={mg} value={mg}>
                      {mg}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={handleAddExercise}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1a1a21] border border-white/15 text-xs font-semibold text-[#f3f1ee] hover:bg-white/10 whitespace-nowrap shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add Exercise
                </button>
              </section>
            </div>

            {/* Right Sidebar: Warmup + Summary + Save */}
            <div className="lg:col-span-4 space-y-5">
              <section className="forge-surface rounded-2xl p-5 space-y-4">
                <h2 className="text-base font-semibold text-[#f3f1ee]">Session Summary</h2>
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3 rounded-xl bg-[#1a1a21]">
                    <div className="text-xs text-[#a39f99]">Completed Sets</div>
                    <div className="font-mono-num text-xl font-semibold text-[#f3f1ee] mt-0.5">
                      {liveMetrics.totalSets}
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-[#1a1a21]">
                    <div className="text-xs text-[#a39f99]">Checked Volume</div>
                    <div className="font-mono-num text-xl font-semibold text-[#e89b3c] mt-0.5">
                      {Math.round(toDisplayWeight(liveMetrics.totalVolumeKg, preferredWeightUnit)).toLocaleString()}{' '}
                      {preferredWeightUnit}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleFinishSession}
                  className="w-full py-2.5 rounded-xl bg-gradient-to-br from-[#ff8a3d] to-[#ffb454] text-[#1a0e04] font-semibold text-sm hover:brightness-105 transition"
                >
                  Save Workout &amp; Update PRs
                </button>
              </section>

              <section className="forge-surface rounded-2xl p-5 space-y-3">
                <h2 className="text-base font-semibold text-[#f3f1ee]">Warm-Up &amp; Prep Checklist</h2>
                <div className="space-y-2">
                  {DEFAULT_WARMUPS.map((item) => {
                    const checked = checkedWarmups.includes(item);
                    return (
                      <button
                        key={item}
                        type="button"
                        onClick={() =>
                          setCheckedWarmups((prev) =>
                            checked ? prev.filter((i) => i !== item) : [...prev, item],
                          )
                        }
                        className="w-full p-2.5 rounded-xl bg-[#1a1a21] flex items-center gap-3 text-left text-xs"
                      >
                        <span
                          className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                            checked ? 'bg-[#e89b3c] border-[#e89b3c] text-[#1a0e04]' : 'border-white/25'
                          }`}
                        >
                          {checked && <Check className="w-3 h-3" />}
                        </span>
                        <span className={checked ? 'line-through text-[#a39f99]' : 'text-[#f3f1ee]'}>{item}</span>
                      </button>
                    );
                  })}
                </div>
              </section>

              <section className="forge-surface rounded-2xl p-5 space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#e89b3c]">
                  <Activity className="w-4 h-4" />
                  <span>Top Active PRs</span>
                </div>
                <div className="divide-y divide-white/[0.06] text-xs">
                  {personalRecords.slice(0, 4).map((pr) => (
                    <div key={pr.id} className="py-2 flex items-center justify-between gap-2">
                      <span className="text-[#f3f1ee] truncate">{pr.exerciseName}</span>
                      <span className="font-mono-num text-[#e89b3c] shrink-0">
                        {toDisplayWeight(pr.bestWeightKg, preferredWeightUnit)} {preferredWeightUnit} × {pr.bestWeightReps}
                      </span>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          </div>
        )}

        {/* TAB 2: HISTORY & VOLUME */}
        {tab === 'history' && (
          <div className="space-y-6">
            <section className="forge-surface rounded-2xl p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-lg font-semibold text-[#f3f1ee]">
                  Session Volume Trend ({preferredWeightUnit})
                </h2>
                <span className="text-xs text-[#a39f99] font-mono-num">Last {weeklyVolumeChart.length} workouts</span>
              </div>
              {weeklyVolumeChart.length === 0 ? (
                <p className="py-10 text-center text-sm text-[#a39f99]">Log a workout to view volume analytics.</p>
              ) : (
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={weeklyVolumeChart}>
                      <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
                      <XAxis dataKey="date" stroke="#a39f99" fontSize={12} />
                      <YAxis stroke="#a39f99" fontSize={12} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#1a1a21',
                          border: '1px solid rgba(255,255,255,0.12)',
                          borderRadius: '12px',
                          color: '#f3f1ee',
                          fontSize: '12px',
                        }}
                      />
                      <Bar dataKey="volume" fill="#e89b3c" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </section>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {workouts.map((w) => (
                <article key={w.id} className="forge-surface rounded-2xl p-5 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="text-xs text-[#a39f99] flex items-center gap-2">
                        <span className="font-mono-num">{formatShortDate(w.date)}</span>
                        <span aria-hidden="true">·</span>
                        <span>{w.isDeload ? 'Deload' : 'Overload'}</span>
                        <span aria-hidden="true">·</span>
                        <span>Energy {w.energyLevel}/10</span>
                      </div>
                      <h3 className="text-base font-semibold text-[#f3f1ee] mt-0.5">{w.title}</h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteWorkout(w.id)}
                      aria-label="Delete workout log"
                      className="p-1.5 text-[#a39f99] hover:text-rose-300"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="flex items-center gap-4 text-xs font-mono-num text-[#e89b3c]">
                    <span>
                      {Math.round(toDisplayWeight(w.totalVolumeKg, preferredWeightUnit)).toLocaleString()}{' '}
                      {preferredWeightUnit}
                    </span>
                    <span>{w.totalSets} sets</span>
                    <span>{w.sleepHours}h sleep</span>
                  </div>

                  <div className="divide-y divide-white/[0.06] text-xs">
                    {w.exercises.map((ex) => {
                      const topSet = ex.sets.reduce(
                        (best, cur) => (cur.weightKg > best.weightKg ? cur : best),
                        ex.sets[0],
                      );
                      return (
                        <div key={ex.id} className="py-2 flex items-center justify-between gap-2">
                          <span className="text-[#f3f1ee] truncate">{ex.name}</span>
                          <span className="font-mono-num text-[#a39f99] shrink-0">
                            {ex.sets.length} sets · top{' '}
                            {topSet ? `${toDisplayWeight(topSet.weightKg, preferredWeightUnit)} × ${topSet.reps}` : '—'}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </article>
              ))}
            </div>
          </div>
        )}

        {/* TAB 3: TEMPLATES & AI CRYSTAL BALL COACH */}
        {tab === 'templates' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 space-y-5">
              <section className="forge-surface rounded-2xl p-5 space-y-4">
                <h2 className="text-lg font-semibold text-[#f3f1ee]">Saved Split Templates</h2>
                <div className="space-y-3">
                  {templates.map((tpl) => (
                    <div key={tpl.id} className="p-4 rounded-xl bg-[#1a1a21] border border-white/[0.07] space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="text-xs text-[#a39f99]">
                            {tpl.splitType} · {tpl.source === 'ai' ? 'AI Coach' : tpl.source}
                          </div>
                          <h3 className="text-base font-semibold text-[#f3f1ee]">{tpl.name}</h3>
                          {tpl.description && <p className="text-xs text-[#a39f99] mt-1">{tpl.description}</p>}
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => loadTemplateIntoSession(tpl)}
                            className="px-3 py-1.5 rounded-lg bg-[#e89b3c] text-[#1a0e04] text-xs font-semibold whitespace-nowrap shrink-0"
                          >
                            Start Workout
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteTemplate(tpl.id)}
                            className="p-1.5 text-[#a39f99] hover:text-rose-300"
                            aria-label="Delete template"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                      <div className="text-xs text-[#a39f99] flex flex-wrap gap-x-4 gap-y-1 font-mono-num">
                        {tpl.exercises.map((e, i) => (
                          <span key={i}>
                            {e.name} ({e.targetSets}×{e.targetReps})
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!tplName.trim()) return;
                  onSaveTemplate({
                    id: `tpl-${Date.now()}`,
                    name: tplName.trim().slice(0, 100),
                    splitType: tplSplit,
                    description: tplDesc.trim().slice(0, 300) || 'Saved from current active workout session.',
                    source: 'custom',
                    exercises: exercises.map((ex) => ({
                      name: ex.name,
                      muscleGroup: ex.muscleGroup,
                      targetSets: ex.sets.length,
                      targetReps: `${ex.sets[0]?.reps || 8}-${(ex.sets[0]?.reps || 8) + 2}`,
                      restSeconds: ex.restSeconds,
                    })),
                  });
                  setTplName('');
                  setTplDesc('');
                }}
                className="forge-surface rounded-2xl p-5 space-y-3"
              >
                <h3 className="text-base font-semibold text-[#f3f1ee]">Save Current Session as Template</h3>
                <div className="flex flex-wrap gap-2">
                  <input
                    type="text"
                    value={tplName}
                    maxLength={100}
                    onChange={(e) => setTplName(e.target.value)}
                    placeholder="Template name (e.g. Upper Body Power)..."
                    className="flex-1 min-w-[200px] px-3 py-2 rounded-lg bg-[#1a1a21] border border-white/[0.08] text-xs text-[#f3f1ee]"
                  />
                  <select
                    value={tplSplit}
                    onChange={(e) => setTplSplit(e.target.value as WorkoutTemplateItem['splitType'])}
                    className="px-3 py-2 rounded-lg bg-[#1a1a21] border border-white/[0.08] text-xs text-[#f3f1ee]"
                  >
                    {(['Push', 'Pull', 'Legs', 'Full Body', 'Upper', 'Lower', 'Custom'] as const).map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-lg bg-[#e89b3c] text-[#1a0e04] text-xs font-semibold whitespace-nowrap shrink-0"
                  >
                    Save Template
                  </button>
                </div>
                <input
                  type="text"
                  value={tplDesc}
                  maxLength={300}
                  onChange={(e) => setTplDesc(e.target.value)}
                  placeholder="Optional focus description..."
                  className="w-full px-3 py-2 rounded-lg bg-[#1a1a21] border border-white/[0.08] text-xs text-[#f3f1ee]"
                />
              </form>
            </div>

            {/* AI Crystal Ball Coach */}
            <section className="lg:col-span-5 forge-surface rounded-2xl p-5 space-y-4 h-fit">
              <div className="flex items-center gap-2 text-[#e89b3c] font-semibold text-sm">
                <Sparkles className="w-4 h-4" />
                <span>Crystal Ball AI Workout Coach</span>
              </div>
              <div className="space-y-2.5 text-xs">
                <label className="block space-y-1 text-[#a39f99]">
                  <span>Training Goal</span>
                  <input
                    type="text"
                    value={aiGoal}
                    onChange={(e) => setAiGoal(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-[#1a1a21] border border-white/[0.08] text-[#f3f1ee]"
                  />
                </label>
                <label className="block space-y-1 text-[#a39f99]">
                  <span>Available Equipment</span>
                  <input
                    type="text"
                    value={aiEquipment}
                    onChange={(e) => setAiEquipment(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-[#1a1a21] border border-white/[0.08] text-[#f3f1ee]"
                  />
                </label>
                <label className="block space-y-1 text-[#a39f99]">
                  <span>Days per Week</span>
                  <input
                    type="number"
                    min={1}
                    max={7}
                    value={aiDaysPerWeek}
                    onChange={(e) => setAiDaysPerWeek(Number(e.target.value))}
                    className="w-24 px-3 py-2 rounded-lg bg-[#1a1a21] border border-white/[0.08] font-mono-num text-[#f3f1ee]"
                  />
                </label>
                <button
                  type="button"
                  disabled={aiLoading}
                  onClick={handleAskAiCoach}
                  className="w-full py-2.5 rounded-xl bg-gradient-to-br from-[#ff8a3d] to-[#ffb454] text-[#1a0e04] font-semibold text-xs hover:brightness-105 disabled:opacity-50"
                >
                  {aiLoading ? 'Building program...' : 'Generate AI Workout Template'}
                </button>
              </div>

              {aiError && <p className="text-xs text-rose-300">{aiError}</p>}

              {aiResult && (
                <div className="pt-3 border-t border-white/[0.08] space-y-3">
                  <div>
                    <div className="text-xs text-[#e89b3c]">{aiResult.splitType}</div>
                    <h3 className="text-base font-semibold text-[#f3f1ee]">{aiResult.templateName}</h3>
                    <p className="text-xs text-[#a39f99] mt-1 leading-relaxed">{aiResult.coachNote}</p>
                  </div>
                  <div className="space-y-2">
                    {aiResult.exercises?.map((ex, i) => (
                      <div key={i} className="p-2.5 rounded-xl bg-[#1a1a21] text-xs space-y-0.5">
                        <div className="flex justify-between font-medium text-[#f3f1ee]">
                          <span>{ex.name}</span>
                          <span className="font-mono-num text-[#e89b3c]">
                            {ex.targetSets}×{ex.targetReps} · RPE {ex.targetRpe}
                          </span>
                        </div>
                        <div className="text-[#a39f99]">{ex.cue}</div>
                      </div>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const validSplit = (
                        ['Push', 'Pull', 'Legs', 'Full Body', 'Upper', 'Lower', 'Custom'].includes(aiResult.splitType)
                          ? aiResult.splitType
                          : 'Custom'
                      ) as WorkoutTemplateItem['splitType'];
                      const tpl: WorkoutTemplateItem = {
                        id: `tpl-ai-${Date.now()}`,
                        name: (aiResult.templateName || 'AI Strength Split').slice(0, 100),
                        splitType: validSplit,
                        description: (aiResult.coachNote || '').slice(0, 300),
                        source: 'ai',
                        exercises: (aiResult.exercises || []).map((ex) => ({
                          name: ex.name,
                          muscleGroup: (MUSCLE_GROUPS.includes(ex.muscleGroup as MuscleGroup)
                            ? ex.muscleGroup
                            : 'Full Body') as MuscleGroup,
                          targetSets: Number(ex.targetSets) || 3,
                          targetReps: ex.targetReps || '8-10',
                          restSeconds: Number(ex.restSeconds) || 120,
                        })),
                      };
                      onSaveTemplate(tpl);
                      loadTemplateIntoSession(tpl);
                    }}
                    className="w-full py-2 rounded-xl bg-[#1a1a21] border border-[#e89b3c]/40 text-[#e89b3c] text-xs font-semibold hover:bg-[#e89b3c] hover:text-[#1a0e04] transition"
                  >
                    Save &amp; Launch in Logger
                  </button>
                </div>
              )}
            </section>
          </div>
        )}

        {/* TAB 4: PERSONAL RECORDS & GOALS */}
        {tab === 'records' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <section className="lg:col-span-7 forge-surface rounded-2xl p-5 space-y-4">
              <div className="flex items-center gap-2">
                <Trophy className="w-5 h-5 text-[#e89b3c]" />
                <h2 className="text-lg font-semibold text-[#f3f1ee]">Personal Record Ledger</h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="text-[#a39f99] border-b border-white/[0.08]">
                      <th className="py-2 pr-3 text-left">Exercise</th>
                      <th className="py-2 px-2 text-left">Muscle</th>
                      <th className="py-2 px-2 text-right">Best Set</th>
                      <th className="py-2 px-2 text-right">Est. 1RM</th>
                      <th className="py-2 pl-2 text-right">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.05]">
                    {personalRecords.map((pr) => (
                      <tr key={pr.id}>
                        <td className="py-2.5 pr-3 font-medium text-[#f3f1ee]">{pr.exerciseName}</td>
                        <td className="py-2.5 px-2 text-[#a39f99]">{pr.muscleGroup}</td>
                        <td className="py-2.5 px-2 text-right font-mono-num text-[#f3f1ee]">
                          {toDisplayWeight(pr.bestWeightKg, preferredWeightUnit)} {preferredWeightUnit} × {pr.bestWeightReps}
                        </td>
                        <td className="py-2.5 px-2 text-right font-mono-num font-semibold text-[#e89b3c]">
                          {toDisplayWeight(pr.bestEstimated1RMKg, preferredWeightUnit)} {preferredWeightUnit}
                        </td>
                        <td className="py-2.5 pl-2 text-right font-mono-num text-[#a39f99]">
                          {formatShortDate(pr.achievedAt)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <section className="lg:col-span-5 forge-surface rounded-2xl p-5 space-y-4">
              <div className="flex items-center gap-2">
                <Target className="w-5 h-5 text-[#e89b3c]" />
                <h2 className="text-lg font-semibold text-[#f3f1ee]">Strength Milestones</h2>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!goalTitle.trim()) return;
                  onSaveGoal({
                    id: `tg-${Date.now()}`,
                    title: goalTitle.trim().slice(0, 120),
                    exerciseName: goalExercise.slice(0, 100),
                    metricType: goalMetric,
                    startValue: fromDisplayWeight(Number(goalStart) || 0, preferredWeightUnit),
                    targetValue: fromDisplayWeight(Number(goalTarget) || 100, preferredWeightUnit),
                    targetDate: goalDate,
                    status: 'active',
                  });
                  setGoalTitle('');
                }}
                className="space-y-2 text-xs"
              >
                <input
                  type="text"
                  value={goalTitle}
                  maxLength={120}
                  onChange={(e) => setGoalTitle(e.target.value)}
                  placeholder="Milestone title (e.g. 120 kg Squat for 5)..."
                  className="w-full px-3 py-2 rounded-lg bg-[#1a1a21] border border-white/[0.08] text-[#f3f1ee]"
                />
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={goalExercise}
                    onChange={(e) => setGoalExercise(e.target.value)}
                    className="px-2.5 py-2 rounded-lg bg-[#1a1a21] border border-white/[0.08] text-[#f3f1ee]"
                  >
                    {EXERCISE_LIBRARY.map((ex) => (
                      <option key={ex.name} value={ex.name}>
                        {ex.name}
                      </option>
                    ))}
                  </select>
                  <select
                    value={goalMetric}
                    onChange={(e) => setGoalMetric(e.target.value as TrainingGoalItem['metricType'])}
                    className="px-2.5 py-2 rounded-lg bg-[#1a1a21] border border-white/[0.08] text-[#f3f1ee]"
                  >
                    <option value="weight">Working Weight</option>
                    <option value="e1rm">Estimated 1RM</option>
                    <option value="volume">Session Volume</option>
                  </select>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <input
                    type="number"
                    value={goalStart}
                    onChange={(e) => setGoalStart(e.target.value)}
                    placeholder={`Start (${preferredWeightUnit})`}
                    className="px-2.5 py-2 rounded-lg bg-[#1a1a21] border border-white/[0.08] font-mono-num text-[#f3f1ee]"
                  />
                  <input
                    type="number"
                    value={goalTarget}
                    onChange={(e) => setGoalTarget(e.target.value)}
                    placeholder={`Target (${preferredWeightUnit})`}
                    className="px-2.5 py-2 rounded-lg bg-[#1a1a21] border border-white/[0.08] font-mono-num text-[#f3f1ee]"
                  />
                  <input
                    type="date"
                    value={goalDate}
                    onChange={(e) => setGoalDate(e.target.value)}
                    className="px-2.5 py-2 rounded-lg bg-[#1a1a21] border border-white/[0.08] font-mono-num text-[#f3f1ee]"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full py-2 rounded-xl bg-[#e89b3c] text-[#1a0e04] font-semibold whitespace-nowrap shrink-0"
                >
                  Add Strength Goal
                </button>
              </form>

              <div className="space-y-2.5">
                {trainingGoals.map((g) => (
                  <div key={g.id} className="p-3.5 rounded-xl bg-[#1a1a21] border border-white/[0.07] space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-xs text-[#a39f99]">
                          {g.exerciseName} · Target {formatShortDate(g.targetDate)}
                        </div>
                        <div className="text-sm font-semibold text-[#f3f1ee]">{g.title}</div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {g.status === 'active' ? (
                          <button
                            type="button"
                            onClick={() => onAchieveGoal(g.id)}
                            className="px-2.5 py-1 rounded-lg bg-emerald-500/20 text-emerald-300 text-[11px] font-semibold"
                          >
                            Mark Achieved
                          </button>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-emerald-300 text-xs font-medium">
                            <Award className="w-3.5 h-3.5" />
                            Achieved
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => onDeleteGoal(g.id)}
                          className="p-1 text-[#a39f99] hover:text-rose-300"
                          aria-label="Delete goal"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    <div className="text-xs font-mono-num text-[#e89b3c]">
                      {toDisplayWeight(g.startValue, preferredWeightUnit)} →{' '}
                      {toDisplayWeight(g.targetValue, preferredWeightUnit)} {preferredWeightUnit}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}
      </div>
    </div>
  );
}
