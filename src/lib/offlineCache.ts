import type {
  BodyGoalSettings,
  BodyWinItem,
  ClothingSizeItem,
  HabitItem,
  MealPlannerState,
  MeasurementLogItem,
  PersonalRecordItem,
  StudyPlannerState,
  TrainingGoalItem,
  WeightLogItem,
  WorkoutLogItem,
  WorkoutTemplateItem,
} from '../types/forge';

const OFFLINE_USER_KEY = 'maloxie:offline_user:v1';
const OFFLINE_SNAPSHOT_KEY = 'maloxie:offline_snapshot:v1';

export interface OfflineUserProfile {
  uid: string;
  displayName: string | null;
  email: string | null;
  photoURL: string | null;
}

export interface OfflineWorkspaceSnapshot {
  preferredWeightUnit: 'kg' | 'lbs';
  bodyUnitSystem: 'metric' | 'imperial';
  activeDeloadWeek: boolean;
  bodyGoals: BodyGoalSettings;
  studyState: StudyPlannerState;
  mealState: MealPlannerState;
  workouts: WorkoutLogItem[];
  workoutTemplates: WorkoutTemplateItem[];
  personalRecords: PersonalRecordItem[];
  trainingGoals: TrainingGoalItem[];
  weightLogs: WeightLogItem[];
  measurementLogs: MeasurementLogItem[];
  clothingSizes: ClothingSizeItem[];
  bodyWins: BodyWinItem[];
  habits: HabitItem[];
}

export function loadOfflineUser(): OfflineUserProfile | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(OFFLINE_USER_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<OfflineUserProfile>;
    if (!parsed || typeof parsed.uid !== 'string' || !parsed.uid) return null;
    return {
      uid: parsed.uid,
      displayName: typeof parsed.displayName === 'string' ? parsed.displayName : null,
      email: typeof parsed.email === 'string' ? parsed.email : null,
      photoURL: typeof parsed.photoURL === 'string' ? parsed.photoURL : null,
    };
  } catch {
    return null;
  }
}

export function saveOfflineUser(profile: OfflineUserProfile): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(OFFLINE_USER_KEY, JSON.stringify(profile));
  } catch {
    // Ignore storage quota / privacy errors
  }
}

export function clearOfflineCache(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(OFFLINE_USER_KEY);
    window.localStorage.removeItem(OFFLINE_SNAPSHOT_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function loadOfflineSnapshot(): OfflineWorkspaceSnapshot | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(OFFLINE_SNAPSHOT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<OfflineWorkspaceSnapshot>;
    if (!parsed || !parsed.studyState || !parsed.mealState) return null;
    return parsed as OfflineWorkspaceSnapshot;
  } catch {
    return null;
  }
}

export function saveOfflineSnapshot(snapshot: OfflineWorkspaceSnapshot): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(OFFLINE_SNAPSHOT_KEY, JSON.stringify(snapshot));
  } catch {
    // Ignore storage quota errors
  }
}
