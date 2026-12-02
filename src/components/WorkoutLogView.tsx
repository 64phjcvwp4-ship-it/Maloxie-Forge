import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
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
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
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
import { sendForgeNotification } from '../lib/notifications';
import { ForgeButton, ForgeIconButton } from './ForgeButton';
import AnimatedContent from '@/components/AnimatedContent';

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
  onOpenMaloxieAi?: () => void;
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

function playRestDoneChime() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    [660, 880].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.14);
      gain.gain.setValueAtTime(0.0001, now + idx * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.12, now + idx * 0.14 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.14 + 0.24);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.14);
      osc.stop(now + idx * 0.14 + 0.26);
    });
    window.setTimeout(() => {
      void ctx.close().catch(() => {});
    }, 650);
  } catch {
    // Ignore audio errors if autoplay/Web Audio is restricted
  }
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
  onOpenMaloxieAi,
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
  const [restExpiredOpen, setRestExpiredOpen] = useState(false);

  // Save Feedback
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  // Template Builder
  const [tplName, setTplName] = useState('');
  const [tplSplit, setTplSplit] = useState<WorkoutTemplateItem['splitType']>('Upper');
  const [tplDesc, setTplDesc] = useState('');

  // Training Goal Form
  const [goalTitle, setGoalTitle] = useState('');
  const [goalExercise, setGoalExercise] = useState('Barbell Back Squat');
  const [goalMetric, setGoalMetric] = useState<TrainingGoalItem['metricType']>('weight');
  const [goalStart, setGoalStart] = useState('100');
  const [goalTarget, setGoalTarget] = useState('120');
  const [goalDate, setGoalDate] = useState(today);

  const restEndAtRef = useRef<number | null>(null);
  const restLabelRef = useRef(restLabel);
  restLabelRef.current = restLabel;

  useEffect(() => {
    if (!restRunning) {
      restEndAtRef.current = null;
      return;
    }

    if (restEndAtRef.current === null) {
      restEndAtRef.current = Date.now() + Math.max(1, restRemaining) * 1000;
    }

    const tick = () => {
      if (restEndAtRef.current === null) return;
      const remaining = Math.max(0, Math.ceil((restEndAtRef.current - Date.now()) / 1000));
      setRestRemaining(remaining);
      if (remaining <= 0) {
        restEndAtRef.current = null;
        setRestRunning(false);
        setRestExpiredOpen(true);
        playRestDoneChime();
        void sendForgeNotification({
          title: 'Rest Time Is Up',
          body: `${restLabelRef.current} rest timer finished — ready for your next set.`,
          tag: 'workout-rest-done',
          tool: 'workout',
        });
      }
    };

    tick();
    const intervalId = window.setInterval(tick, 500);
    const onVisibility = () => {
      if (document.visibilityState === 'visible') tick();
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', onVisibility);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [restRunning]);

  useEffect(() => {
    if (!restExpiredOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setRestExpiredOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [restExpiredOpen]);

  const startRestTimer = (seconds: number, exerciseName: string) => {
    const safeSeconds = Math.max(15, seconds);
    restEndAtRef.current = Date.now() + safeSeconds * 1000;
    setRestExpiredOpen(false);
    setRestRemaining(safeSeconds);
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

  const restMm = String(Math.floor(restRemaining / 60)).padStart(2, '0');
  const restSs = String(restRemaining % 60).padStart(2, '0');

  const prTotalCount = personalRecords.length;
  const totalLoggedSessions = workouts.length;
  const latestVolumeDisplay = workouts[0]
    ? Math.round(toDisplayWeight(workouts[0].totalVolumeKg, preferredWeightUnit)).toLocaleString()
    : '0';

  return (
    <div data-theme="dark" className="h-full overflow-y-auto overflow-x-hidden bg-transparent text-[#F3F1EE] dark-scheme">
      <AnimatedContent
        trigger="mount"
        distance={16}
        duration={0.45}
        stagger={0.05}
        scale={0.99}
        className="max-w-6xl mx-auto px-5 py-7 sm:px-8 sm:py-9 space-y-7"
      >
        {/* Smoked Glass Header */}
        <header className="rounded-3xl glass-board-workout p-6 sm:p-7 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-medium text-[#E89B3C]">
              <Dumbbell className="w-4 h-4" />
              <span>Maloxie Workout Log</span>
              <span aria-hidden="true">·</span>
              <span>{activeDeloadWeek ? 'Deload Week Active' : 'Standard Overload'}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#F3F1EE]">
              Strength &amp; Progressive Overload
            </h1>
            <p className="text-sm text-[#A39F99] max-w-xl">
              Track working sets, RPE, live rest timers, auto-detected PRs, and progressive overload templates.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="glass-lift px-4 py-2.5 rounded-2xl bg-white/6 border border-white/14 backdrop-blur-md text-xs">
              <div className="text-[#A39F99]">Sessions Logged</div>
              <div className="font-mono-num font-semibold text-base text-[#F3F1EE]">
                {totalLoggedSessions} · {prTotalCount} PRs
              </div>
            </div>
            <div className="glass-lift px-4 py-2.5 rounded-2xl glass-board-workout-accent text-xs">
              <div className="text-amber-100/80">Last Volume</div>
              <div className="font-mono-num font-semibold text-base text-[#F5AD52]">
                {latestVolumeDisplay} {preferredWeightUnit}
              </div>
            </div>

            <div className="flex items-center gap-1 p-1 rounded-2xl bg-white/6 border border-white/12 backdrop-blur-md">
              {(['kg', 'lbs'] as const).map((u) => (
                <ForgeButton
                  key={u}
                  size="xs"
                  radius={12}
                  tint={preferredWeightUnit === u ? '#E89B3C' : '#1B1B22'}
                  opacity={preferredWeightUnit === u ? 0.94 : 0.45}
                  onClick={() => onChangeWeightUnit(u)}
                  className={`text-xs font-semibold whitespace-nowrap shrink-0 ${
                    preferredWeightUnit === u ? 'text-[#1A0E04]' : 'text-[#A39F99] hover:text-[#F3F1EE]'
                  }`}
                >
                  {u.toUpperCase()}
                </ForgeButton>
              ))}
            </div>

            <ForgeButton
              size="sm"
              tint={activeDeloadWeek ? '#0284c7' : '#1B1B22'}
              opacity={activeDeloadWeek ? 0.85 : 0.85}
              onClick={() => onToggleDeloadWeek(!activeDeloadWeek)}
              className={`text-xs font-semibold whitespace-nowrap shrink-0 ${
                activeDeloadWeek ? 'text-white' : 'text-[#A39F99] hover:text-[#F3F1EE]'
              }`}
            >
              {activeDeloadWeek ? 'Deload Mode: ON' : 'Deload Mode: OFF'}
            </ForgeButton>
            {onOpenMaloxieAi && (
              <ForgeButton
                size="sm"
                tint="#ffffff"
                opacity={0.94}
                onClick={onOpenMaloxieAi}
                className="text-zinc-950 text-xs font-semibold whitespace-nowrap shrink-0"
              >
                <Sparkles className="w-3.5 h-3.5 shrink-0" />
                <span>Maloxie AI</span>
              </ForgeButton>
            )}
          </div>
        </header>

        {/* Sub-Navigation */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1 p-1.5 rounded-2xl glass-board-workout">
            {(
              [
                ['logger', 'Active Session'],
                ['history', 'History & Volume'],
                ['templates', 'Split Templates'],
                ['records', 'PRs & Goals'],
              ] as const
            ).map(([id, label]) => (
              <ForgeButton
                key={id}
                size="sm"
                radius={12}
                tint={tab === id ? '#E89B3C' : '#131318'}
                opacity={tab === id ? 0.94 : 0.45}
                onClick={() => setTab(id)}
                className={`text-xs font-semibold whitespace-nowrap shrink-0 ${
                  tab === id ? 'text-[#1A0E04]' : 'text-[#A39F99] hover:text-[#F3F1EE]'
                }`}
              >
                {label}
              </ForgeButton>
            ))}
          </div>

          {/* Live Rest Timer Glass Bar */}
          <div className="flex items-center gap-2 px-3.5 py-2 rounded-2xl glass-board-workout text-xs">
            <Clock className="w-3.5 h-3.5 text-[#E89B3C]" />
            <span className="text-[#A39F99] truncate max-w-[140px]">{restLabel}</span>
            <span className="font-mono-num font-semibold text-sm text-[#F3F1EE]">
              {restMm}:{restSs}
            </span>
            <ForgeIconButton
              iconSize="sm"
              tint="#1B1B22"
              opacity={0.85}
              onClick={() => {
                setRestExpiredOpen(false);
                if (restRemaining === 0) setRestRemaining(90);
                setRestRunning((r) => !r);
              }}
              className="text-[#F3F1EE]"
              aria-label={restRunning ? 'Pause rest timer' : 'Start rest timer'}
            >
              {restRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            </ForgeIconButton>
            <ForgeButton
              size="xs"
              tint="#1B1B22"
              opacity={0.85}
              onClick={() => {
                setRestExpiredOpen(false);
                setRestRemaining((prev) => prev + 30);
              }}
              className="font-mono-num text-[#E89B3C] font-semibold text-xs"
            >
              +30s
            </ForgeButton>
            <ForgeIconButton
              iconSize="sm"
              tint="#1B1B22"
              opacity={0.85}
              onClick={() => {
                setRestRunning(false);
                setRestRemaining(0);
                setRestExpiredOpen(false);
              }}
              className="text-[#A39F99] hover:text-[#F3F1EE]"
              aria-label="Reset rest timer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </ForgeIconButton>
          </div>
        </div>

        {savedNotice && (
          <div className="rounded-xl bg-emerald-500/15 border border-emerald-400/30 px-4 py-3 text-sm text-emerald-200 flex items-center justify-between gap-3">
            <span>{savedNotice}</span>
            <ForgeButton
              size="xs"
              tint="#10b981"
              opacity={0.28}
              onClick={() => setTab('history')}
              className="text-emerald-100 text-xs font-semibold shrink-0"
            >
              View History
            </ForgeButton>
          </div>
        )}

        {/* TAB 1: ACTIVE SESSION LOGGER */}
        {tab === 'logger' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-8 min-w-0 space-y-5">
              {/* Session Header Inputs */}
              <section className="rounded-3xl glass-board-workout p-5 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                  <label className="sm:col-span-12 xl:col-span-6 min-w-0 space-y-1 text-xs text-[#A39F99]">
                    <span>Workout Title</span>
                    <input
                      type="text"
                      value={sessionTitle}
                      maxLength={120}
                      onChange={(e) => setSessionTitle(e.target.value)}
                      className="w-full min-w-0 px-3 py-2 rounded-lg bg-[#1B1B22] border border-white/10 text-sm text-[#F3F1EE] focus:outline-none focus:border-[#E89B3C]"
                    />
                  </label>
                  <label className="sm:col-span-6 xl:col-span-3 min-w-0 space-y-1 text-xs text-[#A39F99]">
                    <span>Date</span>
                    <input
                      type="date"
                      value={sessionDate}
                      onChange={(e) => setSessionDate(e.target.value)}
                      className="block w-full min-w-0 max-w-full px-3 py-2 rounded-lg bg-[#1B1B22] border border-white/10 text-xs font-mono-num text-[#F3F1EE]"
                    />
                  </label>
                  <label className="sm:col-span-6 xl:col-span-3 min-w-0 space-y-1 text-xs text-[#A39F99]">
                    <span>Load Template</span>
                    <select
                      value=""
                      onChange={(e) => {
                        const found = templates.find((t) => t.id === e.target.value);
                        if (found) loadTemplateIntoSession(found);
                      }}
                      className="w-full min-w-0 px-3 py-2 rounded-lg bg-[#1B1B22] border border-white/10 text-xs text-[#F3F1EE]"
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
                  <label className="space-y-1 text-xs text-[#A39F99]">
                    <span>Readiness Energy ({energyLevel}/10)</span>
                    <input
                      type="range"
                      min={1}
                      max={10}
                      value={energyLevel}
                      onChange={(e) => setEnergyLevel(Number(e.target.value))}
                      className="w-full accent-[#E89B3C]"
                    />
                  </label>
                  <label className="space-y-1 text-xs text-[#A39F99]">
                    <span>Sleep Hours</span>
                    <input
                      type="number"
                      min={0}
                      max={24}
                      step={0.5}
                      value={sleepHours}
                      onChange={(e) => setSleepHours(Number(e.target.value))}
                      className="w-full px-3 py-1.5 rounded-lg bg-[#1B1B22] border border-white/10 text-xs font-mono-num text-[#F3F1EE]"
                    />
                  </label>
                  <label className="space-y-1 text-xs text-[#A39F99]">
                    <span>Mobility / Joint Notes</span>
                    <input
                      type="text"
                      value={injuryNotes}
                      maxLength={600}
                      onChange={(e) => setInjuryNotes(e.target.value)}
                      placeholder="Optional cue or stiffness note..."
                      className="w-full px-3 py-1.5 rounded-lg bg-[#1B1B22] border border-white/10 text-xs text-[#F3F1EE] placeholder:text-[#78736D]"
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
                  <section key={ex.id} className="rounded-3xl glass-board-workout p-5 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2 text-xs text-[#A39F99]">
                          <span>{ex.muscleGroup}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono-num">Rest {ex.restSeconds}s</span>
                          {pr && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-[#E89B3C] font-medium font-mono-num">
                                PR {toDisplayWeight(pr.bestWeightKg, preferredWeightUnit)} {preferredWeightUnit} ×{' '}
                                {pr.bestWeightReps} (e1RM {toDisplayWeight(pr.bestEstimated1RMKg, preferredWeightUnit)})
                              </span>
                            </>
                          )}
                        </div>
                        <h2 className="text-lg font-semibold text-[#F3F1EE] mt-0.5">{ex.name}</h2>
                      </div>

                      <div className="flex items-center gap-2">
                        <ForgeButton
                          size="xs"
                          tint="#1B1B22"
                          opacity={0.85}
                          onClick={() => startRestTimer(ex.restSeconds, ex.name)}
                          className="text-xs font-medium text-[#E89B3C] whitespace-nowrap shrink-0"
                        >
                          <Clock className="w-3.5 h-3.5" />
                          Start Rest
                        </ForgeButton>
                        <button
                          type="button"
                          onClick={() => setExercises((prev) => prev.filter((item) => item.id !== ex.id))}
                          className="p-1.5 rounded-lg text-[#78736D] hover:text-rose-300"
                          aria-label="Remove exercise"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-xs">
                        <thead>
                          <tr className="text-[#A39F99] border-b border-white/10">
                            <th className="py-2 pr-2 text-left font-medium">Set</th>
                            <th className="py-2 px-2 text-left font-medium">Weight ({preferredWeightUnit})</th>
                            <th className="py-2 px-2 text-left font-medium">Reps</th>
                            <th className="py-2 px-2 text-left font-medium">RPE</th>
                            <th className="py-2 px-2 text-right font-medium">e1RM</th>
                            <th className="py-2 pl-2 text-right font-medium">Done</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/10">
                          {ex.sets.map((s, idx) => {
                            const e1rm = calcE1RM(s.weightKg, s.reps);
                            return (
                              <tr key={s.id} className={s.completed ? 'bg-emerald-500/10' : ''}>
                                <td className="py-2 pr-2 font-mono-num text-[#A39F99]">{idx + 1}</td>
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
                                    className="w-20 px-2.5 py-1.5 rounded-lg bg-[#1B1B22] border border-white/10 font-mono-num text-[#F3F1EE]"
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
                                    className="w-16 px-2.5 py-1.5 rounded-lg bg-[#1B1B22] border border-white/10 font-mono-num text-[#F3F1EE]"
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
                                    className="w-16 px-2.5 py-1.5 rounded-lg bg-[#1B1B22] border border-white/10 font-mono-num text-[#F3F1EE]"
                                  />
                                </td>
                                <td className="py-2 px-2 text-right font-mono-num text-[#A39F99]">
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
                                          : 'border-white/20 text-[#A39F99] hover:border-white/40'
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
                                        className="p-1 text-[#78736D] hover:text-rose-300"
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

                    <ForgeButton
                      size="xs"
                      tint="#1B1B22"
                      opacity={0.85}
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
                      className="text-xs font-semibold text-[#E89B3C] hover:text-[#F5AD52]"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Add Set
                    </ForgeButton>
                  </section>
                );
              })}

              {/* Add Exercise Bar */}
              <section className="rounded-3xl glass-board-workout p-4 flex flex-wrap items-center gap-2.5">
                <select
                  value={newExName}
                  onChange={(e) => setNewExName(e.target.value)}
                  className="flex-1 min-w-[160px] px-3 py-2 rounded-lg bg-[#1B1B22] border border-white/10 text-xs text-[#F3F1EE]"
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
                  className="flex-1 min-w-[140px] px-3 py-2 rounded-lg bg-[#1B1B22] border border-white/10 text-xs text-[#F3F1EE] placeholder:text-[#78736D]"
                />
                <select
                  value={newExMuscle}
                  onChange={(e) => setNewExMuscle(e.target.value as MuscleGroup)}
                  className="min-w-0 px-3 py-2 rounded-lg bg-[#1B1B22] border border-white/10 text-xs text-[#F3F1EE]"
                >
                  {MUSCLE_GROUPS.map((mg) => (
                    <option key={mg} value={mg}>
                      {mg}
                    </option>
                  ))}
                </select>
                <ForgeButton
                  size="sm"
                  tint="#E89B3C"
                  opacity={0.94}
                  onClick={handleAddExercise}
                  className="text-[#1A0E04] text-xs font-semibold whitespace-nowrap shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add Exercise
                </ForgeButton>
              </section>
            </div>

            {/* Right Sidebar: Warmup + Summary + Save */}
            <div className="lg:col-span-4 space-y-5">
              <section className="rounded-3xl glass-board-workout p-5 space-y-4">
                <h2 className="text-base font-semibold text-[#F3F1EE]">Session Summary</h2>
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3 rounded-2xl bg-white/6 border border-white/12 backdrop-blur-md">
                    <div className="text-xs text-[#A39F99]">Completed Sets</div>
                    <div className="font-mono-num text-xl font-semibold text-[#F3F1EE] mt-0.5">
                      {liveMetrics.totalSets}
                    </div>
                  </div>
                  <div className="p-3 rounded-2xl bg-white/6 border border-white/12 backdrop-blur-md">
                    <div className="text-xs text-[#A39F99]">Checked Volume</div>
                    <div className="font-mono-num text-xl font-semibold text-[#E89B3C] mt-0.5">
                      {Math.round(toDisplayWeight(liveMetrics.totalVolumeKg, preferredWeightUnit)).toLocaleString()}{' '}
                      {preferredWeightUnit}
                    </div>
                  </div>
                </div>
                <ForgeButton
                  size="md"
                  fullWidth
                  tint="#E89B3C"
                  opacity={0.94}
                  onClick={handleFinishSession}
                  className="text-[#1A0E04] font-semibold text-sm"
                >
                  Save Workout &amp; Update PRs
                </ForgeButton>
              </section>

              <section className="rounded-3xl glass-board-workout p-5 space-y-3">
                <h2 className="text-base font-semibold text-[#F3F1EE]">Warm-Up &amp; Prep Checklist</h2>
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
                        className="w-full p-2.5 rounded-2xl bg-white/6 border border-white/12 backdrop-blur-md flex items-center gap-3 text-left text-xs"
                      >
                        <span
                          className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                            checked ? 'bg-[#E89B3C] border-[#E89B3C] text-[#1A0E04]' : 'border-white/25'
                          }`}
                        >
                          {checked && <Check className="w-3 h-3" />}
                        </span>
                        <span className={checked ? 'line-through text-[#78736D]' : 'text-[#F3F1EE]'}>{item}</span>
                      </button>
                    );
                  })}
                </div>
              </section>

              <section className="rounded-3xl glass-board-workout p-5 space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#E89B3C]">
                  <Activity className="w-4 h-4" />
                  <span>Top Active PRs</span>
                </div>
                <div className="divide-y divide-white/10 text-xs">
                  {personalRecords.slice(0, 4).map((pr) => (
                    <div key={pr.id} className="py-2 flex items-center justify-between gap-2">
                      <span className="text-[#F3F1EE] truncate">{pr.exerciseName}</span>
                      <span className="font-mono-num text-[#E89B3C] font-medium shrink-0">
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
            <section className="rounded-3xl glass-board-workout p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-lg font-semibold text-[#F3F1EE]">
                  Session Volume Trend ({preferredWeightUnit})
                </h2>
                <span className="text-xs text-[#A39F99] font-mono-num">Last {weeklyVolumeChart.length} workouts</span>
              </div>
              {weeklyVolumeChart.length === 0 ? (
                <p className="py-10 text-center text-sm text-[#A39F99]">Log a workout to view volume analytics.</p>
              ) : (
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={weeklyVolumeChart}>
                      <CartesianGrid stroke="rgba(255,255,255,0.08)" vertical={false} />
                      <XAxis dataKey="date" stroke="#a39f99" fontSize={12} />
                      <YAxis stroke="#a39f99" fontSize={12} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#1b1b22',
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
                <article key={w.id} className="rounded-3xl glass-board-workout p-5 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="text-xs text-[#A39F99] flex items-center gap-2">
                        <span className="font-mono-num">{formatShortDate(w.date)}</span>
                        <span aria-hidden="true">·</span>
                        <span>{w.isDeload ? 'Deload' : 'Overload'}</span>
                        <span aria-hidden="true">·</span>
                        <span>Energy {w.energyLevel}/10</span>
                      </div>
                      <h3 className="text-base font-semibold text-[#F3F1EE] mt-0.5">{w.title}</h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteWorkout(w.id)}
                      aria-label="Delete workout log"
                      className="p-1.5 text-[#78736D] hover:text-rose-300"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="flex items-center gap-4 text-xs font-mono-num text-[#E89B3C] font-medium">
                    <span>
                      {Math.round(toDisplayWeight(w.totalVolumeKg, preferredWeightUnit)).toLocaleString()}{' '}
                      {preferredWeightUnit}
                    </span>
                    <span>{w.totalSets} sets</span>
                    <span>{w.sleepHours}h sleep</span>
                  </div>

                  <div className="divide-y divide-white/10 text-xs">
                    {w.exercises.map((ex) => {
                      const topSet = ex.sets.reduce(
                        (best, cur) => (cur.weightKg > best.weightKg ? cur : best),
                        ex.sets[0],
                      );
                      return (
                        <div key={ex.id} className="py-2 flex items-center justify-between gap-2">
                          <span className="text-[#F3F1EE] truncate">{ex.name}</span>
                          <span className="font-mono-num text-[#A39F99] shrink-0">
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

        {/* TAB 3: SPLIT TEMPLATES */}
        {tab === 'templates' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 space-y-5">
              <section className="rounded-3xl glass-board-workout p-5 space-y-4">
                <h2 className="text-lg font-semibold text-[#F3F1EE]">Saved Split Templates</h2>
                <div className="space-y-3">
                  {templates.map((tpl) => (
                    <div key={tpl.id} className="p-4 rounded-2xl bg-white/6 border border-white/12 backdrop-blur-md space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="text-xs text-[#A39F99]">
                            {tpl.splitType} · {tpl.source === 'ai' ? 'Maloxie AI' : tpl.source}
                          </div>
                          <h3 className="text-base font-semibold text-[#F3F1EE]">{tpl.name}</h3>
                          {tpl.description && <p className="text-xs text-[#A39F99] mt-1">{tpl.description}</p>}
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <ForgeButton
                            size="xs"
                            tint="#E89B3C"
                            opacity={0.94}
                            onClick={() => loadTemplateIntoSession(tpl)}
                            className="text-[#1A0E04] text-xs font-semibold whitespace-nowrap shrink-0"
                          >
                            Start Workout
                          </ForgeButton>
                          <button
                            type="button"
                            onClick={() => onDeleteTemplate(tpl.id)}
                            className="p-1.5 text-[#78736D] hover:text-rose-300"
                            aria-label="Delete template"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                      <div className="text-xs text-[#A39F99] flex flex-wrap gap-x-4 gap-y-1 font-mono-num">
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
                className="rounded-3xl glass-board-workout p-5 space-y-3"
              >
                <h3 className="text-base font-semibold text-[#F3F1EE]">Save Current Session as Template</h3>
                <div className="flex flex-wrap gap-2">
                  <input
                    type="text"
                    value={tplName}
                    maxLength={100}
                    onChange={(e) => setTplName(e.target.value)}
                    placeholder="Template name (e.g. Upper Body Power)..."
                    className="flex-1 min-w-[160px] px-3 py-2 rounded-lg bg-[#1B1B22] border border-white/10 text-xs text-[#F3F1EE] placeholder:text-[#78736D]"
                  />
                  <select
                    value={tplSplit}
                    onChange={(e) => setTplSplit(e.target.value as WorkoutTemplateItem['splitType'])}
                    className="px-3 py-2 rounded-lg bg-[#1B1B22] border border-white/10 text-xs text-[#F3F1EE]"
                  >
                    {(['Push', 'Pull', 'Legs', 'Full Body', 'Upper', 'Lower', 'Custom'] as const).map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                  <ForgeButton
                    type="submit"
                    size="sm"
                    tint="#E89B3C"
                    opacity={0.94}
                    className="text-[#1A0E04] text-xs font-semibold whitespace-nowrap shrink-0"
                  >
                    Save Template
                  </ForgeButton>
                </div>
                <input
                  type="text"
                  value={tplDesc}
                  maxLength={300}
                  onChange={(e) => setTplDesc(e.target.value)}
                  placeholder="Optional focus description..."
                  className="w-full px-3 py-2 rounded-lg bg-[#1B1B22] border border-white/10 text-xs text-[#F3F1EE] placeholder:text-[#78736D]"
                />
              </form>
            </div>

            <section className="lg:col-span-5 rounded-3xl glass-board-workout p-5 space-y-3 h-fit">
              <div className="flex items-center gap-2 text-[#E89B3C] font-semibold text-sm">
                <Sparkles className="w-4 h-4" />
                <span>Need a data-calibrated split?</span>
              </div>
              <p className="text-xs text-[#A39F99] leading-relaxed">
                Maloxie AI reads your logged workouts, muscle-group balance, sleep average, deload status, and PRs to
                build templates you can launch directly here.
              </p>
              {onOpenMaloxieAi && (
                <ForgeButton
                  size="md"
                  fullWidth
                  tint="#ffffff"
                  opacity={0.94}
                  onClick={onOpenMaloxieAi}
                  className="text-zinc-950 font-semibold text-xs"
                >
                  Open Maloxie AI
                </ForgeButton>
              )}
            </section>
          </div>
        )}

        {/* TAB 4: PERSONAL RECORDS & GOALS */}
        {tab === 'records' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <section className="lg:col-span-7 min-w-0 rounded-3xl glass-board-workout p-5 space-y-4">
              <div className="flex items-center gap-2">
                <Trophy className="w-5 h-5 text-[#E89B3C]" />
                <h2 className="text-lg font-semibold text-[#F3F1EE]">Personal Record Ledger</h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="text-[#A39F99] border-b border-white/10">
                      <th className="py-2 pr-3 text-left">Exercise</th>
                      <th className="py-2 px-2 text-left">Muscle</th>
                      <th className="py-2 px-2 text-right">Best Set</th>
                      <th className="py-2 px-2 text-right">Est. 1RM</th>
                      <th className="py-2 pl-2 text-right">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10">
                    {personalRecords.map((pr) => (
                      <tr key={pr.id}>
                        <td className="py-2.5 pr-3 font-medium text-[#F3F1EE]">{pr.exerciseName}</td>
                        <td className="py-2.5 px-2 text-[#A39F99]">{pr.muscleGroup}</td>
                        <td className="py-2.5 px-2 text-right font-mono-num text-[#F3F1EE]">
                          {toDisplayWeight(pr.bestWeightKg, preferredWeightUnit)} {preferredWeightUnit} × {pr.bestWeightReps}
                        </td>
                        <td className="py-2.5 px-2 text-right font-mono-num font-semibold text-[#E89B3C]">
                          {toDisplayWeight(pr.bestEstimated1RMKg, preferredWeightUnit)} {preferredWeightUnit}
                        </td>
                        <td className="py-2.5 pl-2 text-right font-mono-num text-[#A39F99]">
                          {formatShortDate(pr.achievedAt)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <section className="lg:col-span-5 min-w-0 rounded-3xl glass-board-workout p-5 space-y-4">
              <div className="flex items-center gap-2">
                <Target className="w-5 h-5 text-[#E89B3C]" />
                <h2 className="text-lg font-semibold text-[#F3F1EE]">Strength Milestones</h2>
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
                  className="w-full min-w-0 px-3 py-2 rounded-lg bg-[#1B1B22] border border-white/10 text-[#F3F1EE] placeholder:text-[#78736D]"
                />
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={goalExercise}
                    onChange={(e) => setGoalExercise(e.target.value)}
                    className="w-full min-w-0 px-2.5 py-2 rounded-lg bg-[#1B1B22] border border-white/10 text-[#F3F1EE]"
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
                    className="w-full min-w-0 px-2.5 py-2 rounded-lg bg-[#1B1B22] border border-white/10 text-[#F3F1EE]"
                  >
                    <option value="weight">Working Weight</option>
                    <option value="e1rm">Estimated 1RM</option>
                    <option value="volume">Session Volume</option>
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <label className="min-w-0 space-y-1 text-[#A39F99]">
                    <span>Start ({preferredWeightUnit})</span>
                    <input
                      type="number"
                      value={goalStart}
                      onChange={(e) => setGoalStart(e.target.value)}
                      placeholder={`Start (${preferredWeightUnit})`}
                      className="w-full min-w-0 px-2.5 py-2 rounded-lg bg-[#1B1B22] border border-white/10 font-mono-num text-[#F3F1EE]"
                    />
                  </label>
                  <label className="min-w-0 space-y-1 text-[#A39F99]">
                    <span>Target ({preferredWeightUnit})</span>
                    <input
                      type="number"
                      value={goalTarget}
                      onChange={(e) => setGoalTarget(e.target.value)}
                      placeholder={`Target (${preferredWeightUnit})`}
                      className="w-full min-w-0 px-2.5 py-2 rounded-lg bg-[#1B1B22] border border-white/10 font-mono-num text-[#F3F1EE]"
                    />
                  </label>
                  <label className="col-span-2 min-w-0 space-y-1 text-[#A39F99]">
                    <span>Target Date</span>
                    <input
                      type="date"
                      value={goalDate}
                      onChange={(e) => setGoalDate(e.target.value)}
                      className="block w-full min-w-0 max-w-full px-2.5 py-2 rounded-lg bg-[#1B1B22] border border-white/10 font-mono-num text-[#F3F1EE]"
                    />
                  </label>
                </div>
                <ForgeButton
                  type="submit"
                  size="md"
                  fullWidth
                  tint="#E89B3C"
                  opacity={0.94}
                  className="text-[#1A0E04] font-semibold whitespace-nowrap shrink-0"
                >
                  Add Strength Goal
                </ForgeButton>
              </form>

              <div className="space-y-2.5">
                {trainingGoals.map((g) => (
                  <div key={g.id} className="p-3.5 rounded-2xl bg-white/6 border border-white/12 backdrop-blur-md space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-xs text-[#A39F99]">
                          {g.exerciseName} · Target {formatShortDate(g.targetDate)}
                        </div>
                        <div className="text-sm font-semibold text-[#F3F1EE]">{g.title}</div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {g.status === 'active' ? (
                          <ForgeButton
                            size="xs"
                            tint="#10b981"
                            opacity={0.25}
                            onClick={() => onAchieveGoal(g.id)}
                            className="text-emerald-200 text-[11px] font-semibold"
                          >
                            Mark Achieved
                          </ForgeButton>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-emerald-300 text-xs font-medium">
                            <Award className="w-3.5 h-3.5" />
                            Achieved
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => onDeleteGoal(g.id)}
                          className="p-1 text-[#78736D] hover:text-rose-300"
                          aria-label="Delete goal"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    <div className="text-xs font-mono-num text-[#E89B3C] font-medium">
                      {toDisplayWeight(g.startValue, preferredWeightUnit)} →{' '}
                      {toDisplayWeight(g.targetValue, preferredWeightUnit)} {preferredWeightUnit}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}
      </AnimatedContent>

      {/* Rest Timer Finished Pop Block */}
      {createPortal(
        <AnimatePresence>
          {restExpiredOpen && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              onClick={() => setRestExpiredOpen(false)}
              className="fixed inset-0 z-[60] bg-black/55 backdrop-blur-sm flex items-center justify-center p-4"
            >
            <motion.div
              role="alertdialog"
              aria-modal="true"
              aria-labelledby="rest-timer-finished-title"
              initial={{ opacity: 0, scale: 0.92, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 8 }}
              transition={{ type: 'spring', stiffness: 420, damping: 30 }}
              onClick={(e) => e.stopPropagation()}
              className="max-w-sm w-full rounded-3xl glass-board-workout border border-[#E89B3C]/45 p-6 space-y-4 shadow-2xl"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl glass-board-workout-accent flex items-center justify-center text-[#E89B3C] shrink-0">
                    <Clock className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-[#E89B3C]">
                      Rest Complete
                    </div>
                    <h2
                      id="rest-timer-finished-title"
                      className="text-xl font-bold text-[#F3F1EE] tracking-tight"
                    >
                      Time is up
                    </h2>
                  </div>
                </div>
                <ForgeIconButton
                  iconSize="sm"
                  tint="#1B1B22"
                  opacity={0.85}
                  onClick={() => setRestExpiredOpen(false)}
                  aria-label="Close rest alert"
                  className="text-[#A39F99] hover:text-[#F3F1EE] shrink-0"
                >
                  <X className="w-4 h-4" />
                </ForgeIconButton>
              </div>

              <p className="text-sm text-[#C7C2BA] leading-relaxed">
                Your rest timer for <span className="font-semibold text-[#F3F1EE]">{restLabel}</span> has finished.
                Step back under the bar when you&apos;re ready.
              </p>

              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                <ForgeButton
                  size="md"
                  tint="#E89B3C"
                  opacity={0.95}
                  onClick={() => setRestExpiredOpen(false)}
                  className="flex-1 text-[#1A0E04] font-semibold text-xs whitespace-nowrap"
                >
                  Back to Set
                </ForgeButton>
                <ForgeButton
                  size="md"
                  tint="#1B1B22"
                  opacity={0.9}
                  onClick={() => {
                    setRestExpiredOpen(false);
                    setRestRemaining(30);
                    setRestRunning(true);
                  }}
                  className="text-[#F3F1EE] font-semibold text-xs whitespace-nowrap shrink-0"
                >
                  +30s Rest
                </ForgeButton>
              </div>
            </motion.div>
          </motion.div>
          )}
        </AnimatePresence>,
        document.body,
      )}
    </div>
  );
}
