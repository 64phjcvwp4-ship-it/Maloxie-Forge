import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  Bell,
  BookOpen,
  Dumbbell,
  Flame,
  HelpCircle,
  Home,
  KeyRound,
  LogIn,
  LogOut,
  Menu,
  Scale,
  Sparkles,
  Utensils,
  X,
} from 'lucide-react';
import {
  auth,
  db,
  ensureUserWorkspace,
  handleFirestoreError,
  OperationType,
  signInWithGoogle,
  signOutForge,
  testFirestoreConnection,
} from './lib/firebase';
import {
  createEmptyBodyGoals,
  createEmptyMealState,
  createEmptyStudyState,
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
} from './data/seedData';
import type {
  BodyGoalSettings,
  BodyWinItem,
  ClothingSizeItem,
  HabitItem,
  MealPlannerState,
  MeasurementLogItem,
  PersonalRecordItem,
  PhotoSetItem,
  StudyPlannerState,
  ToolId,
  TrainingGoalItem,
  WeightLogItem,
  WorkoutLogItem,
  WorkoutTemplateItem,
} from './types/forge';
import { ForgeHome } from './components/ForgeHome';
const StudyPlannerView = lazy(() =>
  import('./components/StudyPlannerView').then((m) => ({ default: m.StudyPlannerView })),
);
const MealPlannerView = lazy(() =>
  import('./components/MealPlannerView').then((m) => ({ default: m.MealPlannerView })),
);
const WorkoutLogView = lazy(() =>
  import('./components/WorkoutLogView').then((m) => ({ default: m.WorkoutLogView })),
);
const BodyProgressView = lazy(() =>
  import('./components/BodyProgressView').then((m) => ({ default: m.BodyProgressView })),
);
const HabitTrackerView = lazy(() =>
  import('./components/HabitTrackerView').then((m) => ({ default: m.HabitTrackerView })),
);
const MaloxieAIView = lazy(() =>
  import('./components/MaloxieAIView').then((m) => ({ default: m.MaloxieAIView })),
);
import type { MaloxieScope } from './lib/maloxieAi';
import {
  getNotificationPermission,
  requestNotificationPermission,
  sendForgeNotification,
  type NotificationPermissionState,
} from './lib/notifications';
import { useHabitReminders } from './hooks/useHabitReminders';
import { AlertCenter } from './components/AlertCenter';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PWAInstallButton } from './components/PWAInstallButton';
import { ContactButton } from './components/ContactButton';
import { LanguageSwitcher } from './components/LanguageSwitcher';
import {
  GettingStartedGuide,
  hasDismissedExamples,
  markExamplesDismissed,
  markGuideSeen,
} from './components/GettingStartedGuide';
import {
  CustomerOnboarding,
  loadCustomerOnboarding,
  markOnboardingChecklistDismissed,
  saveCustomerOnboarding,
  type CustomerOnboardingResult,
  type OnboardingFocusId,
} from './components/CustomerOnboarding';
import { useLanguage } from './contexts/LanguageContext';
import { SignInHome } from './components/SignInHome';
import { useLicense } from './components/LicenseGate';
import { ForgeButton, ForgeIconButton } from './components/ForgeButton';
import { ForgeBackground } from './components/ForgeBackground';
import { ForgeCrosshair } from './components/ForgeCrosshair';
import {
  clearOfflineCache,
  loadOfflineSnapshot,
  loadOfflineUser,
  saveOfflineSnapshot,
  saveOfflineUser,
  type OfflineUserProfile,
} from './lib/offlineCache';

const NAV_ITEMS: { id: ToolId; label: string; icon: typeof Home; activeTint: string }[] = [
  { id: 'home', label: 'Home', icon: Home, activeTint: '#09090b' },
  { id: 'ai', label: 'Maloxie AI', icon: Sparkles, activeTint: '#09090b' },
  { id: 'planner', label: 'Study Planner', icon: BookOpen, activeTint: '#7F011F' },
  { id: 'meals', label: 'Meal Planner', icon: Utensils, activeTint: '#A84A28' },
  { id: 'workout', label: 'Workout Log', icon: Dumbbell, activeTint: '#d97706' },
  { id: 'body', label: 'Body Progress', icon: Scale, activeTint: '#1d4ed8' },
  { id: 'habits', label: 'Habit Tracker', icon: Flame, activeTint: '#6d28d9' },
];

const TOPBAR_THEMES: Record<
  ToolId,
  {
    barClass: string;
    subtitleClass: string;
    buttonTint: string;
    buttonTextClass: string;
    dark: boolean;
  }
> = {
  home: {
    barClass: 'bg-white/48 border-zinc-200/60 text-zinc-950',
    subtitleClass: 'text-zinc-500',
    buttonTint: '#ffffff',
    buttonTextClass: 'text-zinc-950',
    dark: false,
  },
  ai: {
    barClass: 'bg-white/48 border-zinc-200/60 text-zinc-950',
    subtitleClass: 'text-zinc-500',
    buttonTint: '#ffffff',
    buttonTextClass: 'text-zinc-950',
    dark: false,
  },
  planner: {
    barClass: 'bg-[#FBF6E8]/48 border-[#7F011F]/10 text-[#1F1A17]',
    subtitleClass: 'text-[#7F011F]/80',
    buttonTint: '#FBF6E8',
    buttonTextClass: 'text-[#1F1A17]',
    dark: false,
  },
  meals: {
    barClass: 'bg-[#F3F5EE]/48 border-[#A84A28]/10 text-[#1D241C]',
    subtitleClass: 'text-[#A84A28]/85',
    buttonTint: '#F3F5EE',
    buttonTextClass: 'text-[#1D241C]',
    dark: false,
  },
  workout: {
    barClass: 'bg-[#0B0B0E]/52 border-[#E89B3C]/14 text-[#F3F1EE]',
    subtitleClass: 'text-[#E89B3C]',
    buttonTint: '#1B1B22',
    buttonTextClass: 'text-[#F3F1EE]',
    dark: true,
  },
  body: {
    barClass: 'bg-[#EFF4FA]/48 border-[#1D4ED8]/10 text-[#0F172A]',
    subtitleClass: 'text-[#1D4ED8]/85',
    buttonTint: '#EFF4FA',
    buttonTextClass: 'text-[#0F172A]',
    dark: false,
  },
  habits: {
    barClass: 'bg-[#141022]/52 border-[#A78BFA]/15 text-[#F5F3FF]',
    subtitleClass: 'text-[#A78BFA]',
    buttonTint: '#231D3A',
    buttonTextClass: 'text-[#F5F3FF]',
    dark: true,
  },
};

function sanitizeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '-').replace(/-+/g, '-').slice(0, 120);
  return cleaned || `id-${Date.now()}`;
}

function stripUndefined<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefined(item)) as unknown as T;
  }
  if (value && typeof value === 'object') {
    const proto = Object.getPrototypeOf(value);
    if (proto !== Object.prototype && proto !== null) {
      return value;
    }
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = stripUndefined(v);
      }
    }
    return out as T;
  }
  return value;
}

function calcE1RM(weightKg: number, reps: number): number {
  if (weightKg <= 0 || reps <= 0) return 0;
  if (reps === 1) return Number(weightKg.toFixed(1));
  return Number((weightKg * (1 + reps / 30)).toFixed(1));
}

export default function App() {
  const { t } = useLanguage();
  const { license, manageLicense } = useLicense();
  const [activeTool, setActiveTool] = useState<ToolId>('home');
  const [aiScope, setAiScope] = useState<MaloxieScope>('all');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Auth State (instant offline fallback profile so Home page opens offline immediately)
  const [user, setUser] = useState<User | null>(null);
  const [offlineUser, setOfflineUser] = useState<OfflineUserProfile | null>(() => loadOfflineUser());
  const [demoMode, setDemoMode] = useState(false);
  const [authLoading, setAuthLoading] = useState(() => {
    if (typeof navigator !== 'undefined' && !navigator.onLine) return false;
    return true;
  });
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [guideOpen, setGuideOpen] = useState(false);
  const [onboardingOpen, setOnboardingOpen] = useState(false);
  const [onboardingComplete, setOnboardingComplete] = useState(false);
  const [onboardingFocusAreas, setOnboardingFocusAreas] = useState<OnboardingFocusId[]>([]);
  const [showOnboardingChecklist, setShowOnboardingChecklist] = useState(false);
  const [showExamples, setShowExamples] = useState(false);

  // Hydrate initial workspace state from cached offline snapshot when available
  const [initialSnapshot] = useState(() => loadOfflineSnapshot());

  // Workspace Preferences
  const [preferredWeightUnit, setPreferredWeightUnit] = useState<'kg' | 'lbs'>(
    () => initialSnapshot?.preferredWeightUnit ?? 'kg',
  );
  const [bodyUnitSystem, setBodyUnitSystem] = useState<'metric' | 'imperial'>(
    () => initialSnapshot?.bodyUnitSystem ?? 'metric',
  );
  const [activeDeloadWeek, setActiveDeloadWeek] = useState(
    () => initialSnapshot?.activeDeloadWeek ?? false,
  );
  const [bodyGoals, setBodyGoals] = useState<BodyGoalSettings>(
    () => initialSnapshot?.bodyGoals ?? createEmptyBodyGoals(),
  );

  // Module States (hydrated from offline snapshot when present, otherwise blank for new users; demo mode loads sample data)
  const [studyState, setStudyState] = useState<StudyPlannerState>(
    () => initialSnapshot?.studyState ?? createEmptyStudyState(),
  );
  const [mealState, setMealState] = useState<MealPlannerState>(
    () => initialSnapshot?.mealState ?? createEmptyMealState(),
  );
  const [workouts, setWorkouts] = useState<WorkoutLogItem[]>(
    () => initialSnapshot?.workouts ?? [],
  );
  const [workoutTemplates, setWorkoutTemplates] = useState<WorkoutTemplateItem[]>(
    () => initialSnapshot?.workoutTemplates ?? [],
  );
  const [personalRecords, setPersonalRecords] = useState<PersonalRecordItem[]>(
    () => initialSnapshot?.personalRecords ?? [],
  );
  const [trainingGoals, setTrainingGoals] = useState<TrainingGoalItem[]>(
    () => initialSnapshot?.trainingGoals ?? [],
  );
  const [weightLogs, setWeightLogs] = useState<WeightLogItem[]>(
    () => initialSnapshot?.weightLogs ?? [],
  );
  const [measurementLogs, setMeasurementLogs] = useState<MeasurementLogItem[]>(
    () => initialSnapshot?.measurementLogs ?? [],
  );
  const [clothingSizes, setClothingSizes] = useState<ClothingSizeItem[]>(
    () => initialSnapshot?.clothingSizes ?? [],
  );
  const [bodyWins, setBodyWins] = useState<BodyWinItem[]>(
    () => initialSnapshot?.bodyWins ?? [],
  );
  const [photoSets, setPhotoSets] = useState<PhotoSetItem[]>([]);
  const [habits, setHabits] = useState<HabitItem[]>(
    () => initialSnapshot?.habits ?? [],
  );
  const [notifPermission, setNotifPermission] = useState<NotificationPermissionState>(() =>
    getNotificationPermission(),
  );

  useHabitReminders(habits);

  // Debounced Firestore write refs & dirty guards to prevent keystroke lag and echo overwrites
  const studyWriteTimerRef = useRef<number | null>(null);
  const mealWriteTimerRef = useRef<number | null>(null);
  const rootWriteTimerRef = useRef<number | null>(null);
  const studyDirtyRef = useRef(false);
  const mealDirtyRef = useRef(false);
  const rootDirtyRef = useRef(false);
  const latestStudyRef = useRef<StudyPlannerState>(studyState);
  const latestMealRef = useRef<MealPlannerState>(mealState);
  const pendingRootPatchRef = useRef<Record<string, unknown>>({});

  // Verify Firestore connectivity on mount & preload lazy tool chunks when online
  useEffect(() => {
    void testFirestoreConnection();
    return () => {
      if (studyWriteTimerRef.current !== null) window.clearTimeout(studyWriteTimerRef.current);
      if (mealWriteTimerRef.current !== null) window.clearTimeout(mealWriteTimerRef.current);
      if (rootWriteTimerRef.current !== null) window.clearTimeout(rootWriteTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || !navigator.onLine) return;
    const preload = () => {
      void import('./components/StudyPlannerView');
      void import('./components/MealPlannerView');
      void import('./components/WorkoutLogView');
      void import('./components/BodyProgressView');
      void import('./components/HabitTrackerView');
      void import('./components/MaloxieAIView');
    };
    if (typeof window.requestIdleCallback === 'function') {
      const id = window.requestIdleCallback(preload, { timeout: 2500 });
      return () => window.cancelIdleCallback(id);
    }
    const timer = window.setTimeout(preload, 1200);
    return () => window.clearTimeout(timer);
  }, []);

  // Debounced local offline snapshot so signed-in users see their latest data instantly offline
  useEffect(() => {
    if (!user) return;
    const timer = window.setTimeout(() => {
      saveOfflineSnapshot({
        preferredWeightUnit,
        bodyUnitSystem,
        activeDeloadWeek,
        bodyGoals,
        studyState,
        mealState,
        workouts,
        workoutTemplates,
        personalRecords,
        trainingGoals,
        weightLogs,
        measurementLogs,
        clothingSizes,
        bodyWins,
        habits,
      });
    }, 1500);
    return () => window.clearTimeout(timer);
  }, [
    user,
    preferredWeightUnit,
    bodyUnitSystem,
    activeDeloadWeek,
    bodyGoals,
    studyState,
    mealState,
    workouts,
    workoutTemplates,
    personalRecords,
    trainingGoals,
    weightLogs,
    measurementLogs,
    clothingSizes,
    bodyWins,
    habits,
  ]);

  // Initialize empty starter state docs for new users so they can enter their own values
  const seedWorkspaceIfEmpty = useCallback(async (uid: string) => {
    try {
      const plannerRef = doc(db, 'users', uid, 'planner', 'state');
      const plannerSnap = await getDoc(plannerRef);
      if (!plannerSnap.exists()) {
        await setDoc(
          plannerRef,
          stripUndefined({
            ownerId: uid,
            ...createEmptyStudyState(),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          }),
        );
      }

      const mealRef = doc(db, 'users', uid, 'mealPlanner', 'state');
      const mealSnap = await getDoc(mealRef);
      if (!mealSnap.exists()) {
        await setDoc(
          mealRef,
          stripUndefined({
            ownerId: uid,
            ...createEmptyMealState(),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          }),
        );
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `users/${uid}`);
    }
  }, []);

  // Auth listener + Firestore realtime sync
  useEffect(() => {
    let unsubs: (() => void)[] = [];
    // Never hang on "Checking your session..." when offline or on slow networks
    const authTimeout = window.setTimeout(() => {
      setAuthLoading(false);
    }, 1500);

    const unsubAuth = onAuthStateChanged(auth, async (nextUser) => {
      window.clearTimeout(authTimeout);
      unsubs.forEach((u) => u());
      unsubs = [];
      if (studyWriteTimerRef.current !== null) {
        window.clearTimeout(studyWriteTimerRef.current);
        studyWriteTimerRef.current = null;
      }
      if (mealWriteTimerRef.current !== null) {
        window.clearTimeout(mealWriteTimerRef.current);
        mealWriteTimerRef.current = null;
      }
      if (rootWriteTimerRef.current !== null) {
        window.clearTimeout(rootWriteTimerRef.current);
        rootWriteTimerRef.current = null;
      }
      studyDirtyRef.current = false;
      mealDirtyRef.current = false;
      rootDirtyRef.current = false;
      pendingRootPatchRef.current = {};

      setUser(nextUser);
      if (nextUser) {
        const profile: OfflineUserProfile = {
          uid: nextUser.uid,
          displayName: nextUser.displayName,
          email: nextUser.email,
          photoURL: nextUser.photoURL,
        };
        saveOfflineUser(profile);
        setOfflineUser(profile);
        setDemoMode(false);
      } else if (typeof navigator !== 'undefined' && navigator.onLine) {
        setOfflineUser(null);
      }
      setAuthLoading(false);

      if (!nextUser) {
        return;
      }

      const scopeKey = nextUser.uid;
      const existingOnboarding = loadCustomerOnboarding(scopeKey);
      setOnboardingComplete(Boolean(existingOnboarding?.completed));
      setOnboardingFocusAreas(existingOnboarding?.focusAreas ?? []);
      setShowOnboardingChecklist(!existingOnboarding?.checklistDismissed);
      setShowExamples(!hasDismissedExamples(scopeKey));
      if (!existingOnboarding) {
        setOnboardingOpen(true);
      }

      if (typeof navigator === 'undefined' || navigator.onLine) {
        try {
          await ensureUserWorkspace(nextUser);
          await seedWorkspaceIfEmpty(nextUser.uid);
        } catch (err) {
          if (typeof navigator === 'undefined' || navigator.onLine) {
            setAuthError(err instanceof Error ? err.message : 'Workspace initialization failed.');
          }
        }
      }

      const uid = nextUser.uid;

      // Root Workspace Preferences
      unsubs.push(
        onSnapshot(
          doc(db, 'users', uid),
          (snap) => {
            if (!snap.exists() || rootDirtyRef.current) return;
            const d = snap.data();
            if (d.preferredWeightUnit === 'kg' || d.preferredWeightUnit === 'lbs') {
              setPreferredWeightUnit(d.preferredWeightUnit);
            }
            if (d.bodyUnitSystem === 'metric' || d.bodyUnitSystem === 'imperial') {
              setBodyUnitSystem(d.bodyUnitSystem);
            }
            if (typeof d.activeDeloadWeek === 'boolean') {
              setActiveDeloadWeek(d.activeDeloadWeek);
            }
            if (d.bodyGoals && typeof d.bodyGoals === 'object') {
              setBodyGoals(d.bodyGoals as BodyGoalSettings);
            }
          },
          (err) => handleFirestoreError(err, OperationType.GET, `users/${uid}`),
        ),
      );

      // Study Planner State
      unsubs.push(
        onSnapshot(
          doc(db, 'users', uid, 'planner', 'state'),
          (snap) => {
            if (!snap.exists() || studyDirtyRef.current) return;
            const d = snap.data();
            setStudyState({
              subjects: d.subjects || [],
              tasks: d.tasks || [],
              timeBlocks: d.timeBlocks || [],
              sessions: d.sessions || [],
              assignments: d.assignments || [],
              exams: d.exams || [],
              grades: d.grades || [],
              resources: d.resources || [],
              dailyEntries: d.dailyEntries || {},
              weeklyReviews: d.weeklyReviews || {},
              goals: d.goals || [],
              wins: d.wins || [],
              dailyStudyGoalHours: Number(d.dailyStudyGoalHours) || 4,
              pomodoroSettings: d.pomodoroSettings || { focusMin: 25, shortBreakMin: 5, longBreakMin: 15 },
            });
          },
          (err) => handleFirestoreError(err, OperationType.GET, `users/${uid}/planner/state`),
        ),
      );

      // Meal Planner State
      unsubs.push(
        onSnapshot(
          doc(db, 'users', uid, 'mealPlanner', 'state'),
          (snap) => {
            if (!snap.exists() || mealDirtyRef.current) return;
            const d = snap.data();
            setMealState({
              planningHorizonWeeks: Number(d.planningHorizonWeeks) || 2,
              daysMap: d.daysMap || {},
              customRecipes: d.customRecipes || [],
              favoriteIds: d.favoriteIds || [],
              targets: d.targets || { calories: 2150, protein: 150, carbs: 210, fat: 72, weeklyBudget: 120 },
              householdMultiplier: Number(d.householdMultiplier) || 1,
              checkedKeys: d.checkedKeys || [],
              alreadyHaveKeys: d.alreadyHaveKeys || [],
              manualItems: d.manualItems || [],
              completedPrepTaskIds: d.completedPrepTaskIds || [],
              currencyCode: d.currencyCode || 'USD',
              regionalPriceFactor: Number(d.regionalPriceFactor) || 1,
            });
          },
          (err) => handleFirestoreError(err, OperationType.GET, `users/${uid}/mealPlanner/state`),
        ),
      );

      const listenCol = <T extends { id: string }>(
        colName: string,
        setter: (items: T[]) => void,
        sortFn?: (a: T, b: T) => number,
      ) => {
        const q = query(collection(db, 'users', uid, colName), where('ownerId', '==', uid));
        unsubs.push(
          onSnapshot(
            q,
            (snap) => {
              const items = snap.docs.map((docSnap) => ({
                ...(docSnap.data() as Omit<T, 'id'>),
                id: docSnap.id,
              })) as T[];
              if (sortFn) items.sort(sortFn);
              setter(items);
            },
            (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/${colName}`),
          ),
        );
      };

      listenCol<WorkoutLogItem>('workouts', setWorkouts, (a, b) => b.date.localeCompare(a.date));
      listenCol<WorkoutTemplateItem>('workoutTemplates', setWorkoutTemplates);
      listenCol<PersonalRecordItem>('personalRecords', setPersonalRecords);
      listenCol<TrainingGoalItem>('trainingGoals', setTrainingGoals);
      listenCol<WeightLogItem>('weightLogs', setWeightLogs, (a, b) => a.date.localeCompare(b.date));
      listenCol<MeasurementLogItem>('measurementLogs', setMeasurementLogs, (a, b) =>
        a.date.localeCompare(b.date),
      );
      listenCol<ClothingSizeItem>('clothingSizes', setClothingSizes, (a, b) =>
        b.date.localeCompare(a.date),
      );
      listenCol<BodyWinItem>('bodyWins', setBodyWins, (a, b) => {
        if (Boolean(a.pinned) !== Boolean(b.pinned)) return a.pinned ? -1 : 1;
        return b.date.localeCompare(a.date);
      });
      listenCol<PhotoSetItem>('photoSets', setPhotoSets, (a, b) => a.date.localeCompare(b.date));
      listenCol<HabitItem>('habits', setHabits);
    });

    return () => {
      window.clearTimeout(authTimeout);
      unsubAuth();
      unsubs.forEach((u) => u());
    };
  }, [seedWorkspaceIfEmpty]);

  const resetToEmptyWorkspace = useCallback(() => {
    setPreferredWeightUnit('kg');
    setBodyUnitSystem('metric');
    setActiveDeloadWeek(false);
    setBodyGoals(createEmptyBodyGoals());
    setStudyState(createEmptyStudyState());
    setMealState(createEmptyMealState());
    setWorkouts([]);
    setWorkoutTemplates([]);
    setPersonalRecords([]);
    setTrainingGoals([]);
    setWeightLogs([]);
    setMeasurementLogs([]);
    setClothingSizes([]);
    setBodyWins([]);
    setPhotoSets([]);
    setHabits([]);
  }, []);

  const loadDemoWorkspace = useCallback(() => {
    setPreferredWeightUnit('kg');
    setBodyUnitSystem('metric');
    setActiveDeloadWeek(false);
    setBodyGoals(createSeedBodyGoals());
    setStudyState(createSeedStudyState());
    setMealState(createSeedMealState());
    setWorkouts(createSeedWorkouts());
    setWorkoutTemplates(createSeedWorkoutTemplates());
    setPersonalRecords(createSeedPRs());
    setTrainingGoals(createSeedTrainingGoals());
    setWeightLogs(createSeedWeightLogs());
    setMeasurementLogs(createSeedMeasurementLogs());
    setClothingSizes(createSeedClothingSizes());
    setBodyWins(createSeedBodyWins());
    setPhotoSets([]);
    setHabits(createSeedHabits());
  }, []);

  const handleSignIn = async () => {
    setAuthError(null);
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setAuthError(t.auth.offlineSignInHint);
      return;
    }
    setSigningIn(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Sign-in could not complete.');
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    setAuthError(null);
    setDemoMode(false);
    setMobileMenuOpen(false);
    setActiveTool('home');
    clearOfflineCache();
    setOfflineUser(null);
    resetToEmptyWorkspace();
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setUser(null);
      return;
    }
    try {
      await signOutForge();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Sign-out failed.');
    }
  };

  const handleEnterDemo = () => {
    setAuthError(null);
    loadDemoWorkspace();
    setDemoMode(true);
    setActiveTool('home');
    setShowExamples(!hasDismissedExamples('demo'));
    const existingOnboarding = loadCustomerOnboarding('demo');
    setOnboardingComplete(Boolean(existingOnboarding?.completed));
    setOnboardingFocusAreas(existingOnboarding?.focusAreas ?? []);
    setShowOnboardingChecklist(!existingOnboarding?.checklistDismissed);
    if (!existingOnboarding) {
      setOnboardingOpen(true);
    }
  };

  const handleExitDemo = () => {
    setDemoMode(false);
    resetToEmptyWorkspace();
    setMobileMenuOpen(false);
    setActiveTool('home');
    setGuideOpen(false);
    setOnboardingOpen(false);
    setShowOnboardingChecklist(false);
  };

  const handleCompleteOnboarding = (result: CustomerOnboardingResult) => {
    const scopeKey = user?.uid || 'demo';
    saveCustomerOnboarding(scopeKey, {
      completed: true,
      focusAreas: result.focusAreas,
      completedAt: Date.now(),
      checklistDismissed: false,
    });
    setOnboardingComplete(true);
    setOnboardingFocusAreas(result.focusAreas);
    setShowOnboardingChecklist(true);
    setOnboardingOpen(false);

    setPreferredWeightUnit(result.weightUnit);
    setBodyUnitSystem(result.bodyUnitSystem);

    const nextBodyGoals: BodyGoalSettings = {
      ...bodyGoals,
      ...(result.bodyGoalTitle ? { goalTitle: result.bodyGoalTitle } : {}),
      ...(result.targetWeightKg !== undefined ? { targetWeightKg: result.targetWeightKg } : {}),
    };
    setBodyGoals(nextBodyGoals);

    const rootPatch: Record<string, unknown> = {
      preferredWeightUnit: result.weightUnit,
      bodyUnitSystem: result.bodyUnitSystem,
      bodyGoals: nextBodyGoals,
    };
    if (result.displayName) {
      rootPatch.displayName = result.displayName;
    }
    void updateRootWorkspace(rootPatch);

    if (result.dailyStudyGoalHours !== undefined) {
      handleStudyChange({
        ...studyState,
        dailyStudyGoalHours: result.dailyStudyGoalHours,
      });
    }

    handleMealChange({
      ...mealState,
      currencyCode: result.currencyCode,
      targets: {
        ...mealState.targets,
        ...(result.dailyCalories !== undefined ? { calories: result.dailyCalories } : {}),
        ...(result.dailyProtein !== undefined ? { protein: result.dailyProtein } : {}),
      },
    });

    if (result.starterHabit) {
      void createColItem(
        'habits',
        {
          id: `hab-${Date.now()}`,
          ...result.starterHabit,
        },
        setHabits,
      );
    }

    if (result.launchTool !== 'home') {
      setActiveTool(result.launchTool);
    }
  };

  const handleSkipOnboarding = () => {
    const scopeKey = user?.uid || 'demo';
    const existing = loadCustomerOnboarding(scopeKey);
    saveCustomerOnboarding(scopeKey, {
      completed: existing?.completed ?? false,
      focusAreas: existing?.focusAreas ?? [],
      completedAt: existing?.completedAt ?? Date.now(),
      checklistDismissed: existing?.checklistDismissed ?? false,
    });
    setOnboardingOpen(false);
  };

  const handleDismissOnboardingChecklist = () => {
    const scopeKey = user?.uid || 'demo';
    markOnboardingChecklistDismissed(scopeKey);
    setShowOnboardingChecklist(false);
  };

  const handleCloseGuide = () => {
    setGuideOpen(false);
    const scopeKey = user?.uid || 'demo';
    markGuideSeen(scopeKey);
  };

  const handleDismissExamples = () => {
    setShowExamples(false);
    const scopeKey = user?.uid || 'demo';
    markExamplesDismissed(scopeKey);
  };

  /* ==================== PERSISTENCE HANDLERS ==================== */
  const updateRootWorkspace = (patch: Record<string, unknown>) => {
    if (!user) return;
    const uid = user.uid;
    pendingRootPatchRef.current = { ...pendingRootPatchRef.current, ...patch };
    rootDirtyRef.current = true;
    if (rootWriteTimerRef.current !== null) {
      window.clearTimeout(rootWriteTimerRef.current);
    }
    rootWriteTimerRef.current = window.setTimeout(async () => {
      rootWriteTimerRef.current = null;
      const merged = pendingRootPatchRef.current;
      pendingRootPatchRef.current = {};
      try {
        await updateDoc(doc(db, 'users', uid), {
          ...stripUndefined(merged),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
      } finally {
        rootDirtyRef.current = false;
      }
    }, 350);
  };

  const handleStudyChange = (next: StudyPlannerState) => {
    setStudyState(next);
    latestStudyRef.current = next;
    if (!user) return;
    const uid = user.uid;
    studyDirtyRef.current = true;
    if (studyWriteTimerRef.current !== null) {
      window.clearTimeout(studyWriteTimerRef.current);
    }
    studyWriteTimerRef.current = window.setTimeout(async () => {
      studyWriteTimerRef.current = null;
      const snapshotToSave = latestStudyRef.current;
      try {
        const ref = doc(db, 'users', uid, 'planner', 'state');
        await updateDoc(
          ref,
          stripUndefined({
            ...snapshotToSave,
            updatedAt: serverTimestamp(),
          }),
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${uid}/planner/state`);
      } finally {
        studyDirtyRef.current = false;
      }
    }, 350);
  };

  const handleMealChange = (next: MealPlannerState) => {
    setMealState(next);
    latestMealRef.current = next;
    if (!user) return;
    const uid = user.uid;
    mealDirtyRef.current = true;
    if (mealWriteTimerRef.current !== null) {
      window.clearTimeout(mealWriteTimerRef.current);
    }
    mealWriteTimerRef.current = window.setTimeout(async () => {
      mealWriteTimerRef.current = null;
      const snapshotToSave = latestMealRef.current;
      try {
        const ref = doc(db, 'users', uid, 'mealPlanner', 'state');
        await updateDoc(
          ref,
          stripUndefined({
            ...snapshotToSave,
            updatedAt: serverTimestamp(),
          }),
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${uid}/mealPlanner/state`);
      } finally {
        mealDirtyRef.current = false;
      }
    }, 350);
  };

  const handleSaveWorkout = async (workout: WorkoutLogItem) => {
    const cleanId = sanitizeId(workout.id);
    const normalizedWorkout = { ...workout, id: cleanId };
    setWorkouts((prev) => [normalizedWorkout, ...prev.filter((w) => w.id !== cleanId)]);

    // Auto-detect PR updates
    const updatedPRs: PersonalRecordItem[] = [];
    const nextPRMap = new Map(personalRecords.map((p) => [p.exerciseName.toLowerCase(), p]));

    for (const ex of normalizedWorkout.exercises) {
      for (const s of ex.sets) {
        if (!s.completed || s.isWarmup || s.weightKg <= 0 || s.reps <= 0) continue;
        const e1rm = calcE1RM(s.weightKg, s.reps);
        const setVol = Number((s.weightKg * s.reps).toFixed(1));
        const key = ex.name.toLowerCase();
        const existing = nextPRMap.get(key);
        const isBetter =
          !existing ||
          s.weightKg > existing.bestWeightKg ||
          e1rm > existing.bestEstimated1RMKg ||
          setVol > existing.bestSetVolumeKg;

        if (isBetter) {
          const nextPr: PersonalRecordItem = {
            id: existing?.id || sanitizeId(`pr-${key}`),
            exerciseName: ex.name.slice(0, 100),
            muscleGroup: ex.muscleGroup,
            bestWeightKg: Math.max(s.weightKg, existing?.bestWeightKg ?? 0),
            bestWeightReps:
              s.weightKg >= (existing?.bestWeightKg ?? 0) ? s.reps : existing?.bestWeightReps ?? s.reps,
            bestEstimated1RMKg: Math.max(e1rm, existing?.bestEstimated1RMKg ?? 0),
            bestSetVolumeKg: Math.max(setVol, existing?.bestSetVolumeKg ?? 0),
            achievedAt: normalizedWorkout.date,
            workoutId: cleanId,
          };
          nextPRMap.set(key, nextPr);
          updatedPRs.push(nextPr);
        }
      }
    }

    if (updatedPRs.length > 0) {
      setPersonalRecords(Array.from(nextPRMap.values()));
    }

    if (!user) return;
    try {
      const { id: _ignored, ...workoutRest } = normalizedWorkout;
      await setDoc(
        doc(db, 'users', user.uid, 'workouts', cleanId),
        stripUndefined({
          ownerId: user.uid,
          ...workoutRest,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        }),
      );

      await Promise.all(
        updatedPRs.map((pr) => {
          const { id: prId, ...prRest } = pr;
          return setDoc(
            doc(db, 'users', user.uid, 'personalRecords', sanitizeId(prId)),
            stripUndefined({
              ownerId: user.uid,
              ...prRest,
              updatedAt: serverTimestamp(),
            }),
          );
        }),
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}/workouts/${cleanId}`);
    }
  };

  const createColItem = async <T extends { id: string }>(
    colName: string,
    item: T,
    setter: React.Dispatch<React.SetStateAction<T[]>>,
    prepend = true,
  ) => {
    const cleanId = sanitizeId(item.id);
    const nextItem = { ...item, id: cleanId };
    setter((prev) => (prepend ? [nextItem, ...prev] : [...prev, nextItem]));
    if (!user) return;
    try {
      const { id: _id, ...rest } = nextItem;
      await setDoc(
        doc(db, 'users', user.uid, colName, cleanId),
        stripUndefined({
          ownerId: user.uid,
          ...rest,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        }),
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `users/${user.uid}/${colName}/${cleanId}`);
    }
  };

  const deleteColItem = async <T extends { id: string }>(
    colName: string,
    id: string,
    setter: React.Dispatch<React.SetStateAction<T[]>>,
  ) => {
    setter((prev) => prev.filter((item) => item.id !== id));
    if (!user) return;
    try {
      await deleteDoc(doc(db, 'users', user.uid, colName, sanitizeId(id)));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `users/${user.uid}/${colName}/${id}`);
    }
  };

  const activeNavMeta = NAV_ITEMS.find((n) => n.id === activeTool) || NAV_ITEMS[0];
  const topbarTheme = TOPBAR_THEMES[activeTool];

  const selectTool = (tool: ToolId) => {
    if (tool === 'ai' && activeTool !== 'ai') {
      setAiScope('all');
    }
    setActiveTool(tool);
    setMobileMenuOpen(false);
  };

  const openMaloxieAi = (scope: MaloxieScope) => {
    setAiScope(scope);
    setActiveTool('ai');
    setMobileMenuOpen(false);
  };

  const displayUser = user ?? offlineUser;

  if (!displayUser && !demoMode) {
    return (
      <div
        data-theme="light"
        className="relative min-h-dvh h-dvh bg-white text-zinc-950 overflow-hidden"
      >
        <ForgeCrosshair activeTool="home" />
        <ForgeBackground activeTool="home" />
        <AlertCenter activeTool="home" onOpenTool={selectTool} />
        <OfflineIndicator />
        {authLoading ? (
          <div className="relative z-10 min-h-dvh flex items-center justify-center p-6">
            <div className="glass-board rounded-3xl p-8 flex flex-col items-center gap-3 text-center">
              <img
                src="/assets/aistudio/maloxie-logo_5b8c7c60.png"
                alt="Maloxie Forge"
                className="w-12 h-12 object-contain"
              />
              <div className="font-display text-lg font-bold text-zinc-950">Maloxie Forge</div>
              <div className="text-xs text-zinc-500">{t.auth.checkingSession}</div>
            </div>
          </div>
        ) : (
          <SignInHome
            authLoading={authLoading}
            signingIn={signingIn}
            authError={authError}
            onDismissError={() => setAuthError(null)}
            onSignIn={handleSignIn}
            onEnterDemo={handleEnterDemo}
            licensePlanName={license?.planName}
            onManageLicense={manageLicense}
          />
        )}
      </div>
    );
  }

  return (
    <div
      data-theme="light"
      className="min-h-dvh h-dvh grid grid-cols-1 grid-rows-[minmax(0,1fr)] md:grid-cols-[268px_1fr] bg-white text-zinc-950 overflow-hidden print:block print:h-auto print:overflow-visible"
    >
      <ForgeCrosshair activeTool={activeTool} />
      <AlertCenter activeTool={activeTool} onOpenTool={selectTool} />
      <OfflineIndicator />
      <GettingStartedGuide
        open={guideOpen}
        onClose={handleCloseGuide}
        onOpenTool={selectTool}
      />
      <CustomerOnboarding
        open={onboardingOpen}
        initialDisplayName={displayUser?.displayName || ''}
        initialWeightUnit={preferredWeightUnit}
        initialBodyUnitSystem={bodyUnitSystem}
        initialCurrencyCode={mealState.currencyCode}
        initialFocusAreas={onboardingFocusAreas}
        planName={license?.planName}
        onComplete={handleCompleteOnboarding}
        onSkip={handleSkipOnboarding}
      />

      {/* Mobile Scrim */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-30 bg-zinc-950/30 backdrop-blur-xs md:hidden no-print"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Unified Glass Sidebar */}
      <aside
        className={`fixed md:static inset-y-0 left-0 z-40 md:z-10 w-[268px] bg-white/76 backdrop-blur-2xl border-r border-zinc-200/75 shadow-[inset_-1px_0_0_rgba(255,255,255,0.85)] flex flex-col gap-5 px-3.5 py-5 overflow-y-auto transition-transform duration-200 md:translate-x-0 no-print ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center gap-3 px-2 pb-1">
          <img
            src="/assets/aistudio/maloxie-logo_5b8c7c60.png"
            alt="Maloxie Forge"
            className="w-9 h-9 object-contain shrink-0"
          />
          <div className="min-w-0">
            <div className="font-display font-bold text-[17px] tracking-tight text-zinc-950 truncate">
              Maloxie Forge
            </div>
            <div className="text-[11px] text-zinc-500 truncate">{t.suiteTagline}</div>
          </div>
          <ForgeIconButton
            iconSize="sm"
            tint="#ffffff"
            opacity={0.85}
            onClick={() => setMobileMenuOpen(false)}
            aria-label={t.aria.closeNav}
            className="md:hidden ml-auto text-zinc-600 hover:text-zinc-950"
          >
            <X className="w-4 h-4" />
          </ForgeIconButton>
        </div>

        <nav className="flex flex-col gap-1.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTool === item.id;
            return (
              <ForgeButton
                key={item.id}
                size="nav"
                radius={14}
                tint={active ? item.activeTint : '#f4f4f5'}
                opacity={active ? 0.94 : 0.48}
                onClick={() => selectTool(item.id)}
                className={`text-sm whitespace-nowrap shrink-0 ${
                  active ? 'text-white font-semibold' : 'text-zinc-700 hover:text-zinc-950 font-medium'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-white' : 'text-zinc-500'}`} />
                <span>{t.nav[item.id]}</span>
              </ForgeButton>
            );
          })}
        </nav>

        {/* Single Sign-In Glass Account Box */}
        <div className="mt-auto pt-4 border-t border-zinc-200/80 space-y-3">
          {displayUser ? (
            <>
              <div className="glass-board-inset rounded-2xl p-2.5 flex items-center gap-2.5 min-w-0">
                {displayUser.photoURL ? (
                  <img
                    src={displayUser.photoURL}
                    alt={displayUser.displayName || 'Account'}
                    referrerPolicy="no-referrer"
                    className="w-9 h-9 rounded-xl object-cover border border-zinc-200 grayscale shrink-0"
                  />
                ) : (
                  <div className="w-9 h-9 rounded-xl bg-white/80 border border-zinc-200 flex items-center justify-center font-semibold text-xs text-zinc-900 shrink-0">
                    {(displayUser.displayName || displayUser.email || 'M')[0].toUpperCase()}
                  </div>
                )}
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-zinc-950 truncate">
                    {displayUser.displayName || 'Maloxie Member'}
                  </div>
                  <div className="text-[11px] text-zinc-500 truncate">{displayUser.email}</div>
                </div>
              </div>
              <ForgeButton
                size="md"
                fullWidth
                tint="#ffffff"
                opacity={0.9}
                onClick={handleSignOut}
                className="text-xs font-semibold text-zinc-900 whitespace-nowrap"
              >
                <LogOut className="w-3.5 h-3.5" />
                {t.auth.signOut}
              </ForgeButton>
            </>
          ) : (
            <div className="glass-board-inset rounded-2xl p-3 space-y-2.5">
              <div className="text-xs font-semibold text-zinc-950">{t.auth.demoModeTitle}</div>
              <p className="text-xs text-zinc-600 leading-relaxed">
                {t.auth.demoModeDesc}
              </p>
              <ForgeButton
                size="md"
                fullWidth
                disabled={authLoading}
                tint="#09090b"
                opacity={0.94}
                onClick={handleSignIn}
                className="text-white text-xs font-semibold whitespace-nowrap"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>{t.auth.signInGoogle}</span>
              </ForgeButton>
              <button
                type="button"
                onClick={handleExitDemo}
                className="w-full py-1 text-xs font-medium text-zinc-500 hover:text-zinc-950 transition"
              >
                {t.auth.exitDemo}
              </button>
            </div>
          )}
          <LanguageSwitcher />
          <ForgeButton
            size="md"
            fullWidth
            tint="#f4f4f5"
            opacity={0.78}
            onClick={() => setGuideOpen(true)}
            className="text-xs font-semibold text-zinc-900 whitespace-nowrap"
          >
            <HelpCircle className="w-3.5 h-3.5 shrink-0" />
            <span>{t.guide.buttonLabel}</span>
          </ForgeButton>
          <PWAInstallButton />
          <ContactButton />
          <button
            type="button"
            onClick={manageLicense}
            className="w-full flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-[11px] font-medium text-zinc-600 hover:text-zinc-950 hover:bg-zinc-950/5 transition whitespace-nowrap"
          >
            <KeyRound className="w-3.5 h-3.5 shrink-0" />
            <span>Manage / Switch License</span>
          </button>
          {license?.planName && (
            <div className="text-center text-[10px] font-medium text-zinc-400 truncate px-2 -mt-2">
              {license.planName}
              {license.isSubscription ? ' · Subscription' : ''}
            </div>
          )}
          {notifPermission === 'default' && (
            <ForgeButton
              size="md"
              fullWidth
              tint="#f4f4f5"
              opacity={0.78}
              onClick={() => {
                void requestNotificationPermission().then((perm) => {
                  setNotifPermission(perm);
                  if (perm === 'granted') {
                    void sendForgeNotification({
                      title: t.alerts.notificationsActiveTitle,
                      body: t.alerts.notificationsActiveBody,
                      tag: 'forge-notifications-ready',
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
        </div>
      </aside>

      {/* Main Content Viewport */}
      <main className="relative min-w-0 min-h-0 flex flex-col h-full overflow-hidden print:h-auto print:overflow-visible print:bg-white">
        <ForgeBackground activeTool={activeTool} />

        {/* Mobile Topbar (blends directly over active category backdrop) */}
        <header
          className={`md:hidden relative z-20 flex items-center gap-3 px-4 py-2.5 backdrop-blur-xl border-b transition-colors duration-300 shrink-0 no-print ${topbarTheme.barClass}`}
        >
          <ForgeIconButton
            iconSize="md"
            tint={topbarTheme.buttonTint}
            opacity={0.75}
            onClick={() => setMobileMenuOpen(true)}
            aria-label={t.aria.openNav}
            className={topbarTheme.buttonTextClass}
          >
            <Menu className="w-4 h-4" />
          </ForgeIconButton>
          <div className="flex items-center gap-2 font-display font-bold text-base whitespace-nowrap">
            <img
              src={
                topbarTheme.dark
                  ? '/assets/aistudio/maloxie-logo-white_8c44896e.png'
                  : '/assets/aistudio/maloxie-logo_5b8c7c60.png'
              }
              alt="Maloxie Forge"
              className="w-6 h-6 object-contain"
            />
            <span>Maloxie Forge</span>
          </div>
          <span className={`ml-auto text-xs font-medium truncate ${topbarTheme.subtitleClass}`}>
            {t.nav[activeNavMeta.id]}
          </span>
        </header>

        {authError && (
          <div className="relative z-10 px-5 py-2.5 bg-rose-50/85 backdrop-blur-xl border-b border-rose-200 text-xs text-rose-900 flex items-center justify-between gap-3 shrink-0 no-print">
            <span>{authError}</span>
            <ForgeButton
              size="xs"
              tint="#ffe4e6"
              opacity={0.85}
              onClick={() => setAuthError(null)}
              className="text-rose-900 text-xs font-semibold shrink-0"
            >
              {t.auth.dismiss}
            </ForgeButton>
          </div>
        )}

        <div className="relative z-10 flex-1 min-h-0 overflow-hidden print:overflow-visible">
          {activeTool === 'home' && (
            <ForgeHome
              user={displayUser}
              demoMode={demoMode}
              authLoading={authLoading}
              showExamples={showExamples}
              onDismissExamples={handleDismissExamples}
              showOnboardingChecklist={showOnboardingChecklist}
              onboardingComplete={onboardingComplete}
              onOpenOnboarding={() => setOnboardingOpen(true)}
              onDismissOnboardingChecklist={handleDismissOnboardingChecklist}
              onOpenGuide={() => setGuideOpen(true)}
              onSignIn={handleSignIn}
              onOpenTool={selectTool}
              studyState={studyState}
              mealState={mealState}
              workouts={workouts}
              weightLogs={weightLogs}
              targetWeightKg={bodyGoals.targetWeightKg}
              habits={habits}
            />
          )}

          {activeTool !== 'home' && (
            <Suspense fallback={<div className="h-full w-full" />}>
              {activeTool === 'ai' && (
                <MaloxieAIView
              initialScope={aiScope}
              snapshot={{
                studyState,
                mealState,
                workouts,
                workoutTemplates,
                personalRecords,
                trainingGoals,
                weightLogs,
                measurementLogs,
                clothingSizes,
                bodyWins,
                bodyGoals,
                habits,
                preferredWeightUnit,
                bodyUnitSystem,
                activeDeloadWeek,
              }}
              onOpenTool={selectTool}
              onUpdateStudy={handleStudyChange}
              onUpdateMeal={handleMealChange}
              onSaveWorkoutTemplate={(tpl) =>
                void createColItem('workoutTemplates', tpl, setWorkoutTemplates)
              }
              onCreateHabit={(habit) => void createColItem('habits', habit, setHabits)}
              onToggleDeloadWeek={(active) => {
                setActiveDeloadWeek(active);
                void updateRootWorkspace({ activeDeloadWeek: active });
              }}
            />
          )}

          {activeTool === 'planner' && (
            <StudyPlannerView
              state={studyState}
              onChange={handleStudyChange}
              onOpenMaloxieAi={() => openMaloxieAi('planner')}
            />
          )}

          {activeTool === 'meals' && (
            <MealPlannerView
              state={mealState}
              onChange={handleMealChange}
              onOpenMaloxieAi={() => openMaloxieAi('meals')}
            />
          )}

          {activeTool === 'workout' && (
            <WorkoutLogView
              preferredWeightUnit={preferredWeightUnit}
              onChangeWeightUnit={(unit) => {
                setPreferredWeightUnit(unit);
                void updateRootWorkspace({ preferredWeightUnit: unit });
              }}
              activeDeloadWeek={activeDeloadWeek}
              onToggleDeloadWeek={(active) => {
                setActiveDeloadWeek(active);
                void updateRootWorkspace({ activeDeloadWeek: active });
              }}
              workouts={workouts}
              templates={workoutTemplates}
              personalRecords={personalRecords}
              trainingGoals={trainingGoals}
              onSaveWorkout={handleSaveWorkout}
              onDeleteWorkout={(id) => void deleteColItem('workouts', id, setWorkouts)}
              onSaveTemplate={(tpl) =>
                void createColItem('workoutTemplates', tpl, setWorkoutTemplates)
              }
              onDeleteTemplate={(id) =>
                void deleteColItem('workoutTemplates', id, setWorkoutTemplates)
              }
              onSaveGoal={(goal) => void createColItem('trainingGoals', goal, setTrainingGoals)}
              onAchieveGoal={async (goalId) => {
                setTrainingGoals((prev) =>
                  prev.map((g) => (g.id === goalId ? { ...g, status: 'achieved' } : g)),
                );
                if (!user) return;
                try {
                  await updateDoc(doc(db, 'users', user.uid, 'trainingGoals', sanitizeId(goalId)), {
                    status: 'achieved',
                    updatedAt: serverTimestamp(),
                  });
                } catch (err) {
                  handleFirestoreError(
                    err,
                    OperationType.UPDATE,
                    `users/${user.uid}/trainingGoals/${goalId}`,
                  );
                }
              }}
              onDeleteGoal={(id) => void deleteColItem('trainingGoals', id, setTrainingGoals)}
              onOpenMaloxieAi={() => openMaloxieAi('workout')}
            />
          )}

          {activeTool === 'body' && (
            <BodyProgressView
              unitSystem={bodyUnitSystem}
              onChangeUnitSystem={(sys) => {
                setBodyUnitSystem(sys);
                void updateRootWorkspace({ bodyUnitSystem: sys });
              }}
              bodyGoals={bodyGoals}
              onUpdateBodyGoals={(goals) => {
                setBodyGoals(goals);
                void updateRootWorkspace({ bodyGoals: goals });
              }}
              weightLogs={weightLogs}
              measurementLogs={measurementLogs}
              clothingSizes={clothingSizes}
              bodyWins={bodyWins}
              photoSets={photoSets}
              onAddWeightLog={(item) =>
                void createColItem('weightLogs', item, setWeightLogs, false)
              }
              onDeleteWeightLog={(id) => void deleteColItem('weightLogs', id, setWeightLogs)}
              onAddMeasurementLog={(item) =>
                void createColItem('measurementLogs', item, setMeasurementLogs, false)
              }
              onDeleteMeasurementLog={(id) =>
                void deleteColItem('measurementLogs', id, setMeasurementLogs)
              }
              onAddClothingSize={(item) =>
                void createColItem('clothingSizes', item, setClothingSizes)
              }
              onDeleteClothingSize={(id) =>
                void deleteColItem('clothingSizes', id, setClothingSizes)
              }
              onAddBodyWin={(item) => void createColItem('bodyWins', item, setBodyWins)}
              onTogglePinWin={async (id, pinned) => {
                setBodyWins((prev) => prev.map((w) => (w.id === id ? { ...w, pinned } : w)));
                if (!user) return;
                try {
                  await updateDoc(doc(db, 'users', user.uid, 'bodyWins', sanitizeId(id)), {
                    pinned,
                    updatedAt: serverTimestamp(),
                  });
                } catch (err) {
                  handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}/bodyWins/${id}`);
                }
              }}
              onDeleteBodyWin={(id) => void deleteColItem('bodyWins', id, setBodyWins)}
              onAddPhotoSet={(item) => void createColItem('photoSets', item, setPhotoSets, false)}
              onDeletePhotoSet={(id) => void deleteColItem('photoSets', id, setPhotoSets)}
              onOpenMaloxieAi={() => openMaloxieAi('body')}
            />
          )}

          {activeTool === 'habits' && (
            <HabitTrackerView
              habits={habits}
              onCreateHabit={(habit) => void createColItem('habits', habit, setHabits)}
              onUpdateHabitStatus={async (habitId, patch) => {
                setHabits((prev) => prev.map((h) => (h.id === habitId ? { ...h, ...patch } : h)));
                if (!user) return;
                try {
                  await updateDoc(doc(db, 'users', user.uid, 'habits', sanitizeId(habitId)), {
                    streak: patch.streak,
                    streakFreeze: patch.streakFreeze,
                    frozenToday: patch.frozenToday,
                    completedToday: patch.completedToday,
                    history: patch.history,
                    lastActiveDate: patch.lastActiveDate,
                    updatedAt: serverTimestamp(),
                  });
                } catch (err) {
                  handleFirestoreError(
                    err,
                    OperationType.UPDATE,
                    `users/${user.uid}/habits/${habitId}`,
                  );
                }
              }}
              onUpdateHabitDetails={async (habitId, patch) => {
                setHabits((prev) => prev.map((h) => (h.id === habitId ? { ...h, ...patch } : h)));
                if (!user) return;
                try {
                  await updateDoc(doc(db, 'users', user.uid, 'habits', sanitizeId(habitId)), {
                    name: patch.name,
                    category: patch.category,
                    notes: patch.notes,
                    tags: patch.tags,
                    reminderTime: patch.reminderTime ?? '',
                    color: patch.color,
                    updatedAt: serverTimestamp(),
                  });
                } catch (err) {
                  handleFirestoreError(
                    err,
                    OperationType.UPDATE,
                    `users/${user.uid}/habits/${habitId}`,
                  );
                }
              }}
              onDeleteHabit={(id) => void deleteColItem('habits', id, setHabits)}
              onOpenMaloxieAi={() => openMaloxieAi('habits')}
            />
              )}
            </Suspense>
          )}
        </div>
      </main>
    </div>
  );
}
