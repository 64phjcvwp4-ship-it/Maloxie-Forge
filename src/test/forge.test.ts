import fs from 'node:fs';
import path from 'node:path';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  BUILT_IN_RECIPES,
  createSeedBodyGoals,
  createSeedBodyWins,
  createSeedClothingSizes,
  createSeedHabits,
  createSeedMealState,
  createSeedMeasurementLogs,
  createSeedPRs,
  createSeedStudyState,
  createSeedTrainingGoals,
  createSeedWeightLogs,
  createSeedWorkouts,
  createSeedWorkoutTemplates,
} from '../data/seedData';
import { askMaloxieAi, computeWorkspaceDiagnostics } from '../lib/maloxieAi';
import {
  FORGE_ALERT_EVENT,
  findDueHabitReminders,
  getLocalDateKey,
  loadFiredHabitIds,
  saveFiredHabitIds,
  sendForgeNotification,
  type ForgeAlertPayload,
} from '../lib/notifications';
import type { HabitItem } from '../types/forge';

const ROOT = path.resolve(__dirname, '../..');

describe('PWA compliance and offline readiness', () => {
  it('provides all required PNG and SVG app icons on disk', () => {
    const requiredAssets = [
      'public/pwa-192x192.png',
      'public/pwa-512x512.png',
      'public/pwa-maskable-512x512.png',
      'public/apple-touch-icon.png',
      'public/icon.svg',
    ];
    for (const rel of requiredAssets) {
      const fullPath = path.join(ROOT, rel);
      expect(fs.existsSync(fullPath), `Missing asset: ${rel}`).toBe(true);
      expect(fs.statSync(fullPath).size).toBeGreaterThan(200);
    }
  });

  it('configures iOS Safari and PWA meta tags in index.html', () => {
    const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
    expect(html).toContain('rel="apple-touch-icon" href="/apple-touch-icon.png"');
    expect(html).toContain('name="apple-mobile-web-app-capable" content="yes"');
    expect(html).toContain('name="apple-mobile-web-app-title" content="Maloxie"');
    expect(html).toContain('viewport-fit=cover');
  });

  it('configures VitePWA manifest, workbox offline caching, and devOptions', () => {
    const viteConfig = fs.readFileSync(path.join(ROOT, 'vite.config.ts'), 'utf8');
    expect(viteConfig).toContain('VitePWA(');
    expect(viteConfig).toContain("short_name: 'Maloxie'");
    expect(viteConfig).toContain("display: 'standalone'");
    expect(viteConfig).toContain("purpose: 'maskable'");
    expect(viteConfig).toContain('enabled: true');
    expect(viteConfig).toContain('google-fonts-cache');
    expect(viteConfig).toContain('maloxie-images-cache');
  });

  it('enables Firestore persistent offline local cache', () => {
    const fb = fs.readFileSync(path.join(ROOT, 'src/lib/firebase.ts'), 'utf8');
    expect(fb).toContain('persistentLocalCache');
    expect(fb).toContain('persistentMultipleTabManager');
  });
});

describe('Habit reminder & browser notification scheduler', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  const makeHabit = (overrides: Partial<HabitItem> = {}): HabitItem => ({
    id: 'hab-test-1',
    name: 'Hydrate 500ml',
    category: 'Fitness',
    streak: 4,
    streakFreeze: 1,
    frozenToday: false,
    completedToday: false,
    history: [true, true, true, true, false, false, false],
    notes: [],
    tags: [],
    lastActiveDate: '2026-12-02',
    reminderTime: '09:00',
    color: '#34d399',
    ...overrides,
  });

  it('matches due reminders within active window and ignores completed, frozen, or already fired habits', () => {
    const now = new Date(2026, 11, 2, 9, 15, 0);
    const habits = [
      makeHabit({ id: 'h-due', reminderTime: '09:00' }),
      makeHabit({ id: 'h-done', reminderTime: '09:00', completedToday: true }),
      makeHabit({ id: 'h-frozen', reminderTime: '09:00', frozenToday: true }),
      makeHabit({ id: 'h-future', reminderTime: '10:30' }),
      makeHabit({ id: 'h-stale', reminderTime: '07:00' }),
      makeHabit({ id: 'h-fired', reminderTime: '09:05' }),
    ];

    const due = findDueHabitReminders(habits, now, new Set(['h-fired']));
    expect(due.map((h) => h.id)).toEqual(['h-due']);
  });

  it('persists fired habit reminder IDs per local date in localStorage', () => {
    const dateKey = getLocalDateKey(new Date(2026, 11, 2, 9, 15, 0));
    expect(dateKey).toBe('2026-12-02');
    saveFiredHabitIds(dateKey, new Set(['h-1', 'h-2']));
    const loaded = loadFiredHabitIds(dateKey);
    expect(Array.from(loaded)).toEqual(['h-1', 'h-2']);
  });

  it('dispatches in-app alert custom events and invokes Notification when granted', async () => {
    const received: ForgeAlertPayload[] = [];
    const listener = (e: Event) => {
      received.push((e as CustomEvent<ForgeAlertPayload>).detail);
    };
    window.addEventListener(FORGE_ALERT_EVENT, listener);

    const mockNotification = vi.fn();
    Object.defineProperty(window, 'Notification', {
      configurable: true,
      writable: true,
      value: Object.assign(mockNotification, { permission: 'granted' }),
    });

    const sent = await sendForgeNotification({
      title: 'Pomodoro Time Ended',
      body: '25 min focus block finished.',
      tag: 'test-pomo',
      tool: 'planner',
    });

    window.removeEventListener(FORGE_ALERT_EVENT, listener);

    expect(sent).toBe(true);
    expect(received).toHaveLength(1);
    expect(received[0].title).toBe('Pomodoro Time Ended');
    expect(mockNotification).toHaveBeenCalledTimes(1);
  });
});

describe('Responsive layout, portal z-index, and performance guards', () => {
  it('portals all full-screen dialogs above the z-40 sidebar to prevent viewport overlap', () => {
    const modalFiles = [
      'src/components/MealPlannerView.tsx',
      'src/components/WorkoutLogView.tsx',
      'src/components/StudyPlannerView.tsx',
      'src/components/PWAInstallButton.tsx',
      'src/components/AlertCenter.tsx',
    ];
    for (const rel of modalFiles) {
      const src = fs.readFileSync(path.join(ROOT, rel), 'utf8');
      expect(src, `${rel} should use createPortal`).toContain('createPortal(');
      expect(src, `${rel} should portal above z-40 sidebar`).toMatch(/z-\[(60|65|70)\]/);
    }
  });

  it('keeps WebGL glass buttons paused when idle and gates crosshair to fine pointers', () => {
    const btnSrc = fs.readFileSync(path.join(ROOT, 'src/components/ForgeButton.tsx'), 'utf8');
    expect(btnSrc).toContain('paused: true');
    expect(btnSrc).toContain('seeThrough: 0');

    const crosshairSrc = fs.readFileSync(
      path.join(ROOT, 'src/components/ForgeCrosshair.tsx'),
      'utf8',
    );
    expect(crosshairSrc).toContain('(hover: hover) and (pointer: fine)');
  });
});

describe('Recipe detail richness and built-in Maloxie AI engine', () => {
  it('ships rich instructions, timings, and equipment on all built-in recipes', () => {
    expect(BUILT_IN_RECIPES.length).toBeGreaterThanOrEqual(12);
    for (const recipe of BUILT_IN_RECIPES) {
      expect(recipe.steps.length, `${recipe.title} missing steps`).toBeGreaterThanOrEqual(4);
      expect(recipe.prepMinutes).toBeGreaterThan(0);
      expect((recipe.equipment || []).length).toBeGreaterThan(0);
    }
  });

  it('computes workspace diagnostics and answers queries across all scopes locally', () => {
    const snapshot = {
      studyState: createSeedStudyState(),
      mealState: createSeedMealState(),
      workouts: createSeedWorkouts(),
      workoutTemplates: createSeedWorkoutTemplates(),
      personalRecords: createSeedPRs(),
      trainingGoals: createSeedTrainingGoals(),
      weightLogs: createSeedWeightLogs(),
      measurementLogs: createSeedMeasurementLogs(),
      clothingSizes: createSeedClothingSizes(),
      bodyWins: createSeedBodyWins(),
      bodyGoals: createSeedBodyGoals(),
      habits: createSeedHabits(),
      preferredWeightUnit: 'kg' as const,
      bodyUnitSystem: 'metric' as const,
      activeDeloadWeek: false,
    };

    const diag = computeWorkspaceDiagnostics(snapshot);
    expect(diag.habits.total).toBeGreaterThan(0);

    for (const scope of ['all', 'planner', 'meals', 'workout', 'body', 'habits'] as const) {
      const res = askMaloxieAi('Give me a status check and next step', scope, snapshot);
      expect(res.headline.length).toBeGreaterThan(5);
      expect(res.summary.length).toBeGreaterThan(15);
      expect(res.metrics.length).toBeGreaterThan(0);
    }
  });
});

describe('Sign-in home gate and MetallicPaint logo', () => {
  it('gates workspace tools behind user authentication and renders MetallicPaint logo', () => {
    const appSrc = fs.readFileSync(path.join(ROOT, 'src/App.tsx'), 'utf8');
    expect(appSrc).toContain('if (!user)');
    expect(appSrc).toContain('<SignInHome');

    const signInSrc = fs.readFileSync(path.join(ROOT, 'src/components/SignInHome.tsx'), 'utf8');
    expect(signInSrc).toContain("from '@/components/MetallicPaint'");
    expect(signInSrc).toContain('/assets/aistudio/maloxie-logo_5b8c7c60.png');
    expect(signInSrc).toContain('Sign in with Google');
  });
});

