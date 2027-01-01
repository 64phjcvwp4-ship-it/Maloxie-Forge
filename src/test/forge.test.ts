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
import { LANGUAGE_OPTIONS, TRANSLATIONS } from '../i18n/translations';
import {
  clearOfflineCache,
  loadOfflineSnapshot,
  loadOfflineUser,
  saveOfflineSnapshot,
  saveOfflineUser,
} from '../lib/offlineCache';
import {
  LICENSE_OFFLINE_GRACE_MS,
  LICENSE_RECHECK_INTERVAL_MS,
  clearStoredLicense,
  isWithinOfflineGrace,
  loadStoredLicense,
  saveStoredLicense,
  verifyLicenseWithServer,
} from '../lib/license';
import {
  hasCompletedCustomerOnboarding,
  loadCustomerOnboarding,
  markOnboardingChecklistDismissed,
  saveCustomerOnboarding,
} from '../components/CustomerOnboarding';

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

  it('enables Firestore persistent offline local cache and aggressive Workbox precaching', () => {
    const fb = fs.readFileSync(path.join(ROOT, 'src/lib/firebase.ts'), 'utf8');
    expect(fb).toContain('persistentLocalCache');
    expect(fb).toContain('persistentMultipleTabManager');

    const viteConfig = fs.readFileSync(path.join(ROOT, 'vite.config.ts'), 'utf8');
    expect(viteConfig).toContain('clientsClaim: true');
    expect(viteConfig).toContain('skipWaiting: true');
    expect(viteConfig).toContain('cleanupOutdatedCaches: true');
    expect(viteConfig).toContain('png,jpg,jpeg,webp');
  });

  it('persists and clears offline user profile and workspace snapshot in localStorage', () => {
    window.localStorage.clear();
    expect(loadOfflineUser()).toBeNull();
    expect(loadOfflineSnapshot()).toBeNull();

    saveOfflineUser({
      uid: 'u-offline-1',
      displayName: 'Alex Forge',
      email: 'alex@example.com',
      photoURL: null,
    });
    expect(loadOfflineUser()?.email).toBe('alex@example.com');

    saveOfflineSnapshot({
      preferredWeightUnit: 'lbs',
      bodyUnitSystem: 'imperial',
      activeDeloadWeek: true,
      bodyGoals: createSeedBodyGoals(),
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
      habits: createSeedHabits(),
    });
    const loaded = loadOfflineSnapshot();
    expect(loaded?.preferredWeightUnit).toBe('lbs');
    expect(loaded?.activeDeloadWeek).toBe(true);

    clearOfflineCache();
    expect(loadOfflineUser()).toBeNull();
    expect(loadOfflineSnapshot()).toBeNull();
  });

  it('protects App boot from hanging offline and preloads lazy tool chunks when online', () => {
    const appSrc = fs.readFileSync(path.join(ROOT, 'src/App.tsx'), 'utf8');
    expect(appSrc).toContain('loadOfflineUser()');
    expect(appSrc).toContain('loadOfflineSnapshot()');
    expect(appSrc).toContain('saveOfflineSnapshot(');
    expect(appSrc).toContain('authTimeout');
    expect(appSrc).toContain("import('./components/StudyPlannerView')");
    expect(appSrc).toContain("import('./components/MealPlannerView')");
    expect(appSrc).toContain("import('./components/WorkoutLogView')");
    expect(appSrc).toContain('Object.getPrototypeOf(value)');
  });

  it('starts new signed-in users with empty data while keeping sample data for demo mode', async () => {
    const seed = await import('../data/seedData');
    const emptyStudy = seed.createEmptyStudyState();
    const emptyMeal = seed.createEmptyMealState();
    const emptyBodyGoals = seed.createEmptyBodyGoals();

    expect(emptyStudy.subjects).toHaveLength(0);
    expect(emptyStudy.tasks).toHaveLength(0);
    expect(emptyStudy.sessions).toHaveLength(0);
    expect(Object.keys(emptyMeal.daysMap)).toHaveLength(0);
    expect(emptyMeal.manualItems).toHaveLength(0);
    expect(emptyBodyGoals.goalTitle).toBe('');
    expect(emptyBodyGoals.targetWeightKg).toBeUndefined();
    expect(emptyBodyGoals.heightCm).toBeUndefined();

    const appSrc = fs.readFileSync(path.join(ROOT, 'src/App.tsx'), 'utf8');
    expect(appSrc).toContain('createEmptyStudyState()');
    expect(appSrc).toContain('createEmptyMealState()');
    expect(appSrc).toContain('loadDemoWorkspace()');
    expect(appSrc).toContain('resetToEmptyWorkspace()');
  });

  it('keeps intro page working offline with lean precache and clear offline sign-in handling', () => {
    const viteConfig = fs.readFileSync(path.join(ROOT, 'vite.config.ts'), 'utf8');
    expect(viteConfig).toContain("globIgnores: ['**/assets/aistudio/**']");
    expect(viteConfig).toContain('assets/aistudio/maloxie-logo_5b8c7c60.png');
    expect(viteConfig).toContain('assets/aistudio/maloxie-logo-white_8c44896e.png');

    const signInSrc = fs.readFileSync(path.join(ROOT, 'src/components/SignInHome.tsx'), 'utf8');
    expect(signInSrc).toContain('useOnlineStatus()');
    expect(signInSrc).toContain('t.auth.offlineSignInHint');

    const appSrc = fs.readFileSync(path.join(ROOT, 'src/App.tsx'), 'utf8');
    expect(appSrc).toContain('setAuthError(t.auth.offlineSignInHint)');

    for (const opt of LANGUAGE_OPTIONS) {
      expect(TRANSLATIONS[opt.code].auth.offlineSignInHint.length).toBeGreaterThan(10);
    }
  });

  it('starts all five tool views with blank form inputs instead of hardcoded sample values', () => {
    const workoutSrc = fs.readFileSync(path.join(ROOT, 'src/components/WorkoutLogView.tsx'), 'utf8');
    expect(workoutSrc).not.toContain('Push A — Upper Chest & Delts');
    expect(workoutSrc).not.toContain("useState('7.5')");
    expect(workoutSrc).not.toContain('useState(7.5)');
    expect(workoutSrc).not.toContain("useState('100')");
    expect(workoutSrc).not.toContain("useState('120')");
    expect(workoutSrc).not.toContain('useState([DEFAULT_WARMUPS[0]])');

    const bodySrc = fs.readFileSync(path.join(ROOT, 'src/components/BodyProgressView.tsx'), 'utf8');
    expect(bodySrc).not.toContain("useState('75.5')");
    expect(bodySrc).not.toContain("useState('14.5')");
    expect(bodySrc).not.toContain("chest: '102.5'");
    expect(bodySrc).not.toContain("waist: '79.5'");

    const mealSrc = fs.readFileSync(path.join(ROOT, 'src/components/MealPlannerView.tsx'), 'utf8');
    expect(mealSrc).not.toContain("useState('520')");
    expect(mealSrc).not.toContain('Chicken breast, 300g, Protein');
    expect(mealSrc).not.toContain("useState('4.50')");

    const studySrc = fs.readFileSync(path.join(ROOT, 'src/components/StudyPlannerView.tsx'), 'utf8');
    expect(studySrc).not.toContain("useState('88')");
    expect(studySrc).not.toContain("useState('20')");

    const habitSrc = fs.readFileSync(path.join(ROOT, 'src/components/HabitTrackerView.tsx'), 'utf8');
    expect(habitSrc).not.toContain("useState('08:30')");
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
      'src/components/ContactButton.tsx',
      'src/components/GettingStartedGuide.tsx',
      'src/components/AlertCenter.tsx',
    ];
    for (const rel of modalFiles) {
      const src = fs.readFileSync(path.join(ROOT, rel), 'utf8');
      expect(src, `${rel} should use createPortal`).toContain('createPortal(');
      expect(src, `${rel} should portal above z-40 sidebar`).toMatch(/z-\[(60|65|70)\]/);
    }
  });

  it('renders pure-CSS glass buttons and backgrounds without extra WebGL contexts and gates crosshair to fine pointers', () => {
    const btnSrc = fs.readFileSync(path.join(ROOT, 'src/components/ForgeButton.tsx'), 'utf8');
    expect(btnSrc).not.toContain('SoapBubble');
    expect(btnSrc).toContain('hexToRgba');

    const bgSrc = fs.readFileSync(path.join(ROOT, 'src/components/ForgeBackground.tsx'), 'utf8');
    expect(bgSrc).not.toContain('FluxLines');
    expect(bgSrc).toContain('radial-gradient');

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
  it('gates workspace tools behind user authentication (or demo mode) and renders MetallicPaint logo', () => {
    const appSrc = fs.readFileSync(path.join(ROOT, 'src/App.tsx'), 'utf8');
    expect(appSrc).toContain('if (!displayUser && !demoMode)');
    expect(appSrc).toContain('<SignInHome');
    expect(appSrc).toContain('<GettingStartedGuide');

    const signInSrc = fs.readFileSync(path.join(ROOT, 'src/components/SignInHome.tsx'), 'utf8');
    expect(signInSrc).toContain("from '@/components/MetallicPaint'");
    expect(signInSrc).toContain('/assets/aistudio/maloxie-logo_5b8c7c60.png');
    expect(signInSrc).toContain('t.auth.signInGoogle');
    expect(signInSrc).toContain('onEnterDemo');
    expect(signInSrc).toContain('t.auth.useDemo');
    expect(TRANSLATIONS.en.auth.signInGoogle).toBe('Sign in with Google');
  });
});

describe('Persistent sign-in, themed Maloxie app icons, visual guide, and demo mode', () => {
  it('configures persistent Firebase Auth storage with popup redirect resolver', () => {
    const fb = fs.readFileSync(path.join(ROOT, 'src/lib/firebase.ts'), 'utf8');
    expect(fb).toContain('indexedDBLocalPersistence');
    expect(fb).toContain('browserLocalPersistence');
    expect(fb).toContain('browserPopupRedirectResolver');
    expect(fb).toContain('initializeAuth(');
  });

  it('uses the real Maloxie logo on SVG and PNG app icons matching the obsidian theme', () => {
    const svg = fs.readFileSync(path.join(ROOT, 'public/icon.svg'), 'utf8');
    expect(svg).toContain('data:image/png;base64,');
    expect(svg).toContain('maloxie-bg');
    expect(svg).not.toContain('M114 148C114 134');

    const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
    expect(html).toContain('href="/pwa-192x192.png"');
    expect(html).toContain('href="/apple-touch-icon.png"');
  });

  it('provides localized demo mode and visual guide copy across all 6 languages', () => {
    for (const opt of LANGUAGE_OPTIONS) {
      const bundle = TRANSLATIONS[opt.code];
      expect(bundle.auth.useDemo.length).toBeGreaterThan(0);
      expect(bundle.auth.demoModeTitle.length).toBeGreaterThan(0);
      expect(bundle.guide.modalTitle.length).toBeGreaterThan(0);
      expect(bundle.guide.steps.study.title.length).toBeGreaterThan(0);
      expect(bundle.guide.steps.meals.title.length).toBeGreaterThan(0);
      expect(bundle.guide.steps.fitness.title.length).toBeGreaterThan(0);
      expect(bundle.guide.steps.habitsAi.title.length).toBeGreaterThan(0);
    }
  });
});

describe('Android install option, support contact, and 6-language switcher', () => {
  it('supports Android installation detection and platform tab instructions', () => {
    const hookSrc = fs.readFileSync(path.join(ROOT, 'src/hooks/usePWAInstall.ts'), 'utf8');
    expect(hookSrc).toContain('detectIsAndroid');
    expect(hookSrc).toContain('isAndroid');

    const pwaSrc = fs.readFileSync(path.join(ROOT, 'src/components/PWAInstallButton.tsx'), 'utf8');
    expect(pwaSrc).toContain("platform === 'android'");
    expect(pwaSrc).toContain("platform === 'ios'");
    expect(pwaSrc).toContain('t.pwa.androidTab');
    expect(pwaSrc).toContain('t.pwa.installNowAndroid');
  });

  it('provides a ContactButton targeting maloxieforge@gmail.com without window.open or window.alert', () => {
    const contactSrc = fs.readFileSync(path.join(ROOT, 'src/components/ContactButton.tsx'), 'utf8');
    expect(contactSrc).toContain('maloxieforge@gmail.com');
    expect(contactSrc).toContain('mailto:');
    expect(contactSrc).not.toContain('window.open');
    expect(contactSrc).not.toContain('window.alert');
  });

  it('ships complete translations for English, French, Portuguese, Spanish, Italian, and Japanese', () => {
    const codes = LANGUAGE_OPTIONS.map((opt) => opt.code);
    expect(codes).toEqual(['en', 'fr', 'pt', 'es', 'it', 'ja']);

    for (const opt of LANGUAGE_OPTIONS) {
      const bundle = TRANSLATIONS[opt.code];
      expect(bundle.nav.home.length).toBeGreaterThan(0);
      expect(bundle.auth.signInGoogle.length).toBeGreaterThan(0);
      expect(bundle.pwa.androidTab.length).toBeGreaterThan(0);
      expect(bundle.pwa.androidStep1.length).toBeGreaterThan(0);
      expect(bundle.contact.buttonLabel.length).toBeGreaterThan(0);
      expect(bundle.alerts.offlineBanner.length).toBeGreaterThan(0);
      expect(bundle.home.capacityHeading(75)).toContain('75');
    }
  });
});

describe('Gumroad license gate and verification', () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.restoreAllMocks();
  });

  it('stores, validates, clears, and checks 7-day offline grace for saved licenses', () => {
    expect(loadStoredLicense()).toBeNull();
    const now = Date.now();
    const saved = {
      licenseKey: 'ABCD-1234-EFGH-5678',
      planName: 'Maloxie Forge',
      isSubscription: false,
      lastVerifiedAt: now,
    };
    saveStoredLicense(saved);
    expect(loadStoredLicense()).toEqual(saved);
    expect(isWithinOfflineGrace(saved, now + LICENSE_RECHECK_INTERVAL_MS)).toBe(true);
    expect(isWithinOfflineGrace(saved, now + LICENSE_OFFLINE_GRACE_MS)).toBe(true);
    expect(isWithinOfflineGrace(saved, now + LICENSE_OFFLINE_GRACE_MS + 1000)).toBe(false);

    clearStoredLicense();
    expect(loadStoredLicense()).toBeNull();
  });

  it('maps server responses cleanly for valid, invalid (403), and unreachable (503) states', async () => {
    Object.defineProperty(window.navigator, 'onLine', { configurable: true, value: true });

    const fetchSpy = vi.spyOn(globalThis, 'fetch');

    fetchSpy.mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          valid: true,
          planName: 'All-Access Monthly',
          isSubscription: true,
          email: 'buyer@example.com',
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );
    const ok = await verifyLicenseWithServer('KEY-OK', true);
    expect(ok).toEqual({
      status: 'valid',
      planName: 'All-Access Monthly',
      isSubscription: true,
      email: 'buyer@example.com',
    });

    fetchSpy.mockResolvedValueOnce(
      new Response(
        JSON.stringify({ valid: false, reason: 'Activation limit reached for this license key.' }),
        { status: 403, headers: { 'Content-Type': 'application/json' } },
      ),
    );
    const rejected = await verifyLicenseWithServer('KEY-LIMIT', true);
    expect(rejected).toEqual({
      status: 'invalid',
      reason: 'Activation limit reached for this license key.',
    });

    fetchSpy.mockResolvedValueOnce(
      new Response(JSON.stringify({ valid: false, reason: 'Server unavailable' }), {
        status: 503,
        headers: { 'Content-Type': 'application/json' },
      }),
    );
    const down = await verifyLicenseWithServer('KEY-DOWN', false);
    expect(down.status).toBe('unreachable');
  });

  it('wires server endpoint rules, LicenseGate wrapper, and Manage / Switch License button', () => {
    const serverSrc = fs.readFileSync(path.join(ROOT, 'server.ts'), 'utf8');
    expect(serverSrc).toContain("'/api/verify-license'");
    expect(serverSrc).toContain('IwPWs0_3LFq7ElSfSNe_jg==');
    expect(serverSrc).toContain('dZWTbmLNHnCwENImfaXOdA==');
    expect(serverSrc).toContain('maxUses: 3');
    expect(serverSrc).toContain('maxUses: 21');
    expect(serverSrc).toContain('https://api.gumroad.com/v2/licenses/verify');
    expect(serverSrc).toContain('refunded');
    expect(serverSrc).toContain('chargebacked');
    expect(serverSrc).toContain('subscription_failed_at');
    expect(serverSrc).toContain('subscription_ended_at');
    expect(serverSrc).toContain('Activation limit reached for this license key.');

    const mainSrc = fs.readFileSync(path.join(ROOT, 'src/main.tsx'), 'utf8');
    expect(mainSrc).toContain('<LicenseGate>');

    const appSrc = fs.readFileSync(path.join(ROOT, 'src/App.tsx'), 'utf8');
    expect(appSrc).toContain('Manage / Switch License');

    const gateSrc = fs.readFileSync(path.join(ROOT, 'src/components/LicenseGate.tsx'), 'utf8');
    expect(gateSrc).toContain('maloxieforge@gmail.com');
    expect(gateSrc).toContain('Unlock App');
    expect(gateSrc).not.toContain('IwPWs0_3LFq7ElSfSNe_jg==');
    expect(gateSrc).not.toContain('dZWTbmLNHnCwENImfaXOdA==');
  });
});

describe('Customer onboarding wizard and checklist', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('persists onboarding completion, focus areas, and checklist dismissal per user scope', () => {
    expect(loadCustomerOnboarding('u-1')).toBeNull();
    expect(hasCompletedCustomerOnboarding('u-1')).toBe(false);

    saveCustomerOnboarding('u-1', {
      completed: true,
      focusAreas: ['workout', 'meals'],
      completedAt: Date.now(),
      checklistDismissed: false,
    });
    expect(hasCompletedCustomerOnboarding('u-1')).toBe(true);
    expect(loadCustomerOnboarding('u-1')?.focusAreas).toEqual(['workout', 'meals']);
    expect(loadCustomerOnboarding('u-2')).toBeNull();

    markOnboardingChecklistDismissed('u-1');
    expect(loadCustomerOnboarding('u-1')?.checklistDismissed).toBe(true);
    expect(hasCompletedCustomerOnboarding('u-1')).toBe(true);
  });

  it('portals onboarding above the sidebar, keeps goal fields blank, and wires into App and ForgeHome', () => {
    const src = fs.readFileSync(path.join(ROOT, 'src/components/CustomerOnboarding.tsx'), 'utf8');
    expect(src).toContain('createPortal(');
    expect(src).toMatch(/z-\[(60|65|70)\]/);
    expect(src).toContain('OnboardingChecklist');
    expect(src).not.toContain("useState('2200')");
    expect(src).not.toContain("useState('150')");
    expect(src).not.toContain("useState('75.5')");

    const appSrc = fs.readFileSync(path.join(ROOT, 'src/App.tsx'), 'utf8');
    expect(appSrc).toContain('<CustomerOnboarding');
    expect(appSrc).toContain('showOnboardingChecklist');

    const homeSrc = fs.readFileSync(path.join(ROOT, 'src/components/ForgeHome.tsx'), 'utf8');
    expect(homeSrc).toContain('<OnboardingChecklist');
  });
});
