import {
  BUILT_IN_RECIPES,
  CURRENCY_CONFIG,
  EXERCISE_LIBRARY,
  formatShortDate,
  getMondayIso,
  getTodayIso,
} from '../data/seedData';
import type {
  BodyGoalSettings,
  BodyWinItem,
  ClothingSizeItem,
  HabitCategory,
  HabitItem,
  MealPlannerState,
  MealRecipe,
  MealSlot,
  MeasurementLogItem,
  MuscleGroup,
  PersonalRecordItem,
  StudyPlannerState,
  StudyTask,
  TimeBlock,
  TrainingGoalItem,
  WeightLogItem,
  WorkoutLogItem,
  WorkoutTemplateItem,
} from '../types/forge';

export type MaloxieScope = 'all' | 'planner' | 'meals' | 'workout' | 'body' | 'habits';

export interface MaloxieWorkspaceSnapshot {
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
  bodyGoals: BodyGoalSettings;
  habits: HabitItem[];
  preferredWeightUnit: 'kg' | 'lbs';
  bodyUnitSystem: 'metric' | 'imperial';
  activeDeloadWeek: boolean;
}

export interface MaloxieMetric {
  label: string;
  value: string;
  detail: string;
}

export interface MaloxieRecommendation {
  title: string;
  detail: string;
  tag: string;
}

export type MaloxieAction =
  | {
      kind: 'study_sprint';
      label: string;
      subjectId: string;
      tasks: StudyTask[];
      timeBlock: TimeBlock;
    }
  | {
      kind: 'meal_recipe';
      label: string;
      recipe: MealRecipe;
      slot: MealSlot;
      assignDate: string;
    }
  | {
      kind: 'workout_template';
      label: string;
      template: WorkoutTemplateItem;
    }
  | {
      kind: 'create_habit';
      label: string;
      habit: HabitItem;
    }
  | {
      kind: 'toggle_deload';
      label: string;
      nextDeload: boolean;
    };

export interface MaloxieResponse {
  id: string;
  scope: MaloxieScope;
  query: string;
  headline: string;
  summary: string;
  metrics: MaloxieMetric[];
  recommendations: MaloxieRecommendation[];
  action?: MaloxieAction;
}

export interface WorkspaceDiagnostics {
  today: string;
  study: {
    todayMinutes: number;
    goalMinutes: number;
    openTasks: StudyTask[];
    highPriorityTasks: StudyTask[];
    weightedAvgPct: number | null;
    lowestReadinessExam: StudyPlannerState['exams'][number] | null;
    weakestSubject: StudyPlannerState['subjects'][number] | null;
    weakestSubjectHours: number;
  };
  meals: {
    todayMacros: { calories: number; protein: number; carbs: number; fat: number };
    remaining: { calories: number; protein: number; carbs: number; fat: number };
    openSlotsToday: MealSlot[];
    estimatedWeeklySpend: number;
    weeklyBudgetFormatted: string;
    overBudget: boolean;
    bestMatchRecipe: MealRecipe | null;
  };
  workout: {
    daysSinceLast: number | null;
    latestWorkout: WorkoutLogItem | null;
    avgSleepHours: number | null;
    avgEnergy: number | null;
    undertrainedGroup: MuscleGroup;
    recommendedSplit: WorkoutTemplateItem['splitType'];
    topPr: PersonalRecordItem | null;
    activeGoal: TrainingGoalItem | null;
  };
  body: {
    latestWeight: WeightLogItem | null;
    firstWeight: WeightLogItem | null;
    totalDeltaKg: number;
    weeklyRateKg: number;
    remainingToGoalKg: number | null;
    estimatedWeeksToGoal: number | null;
    bmi: number | null;
    waistDeltaCm: number | null;
    chestDeltaCm: number | null;
  };
  habits: {
    doneToday: number;
    total: number;
    consistency7DayPct: number;
    topHabit: HabitItem | null;
    atRiskHabits: HabitItem[];
    totalFreezes: number;
    missingCategories: HabitCategory[];
  };
}

function daysBetweenIso(a: string, b: string): number {
  const da = new Date(`${a}T12:00:00`).getTime();
  const db = new Date(`${b}T12:00:00`).getTime();
  if (!Number.isFinite(da) || !Number.isFinite(db)) return 0;
  return Math.round((db - da) / 86400000);
}

function formatWeight(kg: number, unit: 'kg' | 'lbs'): string {
  if (unit === 'lbs') return `${(kg * 2.20462).toFixed(1)} lbs`;
  return `${kg.toFixed(1)} kg`;
}

export function computeWorkspaceDiagnostics(data: MaloxieWorkspaceSnapshot): WorkspaceDiagnostics {
  const today = getTodayIso();
  const monday = getMondayIso(today);

  // 1. Study Diagnostics
  const todayMinutes = data.studyState.sessions
    .filter((s) => s.date === today)
    .reduce((sum, s) => sum + s.minutes, 0);
  const goalMinutes = Math.max(30, data.studyState.dailyStudyGoalHours * 60);
  const openTasks = data.studyState.tasks.filter((t) => !t.completed);
  const highPriorityTasks = openTasks.filter((t) => t.priority === 'high');

  const totalGradeWeight = data.studyState.grades.reduce((s, g) => s + g.weightPct, 0);
  const weightedAvgPct =
    totalGradeWeight > 0
      ? Number(
          (
            data.studyState.grades.reduce((s, g) => s + (g.score / Math.max(1, g.maxScore)) * 100 * g.weightPct, 0) /
            totalGradeWeight
          ).toFixed(1),
        )
      : null;

  const upcomingExams = [...data.studyState.exams]
    .filter((e) => e.date >= today)
    .sort((a, b) => a.readinessPct - b.readinessPct || a.date.localeCompare(b.date));
  const lowestReadinessExam = upcomingExams[0] ?? data.studyState.exams[0] ?? null;

  const subjectHoursMap = new Map<string, number>();
  for (const s of data.studyState.sessions) {
    if (s.date >= monday) {
      subjectHoursMap.set(s.subjectId, (subjectHoursMap.get(s.subjectId) || 0) + s.minutes / 60);
    }
  }
  let weakestSubject = data.studyState.subjects[0] ?? null;
  let maxGap = -Infinity;
  let weakestSubjectHours = 0;
  for (const sub of data.studyState.subjects) {
    const logged = subjectHoursMap.get(sub.id) || 0;
    const gap = sub.targetHoursWeek - logged;
    if (gap > maxGap) {
      maxGap = gap;
      weakestSubject = sub;
      weakestSubjectHours = Number(logged.toFixed(1));
    }
  }

  // 2. Meal Diagnostics
  const allRecipes = [...BUILT_IN_RECIPES, ...data.mealState.customRecipes];
  const recipeMap = new Map(allRecipes.map((r) => [r.id, r]));
  const todayPlan = data.mealState.daysMap[today] || {};
  const slotsOrder: MealSlot[] = ['breakfast', 'lunch', 'dinner', 'snack'];
  const openSlotsToday = slotsOrder.filter((slot) => !todayPlan[slot]);

  const todayMacros = slotsOrder.reduce(
    (acc, slot) => {
      const id = todayPlan[slot];
      const rec = id ? recipeMap.get(id) : undefined;
      if (!rec) return acc;
      return {
        calories: acc.calories + rec.calories,
        protein: acc.protein + rec.protein,
        carbs: acc.carbs + rec.carbs,
        fat: acc.fat + rec.fat,
      };
    },
    { calories: 0, protein: 0, carbs: 0, fat: 0 },
  );

  const remaining = {
    calories: data.mealState.targets.calories - todayMacros.calories,
    protein: data.mealState.targets.protein - todayMacros.protein,
    carbs: data.mealState.targets.carbs - todayMacros.carbs,
    fat: data.mealState.targets.fat - todayMacros.fat,
  };

  const currency = CURRENCY_CONFIG[data.mealState.currencyCode] || CURRENCY_CONFIG.USD;
  let weeklyUsd = data.mealState.manualItems.reduce((s, m) => s + m.estimatedUsd, 0);
  const weekDays = Object.entries(data.mealState.daysMap).filter(([dt]) => dt >= monday);
  for (const [, day] of weekDays.slice(0, 7)) {
    for (const slot of slotsOrder) {
      const id = day[slot];
      const rec = id ? recipeMap.get(id) : undefined;
      if (!rec) continue;
      const scale = data.mealState.householdMultiplier / Math.max(1, rec.servings);
      weeklyUsd += rec.ingredients.reduce((s, ing) => s + ing.estimatedUsd * scale, 0);
    }
  }
  const estimatedWeeklySpend = Number((weeklyUsd * currency.rate * data.mealState.regionalPriceFactor).toFixed(0));
  const weeklyBudgetScaled = Math.round(data.mealState.targets.weeklyBudget * currency.rate * data.mealState.regionalPriceFactor);
  const weeklyBudgetFormatted = `${currency.symbol}${weeklyBudgetScaled}`;

  const targetSlot = openSlotsToday[0] ?? 'dinner';
  const slotCategoryMap: Record<MealSlot, MealRecipe['category']> = {
    breakfast: 'Breakfast',
    lunch: 'Lunch',
    dinner: 'Dinner',
    snack: 'Snack',
  };
  const candidateRecipes = allRecipes.filter((r) => r.category === slotCategoryMap[targetSlot]);
  const pool = candidateRecipes.length > 0 ? candidateRecipes : allRecipes;
  const bestMatchRecipe =
    [...pool].sort((a, b) => {
      const aScore =
        Math.abs(a.calories - Math.max(250, remaining.calories)) +
        Math.abs(a.protein - Math.max(20, remaining.protein)) * 6;
      const bScore =
        Math.abs(b.calories - Math.max(250, remaining.calories)) +
        Math.abs(b.protein - Math.max(20, remaining.protein)) * 6;
      return aScore - bScore;
    })[0] ?? null;

  // 3. Workout Diagnostics
  const sortedWorkouts = [...data.workouts].sort((a, b) => b.date.localeCompare(a.date));
  const latestWorkout = sortedWorkouts[0] ?? null;
  const daysSinceLast = latestWorkout ? Math.max(0, daysBetweenIso(latestWorkout.date, today)) : null;

  const recentWorkouts = sortedWorkouts.slice(0, 5);
  const avgSleepHours =
    recentWorkouts.length > 0
      ? Number((recentWorkouts.reduce((s, w) => s + w.sleepHours, 0) / recentWorkouts.length).toFixed(1))
      : null;
  const avgEnergy =
    recentWorkouts.length > 0
      ? Number((recentWorkouts.reduce((s, w) => s + w.energyLevel, 0) / recentWorkouts.length).toFixed(1))
      : null;

  const groupSets = new Map<MuscleGroup, number>([
    ['Chest', 0],
    ['Back', 0],
    ['Legs', 0],
    ['Shoulders', 0],
    ['Arms', 0],
  ]);
  for (const w of sortedWorkouts.slice(0, 6)) {
    for (const ex of w.exercises) {
      if (groupSets.has(ex.muscleGroup)) {
        groupSets.set(ex.muscleGroup, (groupSets.get(ex.muscleGroup) || 0) + ex.sets.filter((s) => !s.isWarmup).length);
      }
    }
  }
  const undertrainedGroup =
    Array.from(groupSets.entries()).sort((a, b) => a[1] - b[1])[0]?.[0] ?? 'Back';
  const recommendedSplit: WorkoutTemplateItem['splitType'] =
    undertrainedGroup === 'Back' || undertrainedGroup === 'Arms'
      ? 'Pull'
      : undertrainedGroup === 'Legs'
      ? 'Legs'
      : 'Push';

  const topPr =
    [...data.personalRecords].sort((a, b) => b.bestEstimated1RMKg - a.bestEstimated1RMKg)[0] ?? null;
  const activeGoal = data.trainingGoals.find((g) => g.status === 'active') ?? null;

  // 4. Body Progress Diagnostics
  const sortedWeights = [...data.weightLogs].sort((a, b) => a.date.localeCompare(b.date));
  const firstWeight = sortedWeights[0] ?? null;
  const latestWeight = sortedWeights[sortedWeights.length - 1] ?? null;
  const totalDeltaKg =
    firstWeight && latestWeight ? Number((latestWeight.weightKg - firstWeight.weightKg).toFixed(1)) : 0;
  const spanDays =
    firstWeight && latestWeight ? Math.max(7, daysBetweenIso(firstWeight.date, latestWeight.date)) : 7;
  const weeklyRateKg = Number(((totalDeltaKg / spanDays) * 7).toFixed(2));

  const targetWeightKg = data.bodyGoals.targetWeightKg;
  const remainingToGoalKg =
    latestWeight && typeof targetWeightKg === 'number'
      ? Number((latestWeight.weightKg - targetWeightKg).toFixed(1))
      : null;
  const estimatedWeeksToGoal =
    remainingToGoalKg !== null &&
    Math.abs(weeklyRateKg) >= 0.05 &&
    Math.sign(remainingToGoalKg) !== Math.sign(weeklyRateKg)
      ? Math.max(1, Math.round(Math.abs(remainingToGoalKg / weeklyRateKg)))
      : null;

  const heightM = data.bodyGoals.heightCm ? data.bodyGoals.heightCm / 100 : null;
  const bmi =
    latestWeight && heightM && heightM > 0
      ? Number((latestWeight.weightKg / (heightM * heightM)).toFixed(1))
      : null;

  const sortedMeasurements = [...data.measurementLogs].sort((a, b) => a.date.localeCompare(b.date));
  const firstMeas = sortedMeasurements[0]?.valuesCm;
  const lastMeas = sortedMeasurements[sortedMeasurements.length - 1]?.valuesCm;
  const waistDeltaCm =
    firstMeas?.waist !== undefined && lastMeas?.waist !== undefined
      ? Number((lastMeas.waist - firstMeas.waist).toFixed(1))
      : null;
  const chestDeltaCm =
    firstMeas?.chest !== undefined && lastMeas?.chest !== undefined
      ? Number((lastMeas.chest - firstMeas.chest).toFixed(1))
      : null;

  // 5. Habit Diagnostics
  const doneToday = data.habits.filter((h) => h.completedToday).length;
  const total = data.habits.length;
  const totalChecks = data.habits.reduce((sum, h) => sum + h.history.filter(Boolean).length, 0);
  const possibleChecks = data.habits.reduce((sum, h) => sum + Math.max(1, h.history.length), 0);
  const consistency7DayPct = total > 0 ? Math.round((totalChecks / possibleChecks) * 100) : 0;
  const topHabit = [...data.habits].sort((a, b) => b.streak - a.streak)[0] ?? null;
  const atRiskHabits = data.habits.filter((h) => !h.completedToday && !h.frozenToday);
  const totalFreezes = data.habits.reduce((s, h) => s + h.streakFreeze, 0);
  const presentCats = new Set(data.habits.map((h) => h.category));
  const allCats: HabitCategory[] = ['Mindfulness', 'Focus', 'Fitness', 'Reflection'];
  const missingCategories = allCats.filter((c) => !presentCats.has(c));

  return {
    today,
    study: {
      todayMinutes,
      goalMinutes,
      openTasks,
      highPriorityTasks,
      weightedAvgPct,
      lowestReadinessExam,
      weakestSubject,
      weakestSubjectHours,
    },
    meals: {
      todayMacros,
      remaining,
      openSlotsToday,
      estimatedWeeklySpend,
      weeklyBudgetFormatted,
      overBudget: estimatedWeeklySpend > weeklyBudgetScaled,
      bestMatchRecipe,
    },
    workout: {
      daysSinceLast,
      latestWorkout,
      avgSleepHours,
      avgEnergy,
      undertrainedGroup,
      recommendedSplit,
      topPr,
      activeGoal,
    },
    body: {
      latestWeight,
      firstWeight,
      totalDeltaKg,
      weeklyRateKg,
      remainingToGoalKg,
      estimatedWeeksToGoal,
      bmi,
      waistDeltaCm,
      chestDeltaCm,
    },
    habits: {
      doneToday,
      total,
      consistency7DayPct,
      topHabit,
      atRiskHabits,
      totalFreezes,
      missingCategories,
    },
  };
}

function buildStudySprintAction(
  query: string,
  diag: WorkspaceDiagnostics,
  data: MaloxieWorkspaceSnapshot,
): { action: MaloxieAction; subjectCode: string; minutes: number; topic: string } {
  const lower = query.toLowerCase();
  const matchedSubject =
    data.studyState.subjects.find(
      (s) => lower.includes(s.code.toLowerCase()) || lower.includes(s.name.toLowerCase()),
    ) ||
    data.studyState.subjects.find((s) => s.id === diag.study.lowestReadinessExam?.subjectId) ||
    diag.study.weakestSubject ||
    data.studyState.subjects[0];

  const minMatch = lower.match(/(\d{2,3})\s*(min|minute|minutes|m)\b/);
  const minutes = minMatch ? Math.min(180, Math.max(30, Number(minMatch[1]))) : 90;

  const exam = data.studyState.exams.find((e) => e.subjectId === matchedSubject?.id);
  const topic = exam?.topics
    ? exam.topics.split(',')[0].trim()
    : diag.study.openTasks.find((t) => t.subjectId === matchedSubject?.id)?.title ||
      'Core concepts & timed practice';

  const subjectId = matchedSubject?.id || 'sub-1';
  const subjectCode = matchedSubject?.code || 'STUDY';
  const nowTs = Date.now();
  const p1 = Math.max(15, Math.round(minutes * 0.35));
  const p2 = Math.max(15, Math.round(minutes * 0.45));
  const p3 = Math.max(10, minutes - p1 - p2);

  const tasks: StudyTask[] = [
    {
      id: `st-ai-${nowTs}-1`,
      title: `${subjectCode}: Blank-sheet recall on ${topic}`,
      subjectId,
      dueDate: diag.today,
      priority: 'high',
      completed: false,
      estimatedMinutes: p1,
    },
    {
      id: `st-ai-${nowTs}-2`,
      title: `${subjectCode}: Timed problem set without notes`,
      subjectId,
      dueDate: diag.today,
      priority: 'high',
      completed: false,
      estimatedMinutes: p2,
    },
    {
      id: `st-ai-${nowTs}-3`,
      title: `${subjectCode}: Error log & spaced-repetition card audit`,
      subjectId,
      dueDate: diag.today,
      priority: 'medium',
      completed: false,
      estimatedMinutes: p3,
    },
  ];

  // Pick next clean afternoon/evening slot not overlapping existing blocks
  const todayBlocks = data.studyState.timeBlocks.filter((b) => b.date === diag.today);
  const latestEnd = todayBlocks.reduce((max, b) => (b.endTime > max ? b.endTime : max), '16:30');
  const [hh, mm] = latestEnd.split(':').map(Number);
  const startTotal = Math.min(20 * 60, Math.max(8 * 60, (hh || 16) * 60 + (mm || 30) + 15));
  const endTotal = Math.min(22 * 60 + 30, startTotal + minutes);
  const fmt = (mins: number) =>
    `${String(Math.floor(mins / 60)).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}`;

  const timeBlock: TimeBlock = {
    id: `tb-ai-${nowTs}`,
    date: diag.today,
    startTime: fmt(startTotal),
    endTime: fmt(endTotal),
    title: `Maloxie AI Sprint: ${subjectCode} (${topic})`,
    subjectId,
    completed: false,
  };

  return {
    subjectCode,
    minutes,
    topic,
    action: {
      kind: 'study_sprint',
      label: `Queue 3 Sprint Tasks & Schedule ${timeBlock.startTime}–${timeBlock.endTime}`,
      subjectId,
      tasks,
      timeBlock,
    },
  };
}

function buildMacroMealAction(
  query: string,
  diag: WorkspaceDiagnostics,
): { action: MaloxieAction; recipe: MealRecipe; slot: MealSlot } {
  const lower = query.toLowerCase();
  const slot: MealSlot = lower.includes('breakfast')
    ? 'breakfast'
    : lower.includes('lunch')
    ? 'lunch'
    : lower.includes('snack')
    ? 'snack'
    : lower.includes('dinner')
    ? 'dinner'
    : diag.meals.openSlotsToday[0] ?? 'dinner';

  const categoryMap: Record<MealSlot, MealRecipe['category']> = {
    breakfast: 'Breakfast',
    lunch: 'Lunch',
    dinner: 'Dinner',
    snack: 'Snack',
  };

  const targetCal = Math.min(780, Math.max(260, diag.meals.remaining.calories || 520));
  const targetProtein = Math.min(62, Math.max(22, diag.meals.remaining.protein || 40));
  const targetCarbs = Math.min(75, Math.max(20, diag.meals.remaining.carbs || 45));
  const targetFat = Math.min(28, Math.max(10, Math.round((targetCal - targetProtein * 4 - targetCarbs * 4) / 9)));

  const isPlant = lower.includes('vegan') || lower.includes('vegetarian') || lower.includes('plant');
  const nowTs = Date.now();

  let recipe: MealRecipe;
  if (slot === 'breakfast') {
    recipe = {
      id: `rec-maloxie-${nowTs}`,
      title: isPlant ? 'Whipped Soy-Yogurt Chia & Berry Crunch' : 'Protein Skyr Bowl with Warm Berries & Oats',
      category: 'Breakfast',
      description: `Engineered from your remaining daily deficit (${targetCal} kcal, ${targetProtein}g protein).`,
      image: '/assets/aistudio/recipe_berry_oats_1795692438626_ccf19b36.jpg',
      prepMinutes: 6,
      cookMinutes: 4,
      servings: 1,
      calories: targetCal,
      protein: targetProtein,
      carbs: targetCarbs,
      fat: targetFat,
      batchFriendly: true,
      ingredients: [
        { name: isPlant ? 'High-protein soy yogurt' : '0% Icelandic skyr', qty: 240, unit: 'g', aisle: 'Dairy', estimatedUsd: 2.1 },
        { name: 'Rolled oats', qty: 60, unit: 'g', aisle: 'Pantry', estimatedUsd: 0.45 },
        { name: 'Mixed berries', qty: 120, unit: 'g', aisle: 'Produce', estimatedUsd: 1.9 },
        { name: 'Plant or whey protein isolate', qty: 25, unit: 'g', aisle: 'Pantry', estimatedUsd: 1.2 },
      ],
      steps: [
        'Whisk protein isolate into cold skyr until silky.',
        'Fold in soaked or toasted rolled oats and warm berries.',
        'Finish with cinnamon and crushed nuts to hit target fats.',
      ],
    };
  } else if (slot === 'snack') {
    recipe = {
      id: `rec-maloxie-${nowTs}`,
      title: 'Roasted Edamame & Citrus Herb Cottage Bowl',
      category: 'Snack',
      description: `Targeted high-protein bridge calibrated to your ${targetProtein}g remaining protein gap.`,
      image: '/assets/aistudio/IMG_4305_74cf7aee_74cf7aee.jpeg',
      prepMinutes: 5,
      cookMinutes: 5,
      servings: 1,
      calories: targetCal,
      protein: targetProtein,
      carbs: targetCarbs,
      fat: targetFat,
      batchFriendly: true,
      ingredients: [
        { name: isPlant ? 'Shelled edamame' : 'Low-fat cottage cheese', qty: 200, unit: 'g', aisle: 'Dairy', estimatedUsd: 1.8 },
        { name: 'Cucumber & cherry tomatoes', qty: 140, unit: 'g', aisle: 'Produce', estimatedUsd: 1.4 },
        { name: 'Toasted pumpkin seeds', qty: 20, unit: 'g', aisle: 'Pantry', estimatedUsd: 0.7 },
      ],
      steps: [
        'Season base with lemon zest, cracked pepper, and flaky sea salt.',
        'Top with diced vegetables and toasted seeds for crunch.',
      ],
    };
  } else {
    recipe = {
      id: `rec-maloxie-${nowTs}`,
      title: isPlant
        ? 'Seared Tempeh, Quinoa & Charred Broccolini Bowl'
        : 'Herb-Crusted Chicken & Lemon Quinoa Recovery Bowl',
      category: categoryMap[slot],
      description: `Balanced ${slot} built to close your ${Math.max(0, diag.meals.remaining.protein)}g protein and ${Math.max(0, diag.meals.remaining.calories)} kcal target today.`,
      image: isPlant
        ? '/assets/aistudio/recipe_lentil_curry_1795692437482_d7ed16b5.jpg'
        : '/assets/aistudio/recipe_chicken_skillet_1795692436877_79e27fc0.jpg',
      prepMinutes: 10,
      cookMinutes: 15,
      servings: 2,
      calories: targetCal,
      protein: targetProtein,
      carbs: targetCarbs,
      fat: targetFat,
      batchFriendly: true,
      ingredients: [
        {
          name: isPlant ? 'Organic tempeh strips' : 'Lean chicken breast fillets',
          qty: 340,
          unit: 'g',
          aisle: 'Protein',
          estimatedUsd: isPlant ? 3.6 : 4.4,
        },
        { name: 'Cooked quinoa', qty: 180, unit: 'g', aisle: 'Pantry', estimatedUsd: 1.2 },
        { name: 'Broccolini & bell peppers', qty: 220, unit: 'g', aisle: 'Produce', estimatedUsd: 2.3 },
        { name: 'Extra-virgin olive oil & lemon', qty: 15, unit: 'ml', aisle: 'Pantry', estimatedUsd: 0.6 },
      ],
      steps: [
        'Sear seasoned protein in a hot cast-iron skillet for 4–5 minutes per side.',
        'Char broccolini and peppers alongside with garlic and lemon juice.',
        'Plate over warm quinoa and drizzle pan juices on top.',
      ],
    };
  }

  return {
    recipe,
    slot,
    action: {
      kind: 'meal_recipe',
      label: `Save & Schedule for Today's ${slot[0].toUpperCase() + slot.slice(1)}`,
      recipe,
      slot,
      assignDate: diag.today,
    },
  };
}

function buildWorkoutAction(
  query: string,
  diag: WorkspaceDiagnostics,
  data: MaloxieWorkspaceSnapshot,
): { action: MaloxieAction; template: WorkoutTemplateItem } {
  const lower = query.toLowerCase();
  let split: WorkoutTemplateItem['splitType'] = diag.workout.recommendedSplit;
  if (lower.includes('push') || lower.includes('chest') || lower.includes('shoulder')) split = 'Push';
  else if (lower.includes('pull') || lower.includes('back') || lower.includes('bicep')) split = 'Pull';
  else if (lower.includes('leg') || lower.includes('squat') || lower.includes('lower')) split = 'Legs';
  else if (lower.includes('upper')) split = 'Upper';
  else if (lower.includes('full')) split = 'Full Body';

  const isDeload = data.activeDeloadWeek || (diag.workout.avgSleepHours !== null && diag.workout.avgSleepHours < 6.2);
  const setMult = isDeload ? 2 : 3;

  const bySplit: Record<WorkoutTemplateItem['splitType'], { name: string; mg: MuscleGroup; reps: string; rest: number }[]> = {
    Push: [
      { name: 'Barbell Bench Press', mg: 'Chest', reps: isDeload ? '6' : '6-8', rest: 150 },
      { name: 'Overhead Barbell Press', mg: 'Shoulders', reps: isDeload ? '8' : '8-10', rest: 120 },
      { name: 'Incline Dumbbell Press', mg: 'Chest', reps: '8-12', rest: 105 },
      { name: 'Cable Lateral Raise', mg: 'Shoulders', reps: '12-15', rest: 60 },
      { name: 'Overhead Rope Tricep Extension', mg: 'Arms', reps: '10-12', rest: 75 },
    ],
    Pull: [
      { name: 'Weighted Pull-Ups', mg: 'Back', reps: isDeload ? '6' : '6-8', rest: 150 },
      { name: 'Chest-Supported Row', mg: 'Back', reps: '8-12', rest: 120 },
      { name: 'EZ-Bar Preacher Curl', mg: 'Arms', reps: '10-12', rest: 75 },
      { name: 'Hanging Leg Raise', mg: 'Core', reps: '12-15', rest: 60 },
    ],
    Legs: [
      { name: 'Barbell Back Squat', mg: 'Legs', reps: isDeload ? '5' : '5-8', rest: 180 },
      { name: 'Romanian Deadlift', mg: 'Legs', reps: '8-10', rest: 150 },
      { name: 'Bulgarian Split Squat', mg: 'Legs', reps: '10/leg', rest: 90 },
      { name: 'Hanging Leg Raise', mg: 'Core', reps: '12-15', rest: 60 },
    ],
    Upper: [
      { name: 'Barbell Bench Press', mg: 'Chest', reps: '6-8', rest: 150 },
      { name: 'Chest-Supported Row', mg: 'Back', reps: '8-12', rest: 120 },
      { name: 'Overhead Barbell Press', mg: 'Shoulders', reps: '8-10', rest: 120 },
      { name: 'Weighted Pull-Ups', mg: 'Back', reps: '6-8', rest: 120 },
    ],
    Lower: [
      { name: 'Barbell Back Squat', mg: 'Legs', reps: '5-8', rest: 180 },
      { name: 'Romanian Deadlift', mg: 'Legs', reps: '8-10', rest: 150 },
      { name: 'Bulgarian Split Squat', mg: 'Legs', reps: '10/leg', rest: 90 },
    ],
    'Full Body': [
      { name: 'Barbell Back Squat', mg: 'Legs', reps: '5-8', rest: 180 },
      { name: 'Barbell Bench Press', mg: 'Chest', reps: '6-8', rest: 150 },
      { name: 'Chest-Supported Row', mg: 'Back', reps: '8-12', rest: 120 },
      { name: 'Cable Lateral Raise', mg: 'Shoulders', reps: '12-15', rest: 60 },
    ],
    Custom: EXERCISE_LIBRARY.slice(0, 4).map((e) => ({
      name: e.name,
      mg: e.muscleGroup,
      reps: '8-10',
      rest: 120,
    })),
  };

  const exercises = bySplit[split].map((ex) => ({
    name: ex.name,
    muscleGroup: ex.mg,
    targetSets: setMult,
    targetReps: ex.reps,
    restSeconds: ex.rest,
  }));

  const prNote = diag.workout.topPr
    ? `Anchored around your ${diag.workout.topPr.exerciseName} PR (${formatWeight(diag.workout.topPr.bestWeightKg, data.preferredWeightUnit)}).`
    : 'Progressive overload calibrated to recent session logs.';

  const template: WorkoutTemplateItem = {
    id: `tpl-maloxie-${Date.now()}`,
    name: `Maloxie ${split} ${isDeload ? 'Recovery Deload' : 'Overload'}`,
    splitType: split,
    description: `${isDeload ? 'Reduced-volume recovery session (RPE 6–7).' : `Targets under-trained ${diag.workout.undertrainedGroup} volume.`} ${prNote}`,
    source: 'ai',
    exercises,
  };

  return {
    template,
    action: {
      kind: 'workout_template',
      label: `Save "${template.name}" & Open Workout Log`,
      template,
    },
  };
}

function buildHabitAction(diag: WorkspaceDiagnostics): { action: MaloxieAction; habit: HabitItem } {
  const missingCat = diag.habits.missingCategories[0] ?? 'Reflection';
  const presetByCat: Record<HabitCategory, { name: string; reminder: string; note: string; color: string }> = {
    Mindfulness: {
      name: '5-minute morning nasal breath reset',
      reminder: '07:45',
      note: 'Stack immediately after pouring morning water.',
      color: '#7c3aed',
    },
    Focus: {
      name: 'Phone-free first 45 minutes of study',
      reminder: '08:30',
      note: 'Leave phone charging outside desk area before opening Study Planner.',
      color: '#2563eb',
    },
    Fitness: {
      name: '8,500+ daily steps & mobility check',
      reminder: '17:30',
      note: 'Pair a 15-minute post-dinner walk to support recomposition.',
      color: '#059669',
    },
    Reflection: {
      name: '3-line evening win & priority lock',
      reminder: '21:15',
      note: 'Write tomorrow’s #1 task right after brushing teeth.',
      color: '#d97706',
    },
    Other: {
      name: 'Prep next-day workspace & bottle',
      reminder: '21:30',
      note: 'Clear desk and fill 750ml bottle before sleep.',
      color: '#71717a',
    },
  };

  const picked = presetByCat[missingCat];
  const habit: HabitItem = {
    id: `hab-maloxie-${Date.now()}`,
    name: picked.name,
    category: missingCat,
    streak: 0,
    streakFreeze: 2,
    frozenToday: false,
    completedToday: false,
    history: [false, false, false, false, false, false, false],
    notes: [picked.note],
    tags: ['maloxie-ai', missingCat.toLowerCase()],
    lastActiveDate: diag.today,
    reminderTime: picked.reminder,
    color: picked.color,
  };

  return {
    habit,
    action: {
      kind: 'create_habit',
      label: `Add "${habit.name}" to Habit Tracker`,
      habit,
    },
  };
}

function detectScopeFromQuery(query: string, currentScope: MaloxieScope): MaloxieScope {
  if (currentScope !== 'all') return currentScope;
  const q = query.toLowerCase();
  if (/\b(study|exam|grade|task|pomodoro|sprint|course|assignment|readiness|gpa)\b/.test(q)) return 'planner';
  if (/\b(meal|recipe|macro|protein|calorie|kcal|carb|fat|breakfast|lunch|dinner|snack|grocery|budget|cook)\b/.test(q))
    return 'meals';
  if (/\b(workout|lift|squat|bench|deadlift|pull|push|leg|pr|1rm|deload|set|rep|rpe|sleep|gym)\b/.test(q))
    return 'workout';
  if (/\b(weight|body|waist|chest|bmi|fat|measurement|tape|recomp|clothing|size)\b/.test(q)) return 'body';
  if (/\b(habit|streak|freeze|ritual|consistency|cue|reminder|routine)\b/.test(q)) return 'habits';
  return 'all';
}

export function askMaloxieAi(
  query: string,
  requestedScope: MaloxieScope,
  data: MaloxieWorkspaceSnapshot,
): MaloxieResponse {
  const diag = computeWorkspaceDiagnostics(data);
  const effectiveScope = detectScopeFromQuery(query, requestedScope);
  const id = `maloxie-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

  if (effectiveScope === 'planner') {
    const sprint = buildStudySprintAction(query, diag, data);
    const focusHours = (diag.study.todayMinutes / 60).toFixed(1);
    const exam = diag.study.lowestReadinessExam;
    const avgLabel = diag.study.weightedAvgPct !== null ? `${diag.study.weightedAvgPct}%` : 'No grades';

    return {
      id,
      scope: 'planner',
      query,
      headline: exam
        ? `${exam.title} sits at ${exam.readinessPct}% readiness (${formatShortDate(exam.date)})`
        : `${diag.study.openTasks.length} open study tasks queued today`,
      summary: `You have logged ${focusHours}h of your ${data.studyState.dailyStudyGoalHours}h daily focus goal today with a ${avgLabel} weighted grade average across ${data.studyState.subjects.length} courses. ${
        diag.study.weakestSubject
          ? `${diag.study.weakestSubject.code} has the largest weekly pacing gap (${diag.study.weakestSubjectHours}h logged vs ${diag.study.weakestSubject.targetHoursWeek}h target), so Maloxie AI built a ${sprint.minutes}-minute ${sprint.subjectCode} active-recall sprint.`
          : ''
      }`,
      metrics: [
        {
          label: 'Today Focus',
          value: `${focusHours}h / ${data.studyState.dailyStudyGoalHours}h`,
          detail: `${Math.round((diag.study.todayMinutes / diag.study.goalMinutes) * 100)}% of daily target`,
        },
        {
          label: 'Open Tasks',
          value: `${diag.study.openTasks.length} total`,
          detail: `${diag.study.highPriorityTasks.length} high priority`,
        },
        {
          label: 'Weighted Avg',
          value: avgLabel,
          detail: `${data.studyState.grades.length} graded entries`,
        },
        {
          label: 'Priority Course',
          value: sprint.subjectCode,
          detail: exam ? `${exam.readinessPct}% readiness` : 'Weekly pacing gap',
        },
      ],
      recommendations: [
        {
          title: `Run a ${sprint.minutes}m ${sprint.subjectCode} Active Recall Sprint`,
          detail: `Focus strictly on "${sprint.topic}" using blank-sheet recall followed by timed problems without solutions.`,
          tag: 'Sprint Plan',
        },
        {
          title: 'Protect your highest-weight assignment window',
          detail:
            data.studyState.assignments.find((a) => a.status !== 'submitted')
              ? `Next unsubmitted deliverable: "${data.studyState.assignments.find((a) => a.status !== 'submitted')!.title}" (${data.studyState.assignments.find((a) => a.status !== 'submitted')!.weightPct}% course weight).`
              : 'All tracked assignments are currently submitted — shift surplus blocks to exam review.',
          tag: 'Deadlines',
        },
        {
          title: 'Close the remaining daily focus delta',
          detail:
            diag.study.todayMinutes < diag.study.goalMinutes
              ? `${Math.ceil((diag.study.goalMinutes - diag.study.todayMinutes) / Math.max(15, data.studyState.pomodoroSettings.focusMin))} more ${data.studyState.pomodoroSettings.focusMin}-minute Pomodoro cycles will hit your ${data.studyState.dailyStudyGoalHours}h target.`
              : `Daily study goal met! Lock in 10 minutes of spaced-repetition error review before stopping.`,
          tag: 'Pacing',
        },
      ],
      action: sprint.action,
    };
  }

  if (effectiveScope === 'meals') {
    const built = buildMacroMealAction(query, diag);
    const { targets } = data.mealState;
    const remP = diag.meals.remaining.protein;
    const remK = diag.meals.remaining.calories;

    return {
      id,
      scope: 'meals',
      query,
      headline:
        remP > 15
          ? `${remP}g protein & ${Math.max(0, remK)} kcal remaining in today's nutrition budget`
          : `Today's macros are closely aligned (${diag.meals.todayMacros.calories} / ${targets.calories} kcal)`,
      summary: `Today's planned slots total ${diag.meals.todayMacros.calories} kcal (${diag.meals.todayMacros.protein}g protein · ${diag.meals.todayMacros.carbs}g carbs · ${diag.meals.todayMacros.fat}g fat) against your ${targets.calories} kcal / ${targets.protein}g protein target. Open slots today: ${
        diag.meals.openSlotsToday.length > 0 ? diag.meals.openSlotsToday.join(', ') : 'none (all 4 filled)'
      }. Weekly grocery pace is ${CURRENCY_CONFIG[data.mealState.currencyCode].symbol}${diag.meals.estimatedWeeklySpend} vs your ${diag.meals.weeklyBudgetFormatted} budget.`,
      metrics: [
        {
          label: 'Calories Today',
          value: `${diag.meals.todayMacros.calories} / ${targets.calories}`,
          detail: remK >= 0 ? `${remK} kcal open` : `${Math.abs(remK)} kcal over`,
        },
        {
          label: 'Protein Gap',
          value: `${diag.meals.todayMacros.protein}g / ${targets.protein}g`,
          detail: remP >= 0 ? `${remP}g left to hit target` : 'Protein target met',
        },
        {
          label: 'Open Slots',
          value: `${diag.meals.openSlotsToday.length}`,
          detail: diag.meals.openSlotsToday.join(', ') || 'Full day planned',
        },
        {
          label: 'Grocery Pace',
          value: `${CURRENCY_CONFIG[data.mealState.currencyCode].symbol}${diag.meals.estimatedWeeklySpend}`,
          detail: `Budget ${diag.meals.weeklyBudgetFormatted}`,
        },
      ],
      recommendations: [
        {
          title: `Calibrated ${built.slot} build: ${built.recipe.title}`,
          detail: `Delivers ${built.recipe.calories} kcal and ${built.recipe.protein}g protein in ${built.recipe.prepMinutes + built.recipe.cookMinutes} minutes to close today's exact macro deficit.`,
          tag: 'Custom Recipe',
        },
        ...(diag.meals.bestMatchRecipe
          ? [
              {
                title: `Fastest pantry match: ${diag.meals.bestMatchRecipe.title}`,
                detail: `Already in your library (${diag.meals.bestMatchRecipe.calories} kcal · ${diag.meals.bestMatchRecipe.protein}g protein · ${diag.meals.bestMatchRecipe.prepMinutes + diag.meals.bestMatchRecipe.cookMinutes}m total).`,
                tag: 'Library Pick',
              },
            ]
          : []),
        {
          title: diag.meals.overBudget ? 'Trim grocery spend via batch staples' : 'Maintain batch-prep efficiency',
          detail: diag.meals.overBudget
            ? `Projected spend exceeds ${diag.meals.weeklyBudgetFormatted}; swap 1 dinner to Coconut Red Lentil Curry or check "Already Have" pantry items.`
            : `Your planned week stays inside ${diag.meals.weeklyBudgetFormatted} with ${data.mealState.householdMultiplier}x household scaling.`,
          tag: 'Budget',
        },
      ],
      action: built.action,
    };
  }

  if (effectiveScope === 'workout') {
    const built = buildWorkoutAction(query, diag, data);
    const unit = data.preferredWeightUnit;
    const pr = diag.workout.topPr;
    const goal = diag.workout.activeGoal;
    const latest = diag.workout.latestWorkout;

    return {
      id,
      scope: 'workout',
      query,
      headline: data.activeDeloadWeek
        ? `Deload active — prioritize recovery & crisp bar speed (${built.template.splitType})`
        : `Next optimal session: ${built.template.splitType} (${diag.workout.undertrainedGroup} has lowest recent volume)`,
      summary: `${
        latest
          ? `Your last session was "${latest.title}" ${diag.workout.daysSinceLast === 0 ? 'today' : `${diag.workout.daysSinceLast}d ago`} (${Math.round(latest.totalVolumeKg).toLocaleString()} kg volume, ${latest.totalSets} sets).`
          : 'No workouts logged yet.'
      } Recent sleep averages ${diag.workout.avgSleepHours ?? '—'}h with ${diag.workout.avgEnergy ?? '—'}/10 energy. ${
        pr
          ? `Top recorded PR is ${pr.exerciseName} at ${formatWeight(pr.bestWeightKg, unit)} × ${pr.bestWeightReps} (e1RM ${formatWeight(pr.bestEstimated1RMKg, unit)}).`
          : ''
      }`,
      metrics: [
        {
          label: 'Undertrained Focus',
          value: diag.workout.undertrainedGroup,
          detail: `Recommended: ${built.template.splitType} split`,
        },
        {
          label: 'Recovery Avg',
          value: diag.workout.avgSleepHours ? `${diag.workout.avgSleepHours}h sleep` : 'No logs',
          detail: diag.workout.avgEnergy ? `Energy ${diag.workout.avgEnergy}/10` : 'Log a session',
        },
        {
          label: 'Top e1RM PR',
          value: pr ? formatWeight(pr.bestEstimated1RMKg, unit) : '—',
          detail: pr ? pr.exerciseName : 'Log working sets',
        },
        {
          label: 'Active Goal',
          value: goal ? `${goal.targetValue} ${unit}` : 'None active',
          detail: goal ? goal.exerciseName : 'Add goal in PRs tab',
        },
      ],
      recommendations: [
        {
          title: `Load "${built.template.name}"`,
          detail: built.template.exercises
            .map((e) => `${e.name} (${e.targetSets}×${e.targetReps})`)
            .join(' · '),
          tag: `${built.template.splitType} Split`,
        },
        {
          title: 'Progressive overload target',
          detail:
            pr && !data.activeDeloadWeek
              ? `On ${pr.exerciseName}, either match ${formatWeight(pr.bestWeightKg, unit)} for +1 rep or micro-load +${unit === 'kg' ? '2.5 kg' : '5 lbs'} at RPE 8–8.5.`
              : 'Cap working sets at RPE 6.5–7 with full 2-minute rest intervals to clear accumulated fatigue.',
          tag: 'Overload',
        },
        {
          title: 'Sleep & readiness check',
          detail:
            diag.workout.avgSleepHours !== null && diag.workout.avgSleepHours < 7
              ? `Recent sleep (${diag.workout.avgSleepHours}h) is below 7h — trim 1 accessory set per lift if bar speed drops.`
              : `Recovery markers look solid (${diag.workout.avgSleepHours ?? 7.5}h sleep); green light for top-set progression.`,
          tag: 'Recovery',
        },
      ],
      action: built.action,
    };
  }

  if (effectiveScope === 'body') {
    const unit = data.preferredWeightUnit;
    const latest = diag.body.latestWeight;
    const deltaSign = diag.body.totalDeltaKg > 0 ? `+${diag.body.totalDeltaKg}` : `${diag.body.totalDeltaKg}`;

    return {
      id,
      scope: 'body',
      query,
      headline: latest
        ? `Current weight ${formatWeight(latest.weightKg, unit)} (${deltaSign} kg overall · ${diag.body.weeklyRateKg} kg/wk)`
        : 'Log your first morning weigh-in to unlock trend projections',
      summary: `${
        latest
          ? `Across ${data.weightLogs.length} logged check-ins, your trend is ${diag.body.weeklyRateKg} kg/week${
              latest.bodyFatPct !== undefined ? ` with body fat at ${latest.bodyFatPct}%` : ''
            }${diag.body.bmi !== null ? ` and BMI ${diag.body.bmi}` : ''}.`
          : 'No weight logs recorded yet.'
      } ${
        diag.body.remainingToGoalKg !== null && data.bodyGoals.targetWeightKg !== undefined
          ? `You are ${Math.abs(diag.body.remainingToGoalKg).toFixed(1)} kg from your ${formatWeight(data.bodyGoals.targetWeightKg, unit)} goal${
              diag.body.estimatedWeeksToGoal ? ` (~${diag.body.estimatedWeeksToGoal} weeks at current pace)` : ''
            }.`
          : ''
      } ${
        diag.body.waistDeltaCm !== null
          ? `Tape delta shows waist ${diag.body.waistDeltaCm > 0 ? `+${diag.body.waistDeltaCm}` : diag.body.waistDeltaCm} cm${
              diag.body.chestDeltaCm !== null
                ? ` and chest ${diag.body.chestDeltaCm > 0 ? `+${diag.body.chestDeltaCm}` : diag.body.chestDeltaCm} cm`
                : ''
            }.`
          : ''
      }`,
      metrics: [
        {
          label: 'Latest Weigh-In',
          value: latest ? formatWeight(latest.weightKg, unit) : '—',
          detail: latest?.bodyFatPct ? `${latest.bodyFatPct}% body fat` : `${data.weightLogs.length} logs`,
        },
        {
          label: 'Weekly Pace',
          value: `${diag.body.weeklyRateKg > 0 ? '+' : ''}${diag.body.weeklyRateKg} kg/wk`,
          detail: `Total change ${deltaSign} kg`,
        },
        {
          label: 'Goal Horizon',
          value: diag.body.estimatedWeeksToGoal ? `~${diag.body.estimatedWeeksToGoal} wks` : 'On track',
          detail:
            data.bodyGoals.targetWeightKg !== undefined
              ? `Target ${formatWeight(data.bodyGoals.targetWeightKg, unit)}`
              : 'Set target in Body Progress',
        },
        {
          label: 'Waist Trend',
          value:
            diag.body.waistDeltaCm !== null
              ? `${diag.body.waistDeltaCm > 0 ? '+' : ''}${diag.body.waistDeltaCm} cm`
              : '—',
          detail: `${data.bodyWins.length} non-scale wins`,
        },
      ],
      recommendations: [
        {
          title: 'Recomposition quality signal',
          detail:
            diag.body.waistDeltaCm !== null && diag.body.waistDeltaCm < 0 && (diag.body.chestDeltaCm ?? 0) >= 0
              ? `Waist dropped ${Math.abs(diag.body.waistDeltaCm)} cm while upper-body girth held/grew — strong fat-loss with lean-mass retention.`
              : 'Log 8-site tape measurements every 2–4 weeks alongside scale weight to verify lean mass retention.',
          tag: 'Recomp',
        },
        {
          title: 'Coordinate nutrition with training load',
          detail: `Pair your ${data.mealState.targets.protein}g daily protein target with ${diag.workout.latestWorkout ? 'your current overload block' : 'consistent resistance sessions'} to preserve strength during weight change.`,
          tag: 'Synergy',
        },
        {
          title: 'Weekly pace calibration',
          detail:
            Math.abs(diag.body.weeklyRateKg) > 0.75
              ? 'Rate exceeds 0.75 kg/wk; consider +150 kcal on heavy lower-body training days to protect recovery.'
              : 'Your rate sits inside the sustainable 0.25–0.65 kg/wk sweet spot — stay consistent.',
          tag: 'Pacing',
        },
      ],
      action: {
        kind: 'toggle_deload',
        label: data.activeDeloadWeek
          ? 'Switch Workspace Back to Standard Overload'
          : 'Enable Recovery Deload Week Across Training',
        nextDeload: !data.activeDeloadWeek,
      },
    };
  }

  if (effectiveScope === 'habits') {
    const built = buildHabitAction(diag);
    return {
      id,
      scope: 'habits',
      query,
      headline:
        diag.habits.atRiskHabits.length > 0
          ? `${diag.habits.atRiskHabits.length} habits still open today · ${diag.habits.consistency7DayPct}% 7-day consistency`
          : `All ${diag.habits.total} habits completed today (${diag.habits.consistency7DayPct}% 7-day rate)`,
      summary: `You have checked off ${diag.habits.doneToday}/${diag.habits.total} habits today and hold ${diag.habits.totalFreezes} streak freeze tokens across your stack. ${
        diag.habits.topHabit
          ? `Your anchor habit is "${diag.habits.topHabit.name}" on a ${diag.habits.topHabit.streak}-day streak.`
          : ''
      } ${
        diag.habits.atRiskHabits.length > 0
          ? `Still open today: ${diag.habits.atRiskHabits.map((h) => h.name).join(', ')}.`
          : ''
      }`,
      metrics: [
        {
          label: 'Done Today',
          value: `${diag.habits.doneToday}/${diag.habits.total}`,
          detail: `${diag.habits.atRiskHabits.length} open right now`,
        },
        {
          label: '7-Day Rate',
          value: `${diag.habits.consistency7DayPct}%`,
          detail: 'Across active rituals',
        },
        {
          label: 'Top Streak',
          value: diag.habits.topHabit ? `${diag.habits.topHabit.streak}d` : '0d',
          detail: diag.habits.topHabit?.name ?? 'Start a streak',
        },
        {
          label: 'Freeze Tokens',
          value: `${diag.habits.totalFreezes}`,
          detail: 'Available streak shields',
        },
      ],
      recommendations: [
        ...(diag.habits.atRiskHabits.slice(0, 2).map((h) => ({
          title: `Cue-stack "${h.name}"`,
          detail: `${h.reminderTime ? `Scheduled ${h.reminderTime} · ` : ''}Anchor it immediately after "${
            diag.habits.topHabit && diag.habits.topHabit.id !== h.id
              ? diag.habits.topHabit.name
              : 'your morning coffee or desk setup'
          }" so friction stays near zero.`,
          tag: h.category,
        }))),
        {
          title:
            diag.habits.missingCategories.length > 0
              ? `Fill your missing ${diag.habits.missingCategories[0]} pillar`
              : 'Protect momentum on low-energy days',
          detail:
            diag.habits.missingCategories.length > 0
              ? `Your current stack has no ${diag.habits.missingCategories[0]} ritual yet — adding a 5-minute anchor balances recovery and focus.`
              : 'Use a Streak Freeze only after missing a 2-minute minimum version of the habit.',
          tag: 'Stack Design',
        },
      ],
      action: built.action,
    };
  }

  // Default: 'all' cross-workspace briefing & synthesis
  const studyGapMins = Math.max(0, diag.study.goalMinutes - diag.study.todayMinutes);
  const sprint = buildStudySprintAction(query, diag, data);
  const mealBuilt = buildMacroMealAction(query, diag);
  const workoutBuilt = buildWorkoutAction(query, diag, data);

  // Pick highest-leverage 1-click action based on largest current gap today
  const chosenAction =
    diag.meals.remaining.protein > 35 && diag.meals.openSlotsToday.length > 0
      ? mealBuilt.action
      : studyGapMins > 30
      ? sprint.action
      : workoutBuilt.action;

  return {
    id,
    scope: 'all',
    query,
    headline: `Unified Workspace Briefing · ${diag.habits.doneToday}/${diag.habits.total} habits · ${diag.meals.todayMacros.protein}g/${data.mealState.targets.protein}g protein · ${(diag.study.todayMinutes / 60).toFixed(1)}h study`,
    summary: `Across Maloxie Forge today: you have logged ${(diag.study.todayMinutes / 60).toFixed(1)}h of study (${diag.study.openTasks.length} open tasks${
      diag.study.lowestReadinessExam
        ? `, next exam "${diag.study.lowestReadinessExam.title}" at ${diag.study.lowestReadinessExam.readinessPct}% readiness`
        : ''
    }), planned ${diag.meals.todayMacros.calories} kcal / ${diag.meals.todayMacros.protein}g protein (${diag.meals.openSlotsToday.length} meal slots open), ${
      diag.workout.daysSinceLast !== null
        ? `trained ${diag.workout.daysSinceLast === 0 ? 'today' : `${diag.workout.daysSinceLast}d ago`} (${diag.workout.undertrainedGroup} needs volume)`
        : 'have no workouts logged yet'
    }, ${
      diag.body.latestWeight
        ? `tracked ${formatWeight(diag.body.latestWeight.weightKg, data.preferredWeightUnit)} (${diag.body.weeklyRateKg} kg/wk)`
        : 'no weigh-ins yet'
    }, and completed ${diag.habits.doneToday}/${diag.habits.total} daily habits.`,
    metrics: [
      {
        label: 'Study Readiness',
        value: diag.study.lowestReadinessExam ? `${diag.study.lowestReadinessExam.readinessPct}%` : `${diag.study.openTasks.length} open`,
        detail: diag.study.lowestReadinessExam?.title ?? 'Tasks queued',
      },
      {
        label: 'Protein Remaining',
        value: `${Math.max(0, diag.meals.remaining.protein)}g`,
        detail: `${diag.meals.todayMacros.calories} / ${data.mealState.targets.calories} kcal`,
      },
      {
        label: 'Next Training Split',
        value: workoutBuilt.template.splitType,
        detail: `${diag.workout.undertrainedGroup} lowest set volume`,
      },
      {
        label: '7-Day Habits',
        value: `${diag.habits.consistency7DayPct}%`,
        detail: `${diag.habits.atRiskHabits.length} open today`,
      },
    ],
    recommendations: [
      {
        title: `Study: ${diag.study.weakestSubject?.code || 'Priority'} deep work`,
        detail: `${
          studyGapMins > 0 ? `${studyGapMins} min remaining toward your daily goal.` : 'Daily focus goal reached.'
        } Prioritize "${diag.study.highPriorityTasks[0]?.title || diag.study.openTasks[0]?.title || 'active recall review'}".`,
        tag: 'Study',
      },
      {
        title: `Nutrition: Close ${Math.max(0, diag.meals.remaining.protein)}g protein gap`,
        detail:
          diag.meals.openSlotsToday.length > 0
            ? `Open slot (${diag.meals.openSlotsToday[0]}): pair "${mealBuilt.recipe.title}" (${mealBuilt.recipe.protein}g protein) to stay on target.`
            : 'All slots today are scheduled — review grocery prep tasks.',
        tag: 'Meals',
      },
      {
        title: `Training & Body: ${workoutBuilt.template.splitType} + ${diag.body.weeklyRateKg} kg/wk pace`,
        detail: `${diag.workout.undertrainedGroup} trails recent set volume. ${
          diag.body.waistDeltaCm !== null ? `Waist trend is ${diag.body.waistDeltaCm} cm.` : ''
        }`,
        tag: 'Fitness',
      },
      {
        title: `Habits: Protect ${diag.habits.topHabit ? `${diag.habits.topHabit.streak}d streak` : 'daily momentum'}`,
        detail:
          diag.habits.atRiskHabits.length > 0
            ? `Finish ${diag.habits.atRiskHabits.map((h) => h.name).slice(0, 2).join(' & ')} before evening wind-down.`
            : 'All habits checked off today.',
        tag: 'Habits',
      },
    ],
    action: chosenAction,
  };
}
