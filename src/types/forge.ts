export type ToolId = 'home' | 'ai' | 'planner' | 'meals' | 'workout' | 'body' | 'habits';

export interface UserWorkspaceDoc {
  ownerId: string;
  displayName: string;
  preferredWeightUnit: 'kg' | 'lbs';
  bodyUnitSystem: 'metric' | 'imperial';
  activeDeloadWeek: boolean;
  deloadLabel?: string;
  bodyGoals?: BodyGoalSettings;
}

/* ==================== STUDY PLANNER ==================== */
export interface StudySubject {
  id: string;
  name: string;
  code: string;
  color: string;
  credits: number;
  targetHoursWeek: number;
}

export interface StudyTask {
  id: string;
  title: string;
  subjectId: string;
  dueDate: string;
  priority: 'high' | 'medium' | 'low';
  completed: boolean;
  estimatedMinutes: number;
}

export interface TimeBlock {
  id: string;
  date: string;
  startTime: string;
  endTime: string;
  title: string;
  subjectId: string;
  completed: boolean;
}

export interface StudySession {
  id: string;
  date: string;
  subjectId: string;
  minutes: number;
  mode: 'pomodoro' | 'deep_work';
  note: string;
}

export interface StudyAssignment {
  id: string;
  title: string;
  subjectId: string;
  dueDate: string;
  status: 'todo' | 'in_progress' | 'submitted';
  weightPct: number;
}

export interface StudyExam {
  id: string;
  title: string;
  subjectId: string;
  date: string;
  readinessPct: number;
  topics: string;
}

export interface StudyGrade {
  id: string;
  subjectId: string;
  label: string;
  score: number;
  maxScore: number;
  weightPct: number;
}

export interface StudyResource {
  id: string;
  subjectId: string;
  title: string;
  kind: 'Textbook' | 'Paper' | 'Video' | 'Notes';
  url?: string;
  done: boolean;
}

export interface DailyStudyEntry {
  top3: string[];
  energy: number;
  reflection: string;
}

export interface WeeklyStudyReview {
  wins: string;
  blockers: string;
  nextWeekFocus: string;
}

export interface StudyGoal {
  id: string;
  title: string;
  progressPct: number;
  targetDate: string;
}

export interface StudyWin {
  id: string;
  date: string;
  text: string;
}

export interface StudyPlannerState {
  subjects: StudySubject[];
  tasks: StudyTask[];
  timeBlocks: TimeBlock[];
  sessions: StudySession[];
  assignments: StudyAssignment[];
  exams: StudyExam[];
  grades: StudyGrade[];
  resources: StudyResource[];
  dailyEntries: Record<string, DailyStudyEntry>;
  weeklyReviews: Record<string, WeeklyStudyReview>;
  goals: StudyGoal[];
  wins: StudyWin[];
  dailyStudyGoalHours: number;
  pomodoroSettings: {
    focusMin: number;
    shortBreakMin: number;
    longBreakMin: number;
  };
}

/* ==================== MEAL PLANNER ==================== */
export type MealSlot = 'breakfast' | 'lunch' | 'dinner' | 'snack';

export interface RecipeIngredient {
  name: string;
  qty: number;
  unit: string;
  aisle: 'Produce' | 'Protein' | 'Pantry' | 'Dairy' | 'Bakery' | 'Spices';
  estimatedUsd: number;
}

export interface MealRecipe {
  id: string;
  title: string;
  category: 'Breakfast' | 'Lunch' | 'Dinner' | 'Snack';
  description: string;
  image: string;
  prepMinutes: number;
  cookMinutes: number;
  servings: number;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  batchFriendly?: boolean;
  difficulty?: 'Easy' | 'Moderate';
  equipment?: string[];
  prepNotes?: string;
  chefTips?: string[];
  storageNote?: string;
  ingredients: RecipeIngredient[];
  steps: string[];
}

export interface PlannedDayMeals {
  breakfast?: string | null;
  lunch?: string | null;
  dinner?: string | null;
  snack?: string | null;
  note?: string;
}

export interface ManualGroceryItem {
  id: string;
  name: string;
  qty: string;
  aisle: string;
  checked: boolean;
  estimatedUsd: number;
}

export interface MealPlannerState {
  planningHorizonWeeks: number;
  daysMap: Record<string, PlannedDayMeals>;
  customRecipes: MealRecipe[];
  favoriteIds: string[];
  targets: {
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
    weeklyBudget: number;
  };
  householdMultiplier: number;
  checkedKeys: string[];
  alreadyHaveKeys: string[];
  manualItems: ManualGroceryItem[];
  completedPrepTaskIds: string[];
  currencyCode: 'USD' | 'ZAR' | 'EUR' | 'GBP';
  regionalPriceFactor: number;
}

/* ==================== WORKOUT LOG ==================== */
export type MuscleGroup = 'Chest' | 'Back' | 'Legs' | 'Shoulders' | 'Arms' | 'Core' | 'Full Body';

export interface WorkoutSet {
  id: string;
  reps: number;
  weightKg: number;
  rpe: number;
  completed: boolean;
  isWarmup?: boolean;
}

export interface WorkoutExerciseEntry {
  id: string;
  name: string;
  muscleGroup: MuscleGroup;
  restSeconds: number;
  notes?: string;
  sets: WorkoutSet[];
}

export interface WorkoutLogItem {
  id: string;
  date: string;
  title: string;
  templateName?: string;
  isDeload: boolean;
  energyLevel: number;
  sleepHours: number;
  injuryNotes?: string;
  warmupItems: string[];
  exercises: WorkoutExerciseEntry[];
  totalVolumeKg: number;
  totalSets: number;
}

export interface WorkoutTemplateItem {
  id: string;
  name: string;
  splitType: 'Push' | 'Pull' | 'Legs' | 'Full Body' | 'Upper' | 'Lower' | 'Custom';
  description?: string;
  source: 'preset' | 'custom' | 'ai';
  exercises: {
    name: string;
    muscleGroup: MuscleGroup;
    targetSets: number;
    targetReps: string;
    restSeconds: number;
  }[];
}

export interface PersonalRecordItem {
  id: string;
  exerciseName: string;
  muscleGroup: MuscleGroup;
  bestWeightKg: number;
  bestWeightReps: number;
  bestEstimated1RMKg: number;
  bestSetVolumeKg: number;
  achievedAt: string;
  workoutId: string;
}

export interface TrainingGoalItem {
  id: string;
  title: string;
  exerciseName: string;
  metricType: 'weight' | 'e1rm' | 'volume' | 'bodyweight';
  targetValue: number;
  startValue: number;
  targetDate: string;
  status: 'active' | 'achieved';
}

export interface ExerciseLibraryItem {
  name: string;
  muscleGroup: MuscleGroup;
  equipment: string;
  cues: string;
}

/* ==================== BODY PROGRESS ==================== */
export interface MeasurementValues {
  chest?: number;
  waist?: number;
  hips?: number;
  arms?: number;
  thighs?: number;
  shoulders?: number;
  neck?: number;
  calves?: number;
}

export interface BodyGoalSettings {
  goalTitle: string;
  targetWeightKg?: number;
  targetBodyFatPct?: number;
  heightCm?: number;
  targetDate?: string;
  targetMeasurementsCm: MeasurementValues;
  showBmiCalculator: boolean;
}

export interface WeightLogItem {
  id: string;
  date: string;
  weightKg: number;
  bodyFatPct?: number;
  energy?: number;
  clothesFit?: string;
  notes?: string;
}

export interface MeasurementLogItem {
  id: string;
  date: string;
  valuesCm: MeasurementValues;
  notes?: string;
}

export interface ClothingSizeItem {
  id: string;
  date: string;
  category: 'tops' | 'bottoms' | 'outerwear' | 'activewear';
  sizeLabel: string;
  fit: 'tight' | 'snug' | 'just_right' | 'loose';
  notes?: string;
}

export interface BodyWinItem {
  id: string;
  date: string;
  category: 'win' | 'motivation' | 'milestone';
  title: string;
  content: string;
  pinned?: boolean;
}

export interface PhotoSetItem {
  id: string;
  date: string;
  label?: string;
  notes?: string;
  photos: {
    front?: string;
    side?: string;
    back?: string;
  };
}

/* ==================== HABIT TRACKER ==================== */
export type HabitCategory = 'Mindfulness' | 'Focus' | 'Fitness' | 'Reflection' | 'Other';

export interface HabitItem {
  id: string;
  name: string;
  category: HabitCategory;
  streak: number;
  streakFreeze: number;
  frozenToday: boolean;
  completedToday: boolean;
  history: boolean[];
  notes: string[];
  tags: string[];
  lastActiveDate: string;
  reminderTime: string;
  color: string;
}
