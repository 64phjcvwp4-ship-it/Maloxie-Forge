import { useMemo, useState } from 'react';
import {
  Bell,
  Check,
  Flame,
  Plus,
  Shield,
  Sparkles,
  Tag,
  Trash2,
} from 'lucide-react';
import type { HabitCategory, HabitItem } from '../types/forge';
import { getTodayIso } from '../data/seedData';

interface HabitTrackerViewProps {
  habits: HabitItem[];
  onCreateHabit: (habit: HabitItem) => void;
  onUpdateHabitStatus: (
    habitId: string,
    patch: Pick<
      HabitItem,
      'streak' | 'streakFreeze' | 'frozenToday' | 'completedToday' | 'history' | 'lastActiveDate'
    >,
  ) => void;
  onUpdateHabitDetails: (
    habitId: string,
    patch: Pick<HabitItem, 'name' | 'category' | 'notes' | 'tags' | 'reminderTime' | 'color'>,
  ) => void;
  onDeleteHabit: (habitId: string) => void;
}

const CATEGORIES: ('All' | HabitCategory)[] = [
  'All',
  'Mindfulness',
  'Focus',
  'Fitness',
  'Reflection',
  'Other',
];

const HABIT_COLORS = ['#a78bfa', '#34d399', '#38bdf8', '#f59e0b', '#fb7185'];

export function HabitTrackerView({
  habits,
  onCreateHabit,
  onUpdateHabitStatus,
  onUpdateHabitDetails,
  onDeleteHabit,
}: HabitTrackerViewProps) {
  const today = getTodayIso();

  const [categoryFilter, setCategoryFilter] = useState<'All' | HabitCategory>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedHabitId, setSelectedHabitId] = useState<string | null>(habits[0]?.id || null);

  // Add Habit Form
  const [newName, setNewName] = useState('');
  const [newCategory, setNewCategory] = useState<HabitCategory>('Focus');
  const [newReminder, setNewReminder] = useState('08:30');
  const [newColor, setNewColor] = useState('#a78bfa');
  const [newTag, setNewTag] = useState('');

  // Detail Editor Inputs
  const [noteInput, setNoteInput] = useState('');
  const [tagInput, setTagInput] = useState('');

  // AI Habit Coach
  const [focusGoal, setFocusGoal] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiInsights, setAiInsights] = useState<{
    summary?: string;
    recommendations?: { title: string; action: string; cue: string }[];
    suggestedHabit?: { name: string; category: string; reminderTime: string };
  } | null>(null);

  const [reminderStatus, setReminderStatus] = useState<string | null>(null);

  const filteredHabits = useMemo(() => {
    return habits.filter((h) => {
      if (categoryFilter !== 'All' && h.category !== categoryFilter) return false;
      if (
        searchQuery.trim() &&
        !h.name.toLowerCase().includes(searchQuery.toLowerCase()) &&
        !h.tags.some((t) => t.toLowerCase().includes(searchQuery.toLowerCase()))
      ) {
        return false;
      }
      return true;
    });
  }, [habits, categoryFilter, searchQuery]);

  const selectedHabit = habits.find((h) => h.id === selectedHabitId) || filteredHabits[0] || null;

  const doneTodayCount = habits.filter((h) => h.completedToday).length;
  const longestStreak = habits.reduce((m, h) => Math.max(m, h.streak), 0);
  const totalFreezes = habits.reduce((s, h) => s + h.streakFreeze, 0);

  const toggleCompletedToday = (habit: HabitItem) => {
    const nextCompleted = !habit.completedToday;
    const nextHistory = [...habit.history.slice(0, 6), nextCompleted];
    const nextStreak = nextCompleted
      ? habit.streak + 1
      : Math.max(0, habit.streak - 1);

    onUpdateHabitStatus(habit.id, {
      completedToday: nextCompleted,
      frozenToday: nextCompleted ? false : habit.frozenToday,
      streak: Math.min(10000, Math.max(0, nextStreak)),
      streakFreeze: habit.streakFreeze,
      history: nextHistory,
      lastActiveDate: today,
    });
  };

  const applyStreakFreeze = (habit: HabitItem) => {
    if (habit.streakFreeze <= 0 || habit.frozenToday || habit.completedToday) return;
    onUpdateHabitStatus(habit.id, {
      streak: habit.streak,
      streakFreeze: habit.streakFreeze - 1,
      frozenToday: true,
      completedToday: false,
      history: [...habit.history.slice(0, 6), true],
      lastActiveDate: today,
    });
  };

  const handleCreateHabit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    const created: HabitItem = {
      id: `hab-${Date.now()}`,
      name: newName.trim().slice(0, 80),
      category: newCategory,
      streak: 0,
      streakFreeze: 2,
      frozenToday: false,
      completedToday: false,
      history: [false, false, false, false, false, false, false],
      notes: [],
      tags: newTag.trim() ? [newTag.trim().slice(0, 30)] : [],
      lastActiveDate: today,
      reminderTime: /^([01]\d|2[0-3]):[0-5]\d$/.test(newReminder) ? newReminder : '',
      color: newColor,
    };
    onCreateHabit(created);
    setSelectedHabitId(created.id);
    setNewName('');
    setNewTag('');
  };

  const handleEnableReminders = async () => {
    if (!('Notification' in window)) {
      setReminderStatus('Browser notifications are not supported in this frame.');
      return;
    }
    const perm = await Notification.requestPermission();
    setReminderStatus(
      perm === 'granted'
        ? 'Daily reminder notifications enabled for scheduled habit times.'
        : 'Notification permission was declined; reminders remain displayed in-app.',
    );
  };

  const handleAskHabitCoach = async () => {
    setAiLoading(true);
    setAiError(null);
    try {
      const res = await fetch('/api/ai/habit-insights', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          focusGoal,
          habits: habits.map((h) => ({
            name: h.name,
            category: h.category,
            streak: h.streak,
            completedToday: h.completedToday,
            reminderTime: h.reminderTime,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not generate habit insights.');
      setAiInsights(data);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Request failed');
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div className="h-full overflow-y-auto bg-[#0b0b0e] text-[#f3f1ee]">
      <div className="max-w-6xl mx-auto px-5 py-7 sm:px-8 sm:py-9 space-y-7">
        {/* Header */}
        <header className="rounded-2xl bg-[#131318] border border-white/[0.085] p-6 sm:p-7 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-medium text-[#a78bfa]">
              <Flame className="w-4 h-4" />
              <span>Maloxie Habit Tracker</span>
              <span aria-hidden="true">·</span>
              <span>7-Day Consistency</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#f3f1ee]">
              Daily Rituals &amp; Streaks
            </h1>
            <p className="text-sm text-[#a39f99] max-w-xl">
              Check off daily routines, protect momentum with streak freezes, attach context notes, and get AI cue-stacking guidance.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="px-4 py-2 rounded-xl bg-[#1a1a21] border border-white/[0.08] text-xs">
              <div className="text-[#a39f99]">Today</div>
              <div className="font-mono-num font-semibold text-base text-[#f3f1ee]">
                {doneTodayCount} / {habits.length} done
              </div>
            </div>
            <div className="px-4 py-2 rounded-xl bg-[#1a1a21] border border-white/[0.08] text-xs">
              <div className="text-[#a39f99]">Top Streak · Freezes</div>
              <div className="font-mono-num font-semibold text-base text-[#a78bfa]">
                {longestStreak}d · {totalFreezes} tokens
              </div>
            </div>
            <button
              type="button"
              onClick={handleEnableReminders}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[#1a1a21] border border-white/[0.085] text-xs font-semibold text-[#f3f1ee] hover:bg-white/5 whitespace-nowrap shrink-0"
            >
              <Bell className="w-3.5 h-3.5 text-[#a78bfa]" />
              Enable Alerts
            </button>
          </div>
        </header>

        {reminderStatus && (
          <div className="rounded-xl bg-[#131318] border border-[#a78bfa]/30 px-4 py-2.5 text-xs text-[#f3f1ee]">
            {reminderStatus}
          </div>
        )}

        {/* Filter & Search Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[#131318] border border-white/[0.085]">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition whitespace-nowrap shrink-0 ${
                  categoryFilter === cat
                    ? 'bg-[#a78bfa] text-[#140e24]'
                    : 'text-[#a39f99] hover:text-[#f3f1ee]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter by habit or tag..."
            className="px-3.5 py-2 rounded-xl bg-[#131318] border border-white/[0.085] text-xs text-[#f3f1ee] w-full sm:w-64"
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: Habit Cards + Add Habit */}
          <div className="lg:col-span-7 space-y-5">
            <div className="space-y-3">
              {filteredHabits.length === 0 ? (
                <div className="forge-surface rounded-2xl p-8 text-center text-sm text-[#a39f99]">
                  No habits match your current filter. Create one below to start a streak.
                </div>
              ) : (
                filteredHabits.map((h) => {
                  const isSelected = selectedHabit?.id === h.id;
                  return (
                    <article
                      key={h.id}
                      onClick={() => setSelectedHabitId(h.id)}
                      className={`forge-surface rounded-2xl p-4 sm:p-5 cursor-pointer transition border ${
                        isSelected ? 'border-[#a78bfa]/50 bg-[#1a1a21]' : 'hover:bg-[#1a1a21]/60'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3 min-w-0">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleCompletedToday(h);
                            }}
                            aria-label={`Toggle ${h.name}`}
                            className={`mt-0.5 w-6 h-6 rounded-lg border flex items-center justify-center shrink-0 transition ${
                              h.completedToday
                                ? 'border-transparent text-[#0b0b0e]'
                                : 'border-white/25 hover:border-white/50'
                            }`}
                            style={h.completedToday ? { backgroundColor: h.color } : undefined}
                          >
                            {h.completedToday && <Check className="w-4 h-4 stroke-[2.5]" />}
                          </button>

                          <div className="min-w-0">
                            <div className="text-xs text-[#a39f99] flex items-center gap-2">
                              <span>{h.category}</span>
                              {h.reminderTime && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span className="font-mono-num">{h.reminderTime}</span>
                                </>
                              )}
                              {h.frozenToday && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span className="text-sky-300">Frozen today</span>
                                </>
                              )}
                            </div>
                            <h2
                              className={`text-base font-semibold mt-0.5 truncate ${
                                h.completedToday ? 'text-[#a39f99] line-through' : 'text-[#f3f1ee]'
                              }`}
                            >
                              {h.name}
                            </h2>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <span className="font-mono-num text-sm font-semibold" style={{ color: h.color }}>
                            {h.streak}d
                          </span>
                          <button
                            type="button"
                            disabled={h.streakFreeze <= 0 || h.frozenToday || h.completedToday}
                            onClick={(e) => {
                              e.stopPropagation();
                              applyStreakFreeze(h);
                            }}
                            title="Use streak freeze token"
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#131318] border border-white/[0.08] text-[11px] text-sky-300 disabled:opacity-35 whitespace-nowrap"
                          >
                            <Shield className="w-3 h-3" />
                            <span className="font-mono-num">{h.streakFreeze}</span>
                          </button>
                        </div>
                      </div>

                      {/* 7-day dots + tags */}
                      <div className="mt-3.5 pt-3 border-t border-white/[0.06] flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5" aria-label="7-day history">
                          {h.history.map((done, idx) => (
                            <span
                              key={idx}
                              className="w-3.5 h-3.5 rounded-sm transition"
                              style={{
                                backgroundColor: done ? h.color : 'rgba(255,255,255,0.08)',
                              }}
                            />
                          ))}
                          <span className="ml-1.5 text-[11px] text-[#a39f99]">7d</span>
                        </div>

                        {h.tags.length > 0 && (
                          <div className="text-xs text-[#a39f99]">
                            {h.tags.map((t) => `#${t}`).join(' · ')}
                          </div>
                        )}
                      </div>
                    </article>
                  );
                })
              )}
            </div>

            {/* Add New Habit */}
            <form onSubmit={handleCreateHabit} className="forge-surface rounded-2xl p-5 space-y-3 text-xs">
              <h2 className="text-base font-semibold text-[#f3f1ee]">Create New Habit</h2>
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                <input
                  type="text"
                  value={newName}
                  maxLength={80}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Habit name (e.g. 20 min mobility flow)..."
                  className="sm:col-span-6 px-3 py-2 rounded-lg bg-[#1a1a21] border border-white/[0.08] text-[#f3f1ee]"
                />
                <select
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value as HabitCategory)}
                  className="sm:col-span-3 px-2.5 py-2 rounded-lg bg-[#1a1a21] border border-white/[0.08] text-[#f3f1ee]"
                >
                  {CATEGORIES.filter((c) => c !== 'All').map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                <input
                  type="time"
                  value={newReminder}
                  onChange={(e) => setNewReminder(e.target.value)}
                  className="sm:col-span-3 px-2.5 py-2 rounded-lg bg-[#1a1a21] border border-white/[0.08] font-mono-num text-[#f3f1ee]"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <div className="flex items-center gap-2">
                  <span className="text-[#a39f99]">Accent</span>
                  {HABIT_COLORS.map((col) => (
                    <button
                      key={col}
                      type="button"
                      onClick={() => setNewColor(col)}
                      aria-label={`Select color ${col}`}
                      className={`w-5 h-5 rounded-full border-2 transition ${
                        newColor === col ? 'border-white scale-110' : 'border-transparent'
                      }`}
                      style={{ backgroundColor: col }}
                    />
                  ))}
                  <input
                    type="text"
                    value={newTag}
                    onChange={(e) => setNewTag(e.target.value)}
                    placeholder="Initial tag..."
                    className="ml-2 w-28 px-2.5 py-1.5 rounded-lg bg-[#1a1a21] border border-white/[0.08] text-[#f3f1ee]"
                  />
                </div>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#a78bfa] text-[#140e24] font-semibold whitespace-nowrap shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add Habit
                </button>
              </div>
            </form>
          </div>

          {/* Right: Selected Habit Notes/Tags + AI Habit Coach */}
          <div className="lg:col-span-5 space-y-5">
            {selectedHabit && (
              <section className="forge-surface rounded-2xl p-5 space-y-4 text-xs">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-[#a39f99]">{selectedHabit.category}</div>
                    <h2 className="text-base font-semibold text-[#f3f1ee] mt-0.5">{selectedHabit.name}</h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onDeleteHabit(selectedHabit.id);
                      setSelectedHabitId(null);
                    }}
                    className="p-1.5 text-[#a39f99] hover:text-rose-300"
                    aria-label="Delete habit"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                {/* Tags */}
                <div className="space-y-2">
                  <div className="flex items-center gap-1.5 text-[#a39f99] font-medium">
                    <Tag className="w-3.5 h-3.5" />
                    <span>Tags</span>
                  </div>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!tagInput.trim() || selectedHabit.tags.length >= 15) return;
                      onUpdateHabitDetails(selectedHabit.id, {
                        name: selectedHabit.name,
                        category: selectedHabit.category,
                        notes: selectedHabit.notes,
                        tags: [...selectedHabit.tags, tagInput.trim().slice(0, 30)],
                        reminderTime: selectedHabit.reminderTime,
                        color: selectedHabit.color,
                      });
                      setTagInput('');
                    }}
                    className="flex gap-2"
                  >
                    <input
                      type="text"
                      value={tagInput}
                      onChange={(e) => setTagInput(e.target.value)}
                      placeholder="Add tag..."
                      className="flex-1 px-2.5 py-1.5 rounded-lg bg-[#1a1a21] border border-white/[0.08] text-[#f3f1ee]"
                    />
                    <button
                      type="submit"
                      className="px-3 py-1.5 rounded-lg bg-[#1a1a21] border border-white/10 font-semibold text-[#f3f1ee]"
                    >
                      Add
                    </button>
                  </form>
                  {selectedHabit.tags.length > 0 && (
                    <div className="flex flex-wrap gap-2 text-[#a39f99]">
                      {selectedHabit.tags.map((t, i) => (
                        <button
                          key={`${t}-${i}`}
                          type="button"
                          onClick={() =>
                            onUpdateHabitDetails(selectedHabit.id, {
                              name: selectedHabit.name,
                              category: selectedHabit.category,
                              notes: selectedHabit.notes,
                              tags: selectedHabit.tags.filter((_, idx) => idx !== i),
                              reminderTime: selectedHabit.reminderTime,
                              color: selectedHabit.color,
                            })
                          }
                          className="hover:text-rose-300 transition"
                        >
                          #{t} ×
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Notes */}
                <div className="space-y-2 pt-2 border-t border-white/[0.06]">
                  <div className="text-[#a39f99] font-medium">Reflection &amp; Cue Notes</div>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!noteInput.trim() || selectedHabit.notes.length >= 50) return;
                      onUpdateHabitDetails(selectedHabit.id, {
                        name: selectedHabit.name,
                        category: selectedHabit.category,
                        notes: [noteInput.trim().slice(0, 240), ...selectedHabit.notes],
                        tags: selectedHabit.tags,
                        reminderTime: selectedHabit.reminderTime,
                        color: selectedHabit.color,
                      });
                      setNoteInput('');
                    }}
                    className="flex gap-2"
                  >
                    <input
                      type="text"
                      value={noteInput}
                      onChange={(e) => setNoteInput(e.target.value)}
                      placeholder="Add cue or implementation note..."
                      className="flex-1 px-2.5 py-1.5 rounded-lg bg-[#1a1a21] border border-white/[0.08] text-[#f3f1ee]"
                    />
                    <button
                      type="submit"
                      className="px-3 py-1.5 rounded-lg bg-[#1a1a21] border border-white/10 font-semibold text-[#f3f1ee]"
                    >
                      Save
                    </button>
                  </form>

                  <div className="space-y-1.5 max-h-40 overflow-y-auto">
                    {selectedHabit.notes.map((n, idx) => (
                      <div key={idx} className="p-2 rounded-lg bg-[#1a1a21] text-[#f3f1ee]/90">
                        {n}
                      </div>
                    ))}
                  </div>
                </div>
              </section>
            )}

            {/* AI Habit Coach */}
            <section className="forge-surface rounded-2xl p-5 space-y-3 text-xs">
              <div className="flex items-center gap-2 text-[#a78bfa] font-semibold text-sm">
                <Sparkles className="w-4 h-4" />
                <span>AI Habit Coach</span>
              </div>
              <input
                type="text"
                value={focusGoal}
                onChange={(e) => setFocusGoal(e.target.value)}
                placeholder="Focus area (e.g. Better evening wind-down)..."
                className="w-full px-3 py-2 rounded-lg bg-[#1a1a21] border border-white/[0.08] text-[#f3f1ee]"
              />
              <button
                type="button"
                disabled={aiLoading}
                onClick={handleAskHabitCoach}
                className="w-full py-2.5 rounded-xl bg-[#a78bfa] text-[#140e24] font-semibold disabled:opacity-50"
              >
                {aiLoading ? 'Analyzing streaks...' : 'Get Cue-Stacking Insights'}
              </button>

              {aiError && <p className="text-rose-300">{aiError}</p>}

              {aiInsights && (
                <div className="pt-3 border-t border-white/[0.08] space-y-3">
                  {aiInsights.summary && (
                    <p className="text-[#f3f1ee]/90 leading-relaxed">{aiInsights.summary}</p>
                  )}
                  {aiInsights.recommendations?.map((rec, i) => (
                    <div key={i} className="p-3 rounded-xl bg-[#1a1a21] space-y-1">
                      <div className="font-semibold text-[#f3f1ee]">{rec.title}</div>
                      <div className="text-[#a39f99]">{rec.action}</div>
                      <div className="text-[#a78bfa]">Cue: {rec.cue}</div>
                    </div>
                  ))}
                  {aiInsights.suggestedHabit?.name && (
                    <div className="p-3 rounded-xl bg-[#1a1a21] border border-[#a78bfa]/35 flex items-center justify-between gap-2">
                      <div>
                        <div className="font-semibold text-[#f3f1ee]">{aiInsights.suggestedHabit.name}</div>
                        <div className="text-[#a39f99]">
                          {aiInsights.suggestedHabit.category} · {aiInsights.suggestedHabit.reminderTime || '08:00'}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const cat = CATEGORIES.includes(aiInsights.suggestedHabit?.category as HabitCategory)
                            ? (aiInsights.suggestedHabit?.category as HabitCategory)
                            : 'Focus';
                          const rem = aiInsights.suggestedHabit?.reminderTime || '08:00';
                          onCreateHabit({
                            id: `hab-ai-${Date.now()}`,
                            name: (aiInsights.suggestedHabit?.name || 'Daily Habit').slice(0, 80),
                            category: cat,
                            streak: 0,
                            streakFreeze: 2,
                            frozenToday: false,
                            completedToday: false,
                            history: [false, false, false, false, false, false, false],
                            notes: [],
                            tags: ['coach'],
                            lastActiveDate: today,
                            reminderTime: /^([01]\d|2[0-3]):[0-5]\d$/.test(rem) ? rem : '08:00',
                            color: '#a78bfa',
                          });
                        }}
                        className="px-3 py-1.5 rounded-lg bg-[#a78bfa] text-[#140e24] font-semibold shrink-0"
                      >
                        + Add Habit
                      </button>
                    </div>
                  )}
                </div>
              )}
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
