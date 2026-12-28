import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Award,
  BookOpen,
  Calendar,
  Check,
  Clock,
  GraduationCap,
  Pause,
  Play,
  Plus,
  Printer,
  RotateCcw,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type { StudyPlannerState, StudyTask } from '../types/forge';
import { formatShortDate, getMondayIso, getTodayIso } from '../data/seedData';
import { sendForgeNotification } from '../lib/notifications';
import { ForgeButton, ForgeIconButton } from './ForgeButton';
import AnimatedContent from '@/components/AnimatedContent';

function playPomodoroDoneChime() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    [587.33, 783.99, 987.77].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.14);
      gain.gain.setValueAtTime(0.0001, now + idx * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.11, now + idx * 0.14 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.14 + 0.28);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.14);
      osc.stop(now + idx * 0.14 + 0.3);
    });
    window.setTimeout(() => {
      void ctx.close().catch(() => {});
    }, 800);
  } catch {
    // Ignore audio errors if Web Audio is blocked
  }
}

interface StudyPlannerViewProps {
  state: StudyPlannerState;
  onChange: (next: StudyPlannerState) => void;
  onOpenMaloxieAi?: () => void;
}

type StudyTab = 'today' | 'pomodoro' | 'courses' | 'exams' | 'review';

export function StudyPlannerView({ state, onChange, onOpenMaloxieAi }: StudyPlannerViewProps) {
  const today = getTodayIso();
  const monday = getMondayIso(today);

  const [tab, setTab] = useState<StudyTab>('today');
  const [selectedDate, setSelectedDate] = useState(today);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskSubject, setNewTaskSubject] = useState(state.subjects[0]?.id || '');
  const [newTaskPriority, setNewTaskPriority] = useState<StudyTask['priority']>('high');

  const [blockTitle, setBlockTitle] = useState('');
  const [blockStart, setBlockStart] = useState('14:00');
  const [blockEnd, setBlockEnd] = useState('15:30');
  const [blockSubject, setBlockSubject] = useState(state.subjects[0]?.id || '');

  // Pomodoro Timer
  const [timerMode, setTimerMode] = useState<'focus' | 'short' | 'long'>('focus');
  const [secondsLeft, setSecondsLeft] = useState(state.pomodoroSettings.focusMin * 60);
  const [running, setRunning] = useState(false);
  const [pomodoroSubject, setPomodoroSubject] = useState(state.subjects[0]?.id || '');
  const [pomodoroNote, setPomodoroNote] = useState('');
  const [pomodoroEndedInfo, setPomodoroEndedInfo] = useState<{
    mode: 'focus' | 'short' | 'long';
    minutes: number;
    subjectLabel: string;
    note: string;
    endedAt: string;
  } | null>(null);

  // New Course / Grade / Exam inputs
  const [courseName, setCourseName] = useState('');
  const [courseCode, setCourseCode] = useState('');
  const [gradeLabel, setGradeLabel] = useState('');
  const [gradeScore, setGradeScore] = useState('');
  const [gradeWeight, setGradeWeight] = useState('');
  const [gradeSubjectId, setGradeSubjectId] = useState(state.subjects[0]?.id || '');

  const [examTitle, setExamTitle] = useState('');
  const [examDate, setExamDate] = useState(today);
  const [examSubjectId, setExamSubjectId] = useState(state.subjects[0]?.id || '');
  const [examTopics, setExamTopics] = useState('');

  const [winInput, setWinInput] = useState('');

  const pomodoroEndAtRef = useRef<number | null>(null);
  const pomodoroContextRef = useRef({
    timerMode,
    pomodoroSubject,
    pomodoroNote,
    pomodoroSettings: state.pomodoroSettings,
    subjects: state.subjects,
  });
  pomodoroContextRef.current = {
    timerMode,
    pomodoroSubject,
    pomodoroNote,
    pomodoroSettings: state.pomodoroSettings,
    subjects: state.subjects,
  };

  useEffect(() => {
    if (!running) {
      pomodoroEndAtRef.current = null;
      return;
    }

    if (pomodoroEndAtRef.current === null) {
      pomodoroEndAtRef.current = Date.now() + Math.max(1, secondsLeft) * 1000;
    }

    const tick = () => {
      if (pomodoroEndAtRef.current === null) return;
      const remaining = Math.max(0, Math.ceil((pomodoroEndAtRef.current - Date.now()) / 1000));
      setSecondsLeft(remaining);
      if (remaining <= 0) {
        pomodoroEndAtRef.current = null;
        setRunning(false);
        const ctx = pomodoroContextRef.current;
        const mins =
          ctx.timerMode === 'focus'
            ? ctx.pomodoroSettings.focusMin
            : ctx.timerMode === 'short'
            ? ctx.pomodoroSettings.shortBreakMin
            : ctx.pomodoroSettings.longBreakMin;
        const sub = ctx.subjects.find((s) => s.id === ctx.pomodoroSubject);
        const subjectLabel = sub ? `${sub.code} — ${sub.name}` : 'General Study';
        const note = ctx.pomodoroNote.trim();
        setPomodoroEndedInfo({
          mode: ctx.timerMode,
          minutes: mins,
          subjectLabel,
          note,
          endedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        });
        playPomodoroDoneChime();
        void sendForgeNotification({
          title:
            ctx.timerMode === 'focus'
              ? 'Pomodoro Time Ended'
              : ctx.timerMode === 'short'
              ? 'Short Break Ended'
              : 'Long Break Ended',
          body: `${mins} min · ${subjectLabel}${note ? ` (${note})` : ''}`,
          tag: 'pomodoro-done',
          tool: 'planner',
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
  }, [running]);

  useEffect(() => {
    if (!pomodoroEndedInfo) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setPomodoroEndedInfo(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [pomodoroEndedInfo]);

  const switchTimerMode = (mode: 'focus' | 'short' | 'long') => {
    pomodoroEndAtRef.current = null;
    setRunning(false);
    setPomodoroEndedInfo(null);
    setTimerMode(mode);
    const mins =
      mode === 'focus'
        ? state.pomodoroSettings.focusMin
        : mode === 'short'
        ? state.pomodoroSettings.shortBreakMin
        : state.pomodoroSettings.longBreakMin;
    setSecondsLeft(mins * 60);
  };

  const logCurrentSession = () => {
    const mins =
      timerMode === 'focus'
        ? state.pomodoroSettings.focusMin
        : timerMode === 'short'
        ? state.pomodoroSettings.shortBreakMin
        : state.pomodoroSettings.longBreakMin;
    const nextSession = {
      id: `ses-${Date.now()}`,
      date: today,
      subjectId: pomodoroSubject || state.subjects[0]?.id || 'sub-1',
      minutes: mins,
      mode: timerMode === 'focus' ? ('pomodoro' as const) : ('deep_work' as const),
      note: pomodoroNote.trim() || 'Focused study block',
    };
    onChange({
      ...state,
      sessions: [nextSession, ...state.sessions],
    });
    setPomodoroNote('');
    switchTimerMode(timerMode);
  };

  const todayEntry = state.dailyEntries[selectedDate] || {
    top3: ['', '', ''],
    energy: 7,
    reflection: '',
  };

  const weeklyReview = state.weeklyReviews[monday] || {
    wins: '',
    blockers: '',
    nextWeekFocus: '',
  };

  const todayFocusMinutes = useMemo(
    () => state.sessions.filter((s) => s.date === selectedDate).reduce((sum, s) => sum + s.minutes, 0),
    [state.sessions, selectedDate],
  );

  const weightedAverage = useMemo(() => {
    const totalW = state.grades.reduce((s, g) => s + g.weightPct, 0);
    if (totalW <= 0) return null;
    const weighted = state.grades.reduce((s, g) => s + (g.score / g.maxScore) * 100 * g.weightPct, 0);
    return (weighted / totalW).toFixed(1);
  }, [state.grades]);

  const subjectById = (id: string) => state.subjects.find((s) => s.id === id);

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;
    const task: StudyTask = {
      id: `st-${Date.now()}`,
      title: newTaskTitle.trim(),
      subjectId: newTaskSubject || state.subjects[0]?.id || '',
      dueDate: selectedDate,
      priority: newTaskPriority,
      completed: false,
      estimatedMinutes: 45,
    };
    onChange({ ...state, tasks: [task, ...state.tasks] });
    setNewTaskTitle('');
  };

  const handleAddTimeBlock = (e: React.FormEvent) => {
    e.preventDefault();
    if (!blockTitle.trim()) return;
    onChange({
      ...state,
      timeBlocks: [
        ...state.timeBlocks,
        {
          id: `tb-${Date.now()}`,
          date: selectedDate,
          startTime: blockStart,
          endTime: blockEnd,
          title: blockTitle.trim(),
          subjectId: blockSubject || state.subjects[0]?.id || '',
          completed: false,
        },
      ].sort((a, b) => a.startTime.localeCompare(b.startTime)),
    });
    setBlockTitle('');
  };

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const ss = String(secondsLeft % 60).padStart(2, '0');

  const dayBlocks = state.timeBlocks.filter((b) => b.date === selectedDate);

  return (
    <div data-theme="light" className="h-full overflow-y-auto overflow-x-hidden bg-transparent text-[#1F1215] [color-scheme:light]">
      <AnimatedContent
        trigger="mount"
        distance={16}
        duration={0.45}
        stagger={0.05}
        scale={0.99}
        className="max-w-6xl mx-auto px-5 py-7 sm:px-8 sm:py-9 space-y-7 print:visible"
      >
        {/* Editorial Glass Header */}
        <header className="rounded-3xl glass-board-study text-[#1F1215] p-6 sm:p-7 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5 print-surface">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-medium text-[#7F011F]">
              <GraduationCap className="w-4 h-4" />
              <span>Maloxie Study Planner</span>
              <span aria-hidden="true">·</span>
              <span>{formatShortDate(selectedDate)}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#1F1215]">Academic Workspace</h1>
            <p className="text-sm text-[#5C4348] max-w-xl">
              Time-blocked schedule, Pomodoro focus sessions, weighted grade ledger, and printable sheets.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 no-print">
            <div className="glass-lift px-4 py-2.5 rounded-2xl bg-[#FFF9EB]/65 border border-white/75 backdrop-blur-md text-xs shadow-xs">
              <div className="text-[#6E5258]">Today Focus</div>
              <div className="font-mono-num font-semibold text-base text-[#1F1215]">
                {(todayFocusMinutes / 60).toFixed(1)}h / {state.dailyStudyGoalHours}h
              </div>
            </div>
            <div className="glass-lift px-4 py-2.5 rounded-2xl glass-board-study-accent text-xs text-white">
              <div className="text-rose-100/85">Weighted Avg</div>
              <div className="font-mono-num font-semibold text-base text-white">
                {weightedAverage ? `${weightedAverage}%` : '—'}
              </div>
            </div>
            <ForgeButton
              size="md"
              tint="#7F011F"
              opacity={0.92}
              onClick={() => window.print()}
              className="text-white font-semibold text-xs whitespace-nowrap shrink-0"
            >
              <Printer className="w-3.5 h-3.5" />
              Print Sheet
            </ForgeButton>
            {onOpenMaloxieAi && (
              <ForgeButton
                size="md"
                tint="#09090b"
                opacity={0.92}
                onClick={onOpenMaloxieAi}
                className="text-white font-semibold text-xs whitespace-nowrap shrink-0"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Maloxie AI
              </ForgeButton>
            )}
          </div>
        </header>

        {/* Sub-Navigation */}
        <div className="flex flex-wrap items-center justify-between gap-3 no-print">
          <div className="flex flex-wrap items-center gap-1 p-1.5 rounded-2xl glass-board-study">
            {(
              [
                ['today', 'Today & Schedule'],
                ['pomodoro', 'Pomodoro Focus'],
                ['courses', 'Courses & Grades'],
                ['exams', 'Exams & Resources'],
                ['review', 'Weekly Review'],
              ] as const
            ).map(([id, label]) => (
              <ForgeButton
                key={id}
                size="sm"
                radius={12}
                tint={tab === id ? '#7F011F' : '#F3E7C8'}
                opacity={tab === id ? 0.92 : 0.45}
                onClick={() => setTab(id)}
                className={`text-xs font-semibold whitespace-nowrap shrink-0 ${
                  tab === id ? 'text-white' : 'text-[#5C4348] hover:text-[#1F1215]'
                }`}
              >
                {label}
              </ForgeButton>
            ))}
          </div>

          <label className="inline-flex items-center gap-2 text-xs font-medium text-[#5C4348]">
            <Calendar className="w-3.5 h-3.5 text-[#7F011F]" />
            <span>Date</span>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="w-auto min-w-0 max-w-full px-2.5 py-1.5 rounded-xl bg-[#FFFDF7]/70 backdrop-blur-md border border-[#E2D0A4]/80 text-xs font-mono-num text-[#1F1215]"
            />
          </label>
        </div>

        {/* TODAY & SCHEDULE */}
        {tab === 'today' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left: Top 3 Priorities + Task Queue */}
            <div className="lg:col-span-7 space-y-6">
              <section className="rounded-3xl glass-board-study p-5 space-y-4 print-surface">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-lg font-semibold text-[#1F1215]">Daily Top 3 Priorities</h2>
                  <div className="flex items-center gap-2 text-xs text-[#5C4348]">
                    <span>Energy</span>
                    <input
                      type="range"
                      min={1}
                      max={10}
                      value={todayEntry.energy}
                      onChange={(e) =>
                        onChange({
                          ...state,
                          dailyEntries: {
                            ...state.dailyEntries,
                            [selectedDate]: { ...todayEntry, energy: Number(e.target.value) },
                          },
                        })
                      }
                      className="accent-[#7F011F] w-20"
                    />
                    <span className="font-mono-num font-semibold text-[#7F011F]">{todayEntry.energy}/10</span>
                  </div>
                </div>
                <div className="space-y-2">
                  {[0, 1, 2].map((idx) => (
                    <div key={idx} className="flex items-center gap-3">
                      <span className="w-6 h-6 rounded-md bg-[#7F011F]/12 text-[#7F011F] font-mono-num text-xs font-semibold flex items-center justify-center shrink-0">
                        {idx + 1}
                      </span>
                      <input
                        type="text"
                        value={todayEntry.top3[idx] || ''}
                        placeholder={`Priority #${idx + 1} for ${formatShortDate(selectedDate)}...`}
                        onChange={(e) => {
                          const nextTop = [...todayEntry.top3];
                          nextTop[idx] = e.target.value;
                          onChange({
                            ...state,
                            dailyEntries: {
                              ...state.dailyEntries,
                              [selectedDate]: { ...todayEntry, top3: nextTop },
                            },
                          });
                        }}
                        className="flex-1 min-w-0 px-3 py-2 rounded-lg bg-[#F5EBD0]/70 border border-[#E2D0A4] text-sm text-[#1F1215] placeholder:text-[#6E5258]/60 focus:outline-none focus:border-[#7F011F]"
                      />
                    </div>
                  ))}
                </div>
              </section>

              <section className="rounded-3xl glass-board-study p-5 space-y-4 print-surface min-w-0">
                <h2 className="text-lg font-semibold text-[#1F1215]">Study Task Queue</h2>
                <form onSubmit={handleAddTask} className="flex flex-wrap gap-2 no-print">
                  <input
                    type="text"
                    value={newTaskTitle}
                    onChange={(e) => setNewTaskTitle(e.target.value)}
                    placeholder="Add assignment reading or problem set..."
                    className="flex-1 min-w-[160px] px-3 py-2 rounded-lg bg-[#F5EBD0]/70 border border-[#E2D0A4] text-sm text-[#1F1215] placeholder:text-[#6E5258]/60 focus:outline-none focus:border-[#7F011F]"
                  />
                  <select
                    value={newTaskSubject}
                    onChange={(e) => setNewTaskSubject(e.target.value)}
                    className="px-3 py-2 rounded-lg bg-[#F5EBD0]/70 border border-[#E2D0A4] text-xs font-medium text-[#1F1215]"
                  >
                    {state.subjects.map((sub) => (
                      <option key={sub.id} value={sub.id}>
                        {sub.code}
                      </option>
                    ))}
                  </select>
                  <select
                    value={newTaskPriority}
                    onChange={(e) => setNewTaskPriority(e.target.value as StudyTask['priority'])}
                    className="px-3 py-2 rounded-lg bg-[#F5EBD0]/70 border border-[#E2D0A4] text-xs font-medium text-[#1F1215]"
                  >
                    <option value="high">High</option>
                    <option value="medium">Medium</option>
                    <option value="low">Low</option>
                  </select>
                  <ForgeButton
                    type="submit"
                    size="sm"
                    tint="#7F011F"
                    opacity={0.92}
                    className="text-white text-xs font-semibold whitespace-nowrap shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add Task
                  </ForgeButton>
                </form>

                <div className="divide-y divide-[#E5D6B3]">
                  {state.tasks.length === 0 ? (
                    <p className="py-6 text-sm text-[#6E5258] text-center">No study tasks queued yet.</p>
                  ) : (
                    state.tasks.map((task) => {
                      const sub = subjectById(task.subjectId);
                      return (
                        <div key={task.id} className="py-3 flex items-center justify-between gap-3">
                          <button
                            type="button"
                            onClick={() =>
                              onChange({
                                ...state,
                                tasks: state.tasks.map((t) =>
                                  t.id === task.id ? { ...t, completed: !t.completed } : t,
                                ),
                              })
                            }
                            className="flex items-center gap-3 text-left min-w-0 flex-1"
                          >
                            <span
                              className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition ${
                                task.completed
                                  ? 'bg-[#2D5F4E] border-[#2D5F4E] text-white'
                                  : 'border-[#CBB684]'
                              }`}
                            >
                              {task.completed && <Check className="w-3.5 h-3.5" />}
                            </span>
                            <div className="min-w-0">
                              <div
                                className={`text-sm font-medium truncate ${
                                  task.completed ? 'line-through text-[#6E5258]/60' : 'text-[#1F1215]'
                                }`}
                              >
                                {task.title}
                              </div>
                              <div className="text-xs text-[#6E5258] flex items-center gap-2">
                                <span>{sub ? `${sub.code}` : 'General'}</span>
                                <span aria-hidden="true">·</span>
                                <span className="capitalize">{task.priority} priority</span>
                                <span aria-hidden="true">·</span>
                                <span className="font-mono-num">{formatShortDate(task.dueDate)}</span>
                              </div>
                            </div>
                          </button>
                          <button
                            type="button"
                            aria-label="Delete task"
                            onClick={() =>
                              onChange({ ...state, tasks: state.tasks.filter((t) => t.id !== task.id) })
                            }
                            className="p-1.5 text-[#6E5258]/60 hover:text-[#7F011F] transition no-print"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      );
                    })
                  )}
                </div>
              </section>
            </div>

            {/* Right: Time Blocks */}
            <div className="lg:col-span-5 space-y-6">
              <section className="rounded-3xl glass-board-study p-5 space-y-4 print-surface">
                <h2 className="text-lg font-semibold text-[#1F1215]">Time-Blocked Schedule</h2>
                <form onSubmit={handleAddTimeBlock} className="space-y-2 no-print">
                  <input
                    type="text"
                    value={blockTitle}
                    onChange={(e) => setBlockTitle(e.target.value)}
                    placeholder="Focus block title..."
                    className="w-full px-3 py-2 rounded-lg bg-[#F5EBD0]/70 border border-[#E2D0A4] text-sm text-[#1F1215] placeholder:text-[#6E5258]/60 focus:outline-none focus:border-[#7F011F]"
                  />
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="time"
                      value={blockStart}
                      onChange={(e) => setBlockStart(e.target.value)}
                      className="w-auto min-w-0 px-2.5 py-1.5 rounded-lg bg-[#F5EBD0]/70 border border-[#E2D0A4] text-xs font-mono-num text-[#1F1215]"
                    />
                    <span className="text-xs text-[#6E5258]">to</span>
                    <input
                      type="time"
                      value={blockEnd}
                      onChange={(e) => setBlockEnd(e.target.value)}
                      className="w-auto min-w-0 px-2.5 py-1.5 rounded-lg bg-[#F5EBD0]/70 border border-[#E2D0A4] text-xs font-mono-num text-[#1F1215]"
                    />
                    <select
                      value={blockSubject}
                      onChange={(e) => setBlockSubject(e.target.value)}
                      className="flex-1 min-w-[88px] px-2.5 py-1.5 rounded-lg bg-[#F5EBD0]/70 border border-[#E2D0A4] text-xs text-[#1F1215]"
                    >
                      {state.subjects.map((sub) => (
                        <option key={sub.id} value={sub.id}>
                          {sub.code}
                        </option>
                      ))}
                    </select>
                    <ForgeButton
                      type="submit"
                      size="sm"
                      tint="#7F011F"
                      opacity={0.92}
                      className="text-white text-xs font-semibold whitespace-nowrap shrink-0"
                    >
                      Schedule
                    </ForgeButton>
                  </div>
                </form>

                <div className="space-y-2">
                  {dayBlocks.length === 0 ? (
                    <p className="py-5 text-sm text-[#6E5258] text-center">
                      No blocks scheduled for {formatShortDate(selectedDate)}.
                    </p>
                  ) : (
                    dayBlocks.map((blk) => {
                      const sub = subjectById(blk.subjectId);
                      return (
                        <div
                          key={blk.id}
                          className="p-3 rounded-2xl bg-[#F5EBD0]/50 backdrop-blur-md border border-white/60 flex items-center justify-between gap-3"
                        >
                          <button
                            type="button"
                            onClick={() =>
                              onChange({
                                ...state,
                                timeBlocks: state.timeBlocks.map((b) =>
                                  b.id === blk.id ? { ...b, completed: !b.completed } : b,
                                ),
                              })
                            }
                            className="flex items-center gap-3 text-left min-w-0 flex-1"
                          >
                            <span
                              className="w-2.5 h-2.5 rounded-full shrink-0"
                              style={{ backgroundColor: sub?.color || '#7F011F' }}
                            />
                            <div className="min-w-0">
                              <div
                                className={`text-sm font-medium truncate ${
                                  blk.completed ? 'line-through text-[#6E5258]/60' : 'text-[#1F1215]'
                                }`}
                              >
                                {blk.title}
                              </div>
                              <div className="text-xs font-mono-num text-[#6E5258]">
                                {blk.startTime} – {blk.endTime} · {sub?.code || 'Study'}
                              </div>
                            </div>
                          </button>
                          <button
                            type="button"
                            aria-label="Remove block"
                            onClick={() =>
                              onChange({
                                ...state,
                                timeBlocks: state.timeBlocks.filter((b) => b.id !== blk.id),
                              })
                            }
                            className="p-1 text-[#6E5258]/60 hover:text-[#7F011F] no-print"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      );
                    })
                  )}
                </div>
              </section>
            </div>
          </div>
        )}

        {/* POMODORO FOCUS */}
        {tab === 'pomodoro' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <section className="lg:col-span-6 rounded-3xl glass-board-study p-6 sm:p-8 flex flex-col items-center text-center space-y-6">
              <div className="flex flex-wrap justify-center items-center gap-1 p-1.5 rounded-2xl bg-[#F3E7C8]/65 backdrop-blur-md border border-white/60">
                {(
                  [
                    ['focus', `Focus (${state.pomodoroSettings.focusMin}m)`],
                    ['short', `Short Break (${state.pomodoroSettings.shortBreakMin}m)`],
                    ['long', `Long Break (${state.pomodoroSettings.longBreakMin}m)`],
                  ] as const
                ).map(([mode, label]) => (
                  <ForgeButton
                    key={mode}
                    size="xs"
                    radius={12}
                    tint={timerMode === mode ? '#7F011F' : '#F3E7C8'}
                    opacity={timerMode === mode ? 0.92 : 0.45}
                    onClick={() => switchTimerMode(mode)}
                    className={`text-xs font-semibold whitespace-nowrap ${
                      timerMode === mode ? 'text-white' : 'text-[#5C4348]'
                    }`}
                  >
                    {label}
                  </ForgeButton>
                ))}
              </div>

              <div className="font-mono-num text-6xl sm:text-7xl font-bold tracking-tight text-[#7F011F]">
                {mm}:{ss}
              </div>

              <div className="w-full max-w-sm space-y-3">
                <select
                  value={pomodoroSubject}
                  onChange={(e) => setPomodoroSubject(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#F5EBD0]/70 border border-[#E2D0A4] text-sm text-[#1F1215]"
                >
                  {state.subjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.code} — {s.name}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={pomodoroNote}
                  onChange={(e) => setPomodoroNote(e.target.value)}
                  placeholder="Session goal or topic note..."
                  className="w-full px-3 py-2 rounded-lg bg-[#F5EBD0]/70 border border-[#E2D0A4] text-sm text-[#1F1215]"
                />
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3">
                <ForgeButton
                  size="lg"
                  tint="#7F011F"
                  opacity={0.92}
                  onClick={() => {
                    setPomodoroEndedInfo(null);
                    if (!running) {
                      let nextSeconds = secondsLeft;
                      if (nextSeconds <= 0) {
                        const mins =
                          timerMode === 'focus'
                            ? state.pomodoroSettings.focusMin
                            : timerMode === 'short'
                            ? state.pomodoroSettings.shortBreakMin
                            : state.pomodoroSettings.longBreakMin;
                        nextSeconds = mins * 60;
                        setSecondsLeft(nextSeconds);
                      }
                      pomodoroEndAtRef.current = Date.now() + nextSeconds * 1000;
                    } else {
                      pomodoroEndAtRef.current = null;
                    }
                    setRunning((r) => !r);
                  }}
                  className="text-white font-semibold text-sm"
                >
                  {running ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                  {running ? 'Pause' : 'Start Focus'}
                </ForgeButton>
                <ForgeButton
                  size="lg"
                  tint="#F3E7C8"
                  opacity={0.85}
                  onClick={() => switchTimerMode(timerMode)}
                  className="text-[#1F1215] font-semibold text-sm"
                >
                  <RotateCcw className="w-4 h-4" />
                  Reset
                </ForgeButton>
                <ForgeButton
                  size="lg"
                  tint="#2D5F4E"
                  opacity={0.92}
                  onClick={logCurrentSession}
                  className="text-white font-semibold text-sm"
                >
                  <Clock className="w-4 h-4" />
                  Log Session
                </ForgeButton>
              </div>
            </section>

            <section className="lg:col-span-6 rounded-3xl glass-board-study p-6 space-y-4">
              <h2 className="text-lg font-semibold text-[#1F1215]">Recent Focus Log</h2>
              <div className="divide-y divide-[#E5D6B3] max-h-[380px] overflow-y-auto">
                {state.sessions.map((ses) => {
                  const sub = subjectById(ses.subjectId);
                  return (
                    <div key={ses.id} className="py-3 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-[#1F1215] truncate">{ses.note}</div>
                        <div className="text-xs text-[#6E5258]">
                          {sub?.code || 'General'} · {formatShortDate(ses.date)} ·{' '}
                          {ses.mode === 'deep_work' ? 'Deep Work' : 'Pomodoro'}
                        </div>
                      </div>
                      <div className="font-mono-num text-sm font-semibold text-[#7F011F] shrink-0">
                        {ses.minutes} min
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
        )}

        {/* COURSES & GRADES */}
        {tab === 'courses' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <section className="lg:col-span-5 min-w-0 rounded-3xl glass-board-study p-5 space-y-4">
              <h2 className="text-lg font-semibold text-[#1F1215]">Enrolled Courses</h2>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!courseName.trim()) return;
                  onChange({
                    ...state,
                    subjects: [
                      ...state.subjects,
                      {
                        id: `sub-${Date.now()}`,
                        name: courseName.trim(),
                        code: courseCode.trim() || 'COURSE',
                        color: '#7F011F',
                        credits: 3,
                        targetHoursWeek: 5,
                      },
                    ],
                  });
                  setCourseName('');
                  setCourseCode('');
                }}
                className="flex flex-wrap items-center gap-2"
              >
                <input
                  type="text"
                  value={courseCode}
                  onChange={(e) => setCourseCode(e.target.value)}
                  placeholder="Code"
                  className="w-20 min-w-0 shrink-0 px-2.5 py-2 rounded-lg bg-[#F5EBD0]/70 border border-[#E2D0A4] text-xs"
                />
                <input
                  type="text"
                  value={courseName}
                  onChange={(e) => setCourseName(e.target.value)}
                  placeholder="Course title..."
                  className="flex-1 min-w-[120px] px-3 py-2 rounded-lg bg-[#F5EBD0]/70 border border-[#E2D0A4] text-xs"
                />
                <ForgeButton
                  type="submit"
                  size="sm"
                  tint="#7F011F"
                  opacity={0.92}
                  className="text-white text-xs font-semibold whitespace-nowrap shrink-0"
                >
                  Add
                </ForgeButton>
              </form>
              <div className="space-y-2.5">
                {state.subjects.map((sub) => (
                  <div
                    key={sub.id}
                    className="p-3.5 rounded-2xl bg-[#F5EBD0]/50 backdrop-blur-md border border-white/60 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-3 h-8 rounded-full shrink-0" style={{ backgroundColor: sub.color }} />
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-[#1F1215] truncate">{sub.name}</div>
                        <div className="text-xs text-[#6E5258] font-mono-num">
                          {sub.code} · {sub.credits} credits · {sub.targetHoursWeek}h/wk target
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section className="lg:col-span-7 min-w-0 rounded-3xl glass-board-study p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-lg font-semibold text-[#1F1215]">Weighted Grade Ledger</h2>
                <span className="text-sm font-mono-num font-semibold text-[#7F011F]">
                  Avg: {weightedAverage ? `${weightedAverage}%` : '—'}
                </span>
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!gradeLabel.trim()) return;
                  onChange({
                    ...state,
                    grades: [
                      ...state.grades,
                      {
                        id: `gr-${Date.now()}`,
                        subjectId: gradeSubjectId || state.subjects[0]?.id || '',
                        label: gradeLabel.trim(),
                        score: Number(gradeScore) || 0,
                        maxScore: 100,
                        weightPct: Number(gradeWeight) || 0,
                      },
                    ],
                  });
                  setGradeLabel('');
                  setGradeScore('');
                  setGradeWeight('');
                }}
                className="flex flex-wrap gap-2"
              >
                <select
                  value={gradeSubjectId}
                  onChange={(e) => setGradeSubjectId(e.target.value)}
                  className="px-2.5 py-2 rounded-lg bg-[#F5EBD0]/70 border border-[#E2D0A4] text-xs"
                >
                  {state.subjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.code}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={gradeLabel}
                  onChange={(e) => setGradeLabel(e.target.value)}
                  placeholder="Assessment (e.g. Lab 4)..."
                  className="flex-1 min-w-[140px] px-3 py-2 rounded-lg bg-[#F5EBD0]/70 border border-[#E2D0A4] text-xs"
                />
                <input
                  type="number"
                  value={gradeScore}
                  onChange={(e) => setGradeScore(e.target.value)}
                  placeholder="Score %"
                  className="w-20 px-2.5 py-2 rounded-lg bg-[#F5EBD0]/70 border border-[#E2D0A4] text-xs font-mono-num"
                />
                <input
                  type="number"
                  value={gradeWeight}
                  onChange={(e) => setGradeWeight(e.target.value)}
                  placeholder="Wt %"
                  className="w-20 px-2.5 py-2 rounded-lg bg-[#F5EBD0]/70 border border-[#E2D0A4] text-xs font-mono-num"
                />
                <ForgeButton
                  type="submit"
                  size="sm"
                  tint="#7F011F"
                  opacity={0.92}
                  className="text-white text-xs font-semibold whitespace-nowrap shrink-0"
                >
                  Add Grade
                </ForgeButton>
              </form>

              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-[#E5D6B3] text-left text-xs text-[#6E5258]">
                      <th className="py-2 pr-3">Course</th>
                      <th className="py-2 pr-3">Assessment</th>
                      <th className="py-2 pr-3 text-right">Weight</th>
                      <th className="py-2 text-right">Score</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5D6B3]">
                    {state.grades.map((g) => (
                      <tr key={g.id}>
                        <td className="py-2.5 pr-3 font-medium text-[#7F011F]">
                          {subjectById(g.subjectId)?.code || 'Course'}
                        </td>
                        <td className="py-2.5 pr-3">{g.label}</td>
                        <td className="py-2.5 pr-3 text-right font-mono-num text-[#6E5258]">{g.weightPct}%</td>
                        <td className="py-2.5 text-right font-mono-num font-semibold">
                          {((g.score / g.maxScore) * 100).toFixed(1)}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        )}

        {/* EXAMS & RESOURCES */}
        {tab === 'exams' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <section className="lg:col-span-7 rounded-3xl glass-board-study p-5 space-y-4">
              <h2 className="text-lg font-semibold text-[#1F1215]">Upcoming Exams & Readiness</h2>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!examTitle.trim()) return;
                  onChange({
                    ...state,
                    exams: [
                      ...state.exams,
                      {
                        id: `ex-${Date.now()}`,
                        title: examTitle.trim(),
                        subjectId: examSubjectId || state.subjects[0]?.id || '',
                        date: examDate,
                        readinessPct: 40,
                        topics: examTopics.trim() || 'Core syllabus units',
                      },
                    ],
                  });
                  setExamTitle('');
                  setExamTopics('');
                }}
                className="flex flex-wrap gap-2"
              >
                <select
                  value={examSubjectId}
                  onChange={(e) => setExamSubjectId(e.target.value)}
                  className="px-2.5 py-2 rounded-lg bg-[#F5EBD0]/70 border border-[#E2D0A4] text-xs"
                >
                  {state.subjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.code}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={examTitle}
                  onChange={(e) => setExamTitle(e.target.value)}
                  placeholder="Exam title..."
                  className="flex-1 min-w-[140px] px-3 py-2 rounded-lg bg-[#F5EBD0]/70 border border-[#E2D0A4] text-xs"
                />
                <input
                  type="date"
                  value={examDate}
                  onChange={(e) => setExamDate(e.target.value)}
                  className="w-auto min-w-0 px-2.5 py-2 rounded-lg bg-[#F5EBD0]/70 border border-[#E2D0A4] text-xs font-mono-num"
                />
                <input
                  type="text"
                  value={examTopics}
                  onChange={(e) => setExamTopics(e.target.value)}
                  placeholder="Key topics..."
                  className="w-full sm:w-44 px-3 py-2 rounded-lg bg-[#F5EBD0]/70 border border-[#E2D0A4] text-xs"
                />
                <ForgeButton
                  type="submit"
                  size="sm"
                  tint="#7F011F"
                  opacity={0.92}
                  className="text-white text-xs font-semibold whitespace-nowrap shrink-0"
                >
                  Add Exam
                </ForgeButton>
              </form>

              <div className="space-y-3">
                {state.exams.map((ex) => {
                  const sub = subjectById(ex.subjectId);
                  return (
                    <div key={ex.id} className="p-4 rounded-2xl bg-[#F5EBD0]/50 backdrop-blur-md border border-white/60 space-y-2.5">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="font-semibold text-sm text-[#1F1215]">{ex.title}</div>
                          <div className="text-xs text-[#6E5258]">
                            {sub?.code} · {formatShortDate(ex.date)} · {ex.topics}
                          </div>
                        </div>
                        <span className="font-mono-num text-sm font-semibold text-[#7F011F]">
                          {ex.readinessPct}% ready
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={ex.readinessPct}
                        onChange={(e) =>
                          onChange({
                            ...state,
                            exams: state.exams.map((item) =>
                              item.id === ex.id ? { ...item, readinessPct: Number(e.target.value) } : item,
                            ),
                          })
                        }
                        className="w-full accent-[#7F011F]"
                      />
                    </div>
                  );
                })}
              </div>
            </section>

            <section className="lg:col-span-5 rounded-3xl glass-board-study p-5 space-y-4">
              <div className="flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-[#7F011F]" />
                <h2 className="text-lg font-semibold text-[#1F1215]">Reading & Resource List</h2>
              </div>
              <div className="divide-y divide-[#E5D6B3]">
                {state.resources.map((res) => (
                  <button
                    key={res.id}
                    type="button"
                    onClick={() =>
                      onChange({
                        ...state,
                        resources: state.resources.map((r) => (r.id === res.id ? { ...r, done: !r.done } : r)),
                      })
                    }
                    className="w-full py-3 flex items-center gap-3 text-left"
                  >
                    <span
                      className={`w-5 h-5 rounded border flex items-center justify-center shrink-0 ${
                        res.done ? 'bg-[#2D5F4E] border-[#2D5F4E] text-white' : 'border-[#CBB684]'
                      }`}
                    >
                      {res.done && <Check className="w-3.5 h-3.5" />}
                    </span>
                    <div className="min-w-0">
                      <div className={`text-sm font-medium ${res.done ? 'line-through text-[#6E5258]/60' : ''}`}>
                        {res.title}
                      </div>
                      <div className="text-xs text-[#6E5258]">
                        {subjectById(res.subjectId)?.code} · {res.kind}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </section>
          </div>
        )}

        {/* WEEKLY REVIEW & WINS */}
        {tab === 'review' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <section className="lg:col-span-7 rounded-3xl glass-board-study p-5 space-y-4">
              <h2 className="text-lg font-semibold text-[#1F1215]">
                Weekly Reflection ({formatShortDate(monday)})
              </h2>
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-[#5C4348] mb-1">
                    Key Academic Wins
                  </label>
                  <textarea
                    rows={3}
                    value={weeklyReview.wins}
                    onChange={(e) =>
                      onChange({
                        ...state,
                        weeklyReviews: {
                          ...state.weeklyReviews,
                          [monday]: { ...weeklyReview, wins: e.target.value },
                        },
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg bg-[#F5EBD0]/70 border border-[#E2D0A4] text-sm text-[#1F1215]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#5C4348] mb-1">
                    Friction & Blockers
                  </label>
                  <textarea
                    rows={2}
                    value={weeklyReview.blockers}
                    onChange={(e) =>
                      onChange({
                        ...state,
                        weeklyReviews: {
                          ...state.weeklyReviews,
                          [monday]: { ...weeklyReview, blockers: e.target.value },
                        },
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg bg-[#F5EBD0]/70 border border-[#E2D0A4] text-sm text-[#1F1215]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#5C4348] mb-1">
                    Next Week Focus
                  </label>
                  <textarea
                    rows={2}
                    value={weeklyReview.nextWeekFocus}
                    onChange={(e) =>
                      onChange({
                        ...state,
                        weeklyReviews: {
                          ...state.weeklyReviews,
                          [monday]: { ...weeklyReview, nextWeekFocus: e.target.value },
                        },
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg bg-[#F5EBD0]/70 border border-[#E2D0A4] text-sm text-[#1F1215]"
                  />
                </div>
              </div>
            </section>

            <section className="lg:col-span-5 min-w-0 rounded-3xl glass-board-study p-5 space-y-4">
              <div className="flex items-center gap-2">
                <Award className="w-4 h-4 text-[#7F011F]" />
                <h2 className="text-lg font-semibold text-[#1F1215]">Academic Wins Log</h2>
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!winInput.trim()) return;
                  onChange({
                    ...state,
                    wins: [{ id: `sw-${Date.now()}`, date: today, text: winInput.trim() }, ...state.wins],
                  });
                  setWinInput('');
                }}
                className="flex flex-wrap sm:flex-nowrap gap-2"
              >
                <input
                  type="text"
                  value={winInput}
                  onChange={(e) => setWinInput(e.target.value)}
                  placeholder="Record a win..."
                  className="flex-1 min-w-0 px-3 py-2 rounded-lg bg-[#F5EBD0]/70 border border-[#E2D0A4] text-xs"
                />
                <ForgeButton
                  type="submit"
                  size="sm"
                  tint="#7F011F"
                  opacity={0.92}
                  className="text-white text-xs font-semibold shrink-0"
                >
                  Save
                </ForgeButton>
              </form>
              <div className="space-y-2">
                {state.wins.map((w) => (
                  <div key={w.id} className="p-3 rounded-2xl bg-[#F5EBD0]/50 backdrop-blur-md border border-white/60 text-sm">
                    <div className="text-xs font-mono-num text-[#7F011F] mb-0.5">{formatShortDate(w.date)}</div>
                    <div>{w.text}</div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}
      </AnimatedContent>

      {/* Pomodoro Timer Ended Pop Block */}
      {createPortal(
        <AnimatePresence>
          {pomodoroEndedInfo && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              onClick={() => setPomodoroEndedInfo(null)}
              className="fixed inset-0 z-[60] bg-[#1F1215]/45 backdrop-blur-sm flex items-center justify-center p-4"
            >
              <motion.div
                role="alertdialog"
                aria-modal="true"
                aria-labelledby="pomodoro-ended-title"
                initial={{ opacity: 0, scale: 0.92, y: 10 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.94, y: 8 }}
                transition={{ type: 'spring', stiffness: 420, damping: 30 }}
                onClick={(e) => e.stopPropagation()}
                className="max-w-sm w-full rounded-3xl glass-board-study border border-[#7F011F]/35 p-6 space-y-4 shadow-2xl"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-2xl glass-board-study-accent flex items-center justify-center text-white shrink-0">
                      <Clock className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="text-[11px] font-semibold uppercase tracking-wider text-[#7F011F]">
                        {pomodoroEndedInfo.mode === 'focus'
                          ? 'Focus Complete'
                          : pomodoroEndedInfo.mode === 'short'
                          ? 'Short Break Complete'
                          : 'Long Break Complete'}
                      </div>
                      <h2
                        id="pomodoro-ended-title"
                        className="text-xl font-bold text-[#1F1215] tracking-tight"
                      >
                        Time ended
                      </h2>
                    </div>
                  </div>
                  <ForgeIconButton
                    iconSize="sm"
                    tint="#F3E7C8"
                    opacity={0.85}
                    onClick={() => setPomodoroEndedInfo(null)}
                    aria-label="Close timer alert"
                    className="text-[#5C4348] hover:text-[#1F1215] shrink-0"
                  >
                    <X className="w-4 h-4" />
                  </ForgeIconButton>
                </div>

                <div className="p-3 rounded-2xl bg-[#F5EBD0]/70 border border-[#E2D0A4] flex items-center justify-between gap-3 text-xs">
                  <div className="min-w-0">
                    <div className="text-[#6E5258]">Session Duration</div>
                    <div className="font-mono-num font-semibold text-sm text-[#1F1215]">
                      {pomodoroEndedInfo.minutes} min
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-[#6E5258]">Ended At</div>
                    <div className="font-mono-num font-semibold text-sm text-[#7F011F]">
                      {pomodoroEndedInfo.endedAt}
                    </div>
                  </div>
                </div>

                <p className="text-sm text-[#5C4348] leading-relaxed">
                  {pomodoroEndedInfo.mode === 'focus' ? (
                    <>
                      Your focus block for{' '}
                      <span className="font-semibold text-[#1F1215]">{pomodoroEndedInfo.subjectLabel}</span>
                      {pomodoroEndedInfo.note ? ` (${pomodoroEndedInfo.note})` : ''} has ended.
                    </>
                  ) : (
                    <>Your break timer has ended. Ready to start your next focus block?</>
                  )}
                </p>

                <div className="flex flex-wrap items-center gap-2.5 pt-1">
                  {pomodoroEndedInfo.mode === 'focus' ? (
                    <>
                      <ForgeButton
                        size="md"
                        tint="#2D5F4E"
                        opacity={0.94}
                        onClick={() => {
                          logCurrentSession();
                          setPomodoroEndedInfo(null);
                        }}
                        className="flex-1 text-white font-semibold text-xs whitespace-nowrap"
                      >
                        <Check className="w-3.5 h-3.5" />
                        Log Session
                      </ForgeButton>
                      <ForgeButton
                        size="md"
                        tint="#7F011F"
                        opacity={0.92}
                        onClick={() => {
                          switchTimerMode('short');
                          setRunning(true);
                        }}
                        className="text-white font-semibold text-xs whitespace-nowrap shrink-0"
                      >
                        Start Break
                      </ForgeButton>
                    </>
                  ) : (
                    <>
                      <ForgeButton
                        size="md"
                        tint="#7F011F"
                        opacity={0.92}
                        onClick={() => {
                          switchTimerMode('focus');
                          setRunning(true);
                        }}
                        className="flex-1 text-white font-semibold text-xs whitespace-nowrap"
                      >
                        <Play className="w-3.5 h-3.5" />
                        Start Focus
                      </ForgeButton>
                      <ForgeButton
                        size="md"
                        tint="#F3E7C8"
                        opacity={0.85}
                        onClick={() => switchTimerMode(timerMode)}
                        className="text-[#1F1215] font-semibold text-xs whitespace-nowrap shrink-0"
                      >
                        Dismiss
                      </ForgeButton>
                    </>
                  )}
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
