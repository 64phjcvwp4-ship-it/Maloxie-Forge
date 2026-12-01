import type {
  BodyGoalSettings,
  BodyWinItem,
  ClothingSizeItem,
  ExerciseLibraryItem,
  HabitItem,
  MealPlannerState,
  MealRecipe,
  MeasurementLogItem,
  PersonalRecordItem,
  PhotoSetItem,
  StudyPlannerState,
  TrainingGoalItem,
  WeightLogItem,
  WorkoutLogItem,
  WorkoutTemplateItem,
} from '../types/forge';

export function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysIso(isoDate: string, deltaDays: number): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, (d || 1) + deltaDays);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
}

export function formatShortDate(isoDate: string): string {
  if (!isoDate) return '';
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  return dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function getMondayIso(isoDate: string): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  const day = dt.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  dt.setDate(dt.getDate() + diff);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
}

/* ==================== STUDY PLANNER SEED ==================== */
export function createSeedStudyState(): StudyPlannerState {
  const today = getTodayIso();
  const monday = getMondayIso(today);
  return {
    subjects: [
      { id: 'sub-neuro', name: 'Cellular Neurobiology', code: 'NEUR 304', color: '#7F011F', credits: 4, targetHoursWeek: 7 },
      { id: 'sub-org', name: 'Organic Chemistry II', code: 'CHEM 212', color: '#18181B', credits: 4, targetHoursWeek: 8 },
      { id: 'sub-lin', name: 'Linear Algebra & Eigenvalues', code: 'MATH 240', color: '#2D5F4E', credits: 3, targetHoursWeek: 5 },
      { id: 'sub-econ', name: 'Macroeconomic Policy', code: 'ECON 310', color: '#52525B', credits: 3, targetHoursWeek: 4 },
    ],
    tasks: [
      { id: 'st-1', title: 'Annotate synaptic plasticity lab protocol', subjectId: 'sub-neuro', dueDate: today, priority: 'high', completed: false, estimatedMinutes: 50 },
      { id: 'st-2', title: 'Complete carbonyl nucleophilic addition set', subjectId: 'sub-org', dueDate: addDaysIso(today, 1), priority: 'high', completed: false, estimatedMinutes: 65 },
      { id: 'st-3', title: 'Diagonalization proof problem sheet 6', subjectId: 'sub-lin', dueDate: addDaysIso(today, 2), priority: 'medium', completed: true, estimatedMinutes: 45 },
      { id: 'st-4', title: 'Summarize central bank Taylor rule paper', subjectId: 'sub-econ', dueDate: addDaysIso(today, 3), priority: 'low', completed: false, estimatedMinutes: 35 },
    ],
    timeBlocks: [
      { id: 'tb-1', date: today, startTime: '08:30', endTime: '10:00', title: 'Deep Work: Synaptic Plasticity Notes', subjectId: 'sub-neuro', completed: true },
      { id: 'tb-2', date: today, startTime: '11:00', endTime: '12:30', title: 'Carbonyl Mechanisms Practice', subjectId: 'sub-org', completed: false },
      { id: 'tb-3', date: today, startTime: '15:00', endTime: '16:15', title: 'Eigenvalue Practice Problems', subjectId: 'sub-lin', completed: false },
    ],
    sessions: [
      { id: 'ses-1', date: addDaysIso(today, -2), subjectId: 'sub-org', minutes: 75, mode: 'deep_work', note: 'Aldol & Claisen mechanisms' },
      { id: 'ses-2', date: addDaysIso(today, -1), subjectId: 'sub-neuro', minutes: 50, mode: 'pomodoro', note: 'Ion channel gating flashcards' },
      { id: 'ses-3', date: today, subjectId: 'sub-neuro', minutes: 90, mode: 'deep_work', note: 'LTP & NMDA receptor pathways' },
    ],
    assignments: [
      { id: 'asg-1', title: 'Lab Report 3: Patch-Clamp Trace', subjectId: 'sub-neuro', dueDate: addDaysIso(today, 4), status: 'in_progress', weightPct: 15 },
      { id: 'asg-2', title: 'Synthesis Route Proposal', subjectId: 'sub-org', dueDate: addDaysIso(today, 6), status: 'todo', weightPct: 20 },
      { id: 'asg-3', title: 'Monetary Shock Policy Brief', subjectId: 'sub-econ', dueDate: addDaysIso(today, -2), status: 'submitted', weightPct: 12 },
    ],
    exams: [
      { id: 'ex-1', title: 'Organic Chemistry Midterm II', subjectId: 'sub-org', date: addDaysIso(today, 9), readinessPct: 68, topics: 'Enolates, Aldol, Michael Addition, Aromaticity' },
      { id: 'ex-2', title: 'Neurobiology Practical Quiz', subjectId: 'sub-neuro', date: addDaysIso(today, 5), readinessPct: 82, topics: 'Action potential kinetics, GABA/Glutamate receptors' },
    ],
    grades: [
      { id: 'gr-1', subjectId: 'sub-neuro', label: 'Midterm I', score: 89, maxScore: 100, weightPct: 25 },
      { id: 'gr-2', subjectId: 'sub-org', label: 'Midterm I', score: 84, maxScore: 100, weightPct: 25 },
      { id: 'gr-3', subjectId: 'sub-lin', label: 'Quiz 1 & 2 Avg', score: 93, maxScore: 100, weightPct: 20 },
      { id: 'gr-4', subjectId: 'sub-econ', label: 'Policy Memo 1', score: 91, maxScore: 100, weightPct: 15 },
    ],
    resources: [
      { id: 'res-1', subjectId: 'sub-neuro', title: 'Kandel Ch. 10: Synaptic Integration', kind: 'Textbook', done: true },
      { id: 'res-2', subjectId: 'sub-org', title: 'Clayden Ch. 26: Enolate Chemistry', kind: 'Textbook', done: false },
      { id: 'res-3', subjectId: 'sub-lin', title: '3Blue1Brown: Eigenvectors Visualized', kind: 'Video', done: true },
    ],
    dailyEntries: {
      [today]: {
        top3: [
          'Finish synaptic plasticity annotated summary',
          'Solve 12 carbonyl mechanism problems timed',
          'Review flashcards before 18:00',
        ],
        energy: 8,
        reflection: 'Morning block felt crisp; keep phone in another room for afternoon math sets.',
      },
    },
    weeklyReviews: {
      [monday]: {
        wins: 'Submitted policy brief two days early and hit 89% on Neurobiology Midterm I.',
        blockers: 'Afternoon fatigue around 14:30 slowed organic synthesis problem sets.',
        nextWeekFocus: 'Front-load Organic Chemistry timed drills into the morning deep-work window.',
      },
    },
    goals: [
      { id: 'sg-1', title: 'Maintain 3.8+ semester GPA across all 4 courses', progressPct: 84, targetDate: addDaysIso(today, 45) },
      { id: 'sg-2', title: 'Complete 20 hours of timed practice before Midterms', progressPct: 60, targetDate: addDaysIso(today, 14) },
    ],
    wins: [
      { id: 'sw-1', date: addDaysIso(today, -1), text: 'Cleared entire Linear Algebra proof sheet without hints.' },
      { id: 'sw-2', date: today, text: 'Completed 90-minute uninterrupted morning neurobiology block.' },
    ],
    dailyStudyGoalHours: 4,
    pomodoroSettings: { focusMin: 25, shortBreakMin: 5, longBreakMin: 15 },
  };
}

/* ==================== MEAL PLANNER SEED ==================== */
export const BUILT_IN_RECIPES: MealRecipe[] = [
  {
    id: 'rec-berry-oats',
    title: 'High-Protein Berry & Chia Oats',
    category: 'Breakfast',
    description: 'Creamy rolled oats simmered with vanilla whey, wild berries, toasted almonds, and chia seeds.',
    image: '/assets/aistudio/recipe_berry_oats_1795692438626_ccf19b36.jpg',
    prepMinutes: 5,
    cookMinutes: 7,
    servings: 2,
    calories: 440,
    protein: 32,
    carbs: 54,
    fat: 11,
    batchFriendly: true,
    ingredients: [
      { name: 'Rolled oats', qty: 120, unit: 'g', aisle: 'Pantry', estimatedUsd: 0.9 },
      { name: 'Greek yogurt (0%)', qty: 200, unit: 'g', aisle: 'Dairy', estimatedUsd: 1.8 },
      { name: 'Mixed berries', qty: 150, unit: 'g', aisle: 'Produce', estimatedUsd: 2.6 },
      { name: 'Chia seeds', qty: 20, unit: 'g', aisle: 'Pantry', estimatedUsd: 0.7 },
      { name: 'Vanilla protein powder', qty: 40, unit: 'g', aisle: 'Pantry', estimatedUsd: 1.9 },
    ],
    steps: [
      'Simmer rolled oats with water or almond milk for 5 minutes until thick.',
      'Stir in vanilla protein powder off the heat until glossy.',
      'Top with Greek yogurt, berries, and chia seeds.',
    ],
  },
  {
    id: 'rec-egg-cups',
    title: 'Herb & Feta Baked Egg Cups',
    category: 'Breakfast',
    description: 'Golden baked eggs with cracked pepper, garden herbs, and roasted cherry tomatoes.',
    image: '/assets/aistudio/IMG_4301_430d5de4_430d5de4.jpeg',
    prepMinutes: 8,
    cookMinutes: 16,
    servings: 2,
    calories: 370,
    protein: 27,
    carbs: 10,
    fat: 24,
    batchFriendly: true,
    ingredients: [
      { name: 'Free-range eggs', qty: 6, unit: 'pcs', aisle: 'Dairy', estimatedUsd: 2.4 },
      { name: 'Cherry tomatoes', qty: 140, unit: 'g', aisle: 'Produce', estimatedUsd: 1.5 },
      { name: 'Feta cheese', qty: 60, unit: 'g', aisle: 'Dairy', estimatedUsd: 1.6 },
      { name: 'Fresh parsley & oregano', qty: 20, unit: 'g', aisle: 'Produce', estimatedUsd: 0.8 },
    ],
    steps: [
      'Grease ramekins or muffin tin and divide crumbled feta and herbs.',
      'Crack eggs in gently, season with cracked black pepper, and bake at 190°C for 15 minutes.',
      'Serve alongside blistered cherry tomatoes.',
    ],
  },
  {
    id: 'rec-sourdough-eggs',
    title: 'Crisp Sourdough & Farm Egg Toast',
    category: 'Breakfast',
    description: 'Artisan toasted sourdough topped with sunny-side eggs, herb dukkah, and sea salt.',
    image: '/assets/aistudio/IMG_4303_a0119713_a0119713.jpeg',
    prepMinutes: 5,
    cookMinutes: 6,
    servings: 1,
    calories: 460,
    protein: 24,
    carbs: 42,
    fat: 21,
    ingredients: [
      { name: 'Sourdough bread thick slice', qty: 2, unit: 'slices', aisle: 'Bakery', estimatedUsd: 1.4 },
      { name: 'Free-range eggs', qty: 3, unit: 'pcs', aisle: 'Dairy', estimatedUsd: 1.2 },
      { name: 'Olive oil', qty: 10, unit: 'ml', aisle: 'Pantry', estimatedUsd: 0.4 },
      { name: 'Toasted coriander & herb dukkah', qty: 10, unit: 'g', aisle: 'Spices', estimatedUsd: 0.5 },
    ],
    steps: [
      'Toast sourdough until deep golden and crisp at the edges.',
      'Fry eggs in olive oil until whites set and yolks stay rich.',
      'Finish with dukkah spice and fresh parsley.',
    ],
  },
  {
    id: 'rec-salmon-bowl',
    title: 'Miso Glazed Salmon & Quinoa Bowl',
    category: 'Lunch',
    description: 'Seared Atlantic salmon over fluffy quinoa, edamame, avocado, cucumber, and sesame dressing.',
    image: '/assets/aistudio/recipe_salmon_bowl_1795692436896_10a8e16b.jpg',
    prepMinutes: 12,
    cookMinutes: 14,
    servings: 2,
    calories: 610,
    protein: 42,
    carbs: 48,
    fat: 26,
    batchFriendly: true,
    ingredients: [
      { name: 'Salmon fillets', qty: 340, unit: 'g', aisle: 'Protein', estimatedUsd: 8.5 },
      { name: 'Dry quinoa', qty: 140, unit: 'g', aisle: 'Pantry', estimatedUsd: 1.4 },
      { name: 'Avocado', qty: 1, unit: 'pc', aisle: 'Produce', estimatedUsd: 1.7 },
      { name: 'Shelled edamame', qty: 120, unit: 'g', aisle: 'Produce', estimatedUsd: 1.5 },
      { name: 'White miso paste', qty: 25, unit: 'g', aisle: 'Pantry', estimatedUsd: 0.8 },
    ],
    steps: [
      'Simmer quinoa in salted water for 14 minutes and fluff with a fork.',
      'Brush salmon with miso-honey glaze and sear skin-side down until crisp.',
      'Assemble bowls with quinoa, edamame, sliced avocado, and salmon.',
    ],
  },
  {
    id: 'rec-black-bean-tacos',
    title: 'Charred Chicken & Black Bean Tacos',
    category: 'Lunch',
    description: 'Smoky grilled chicken strips, seasoned black beans, cherry tomatoes, lime, and fresh cilantro.',
    image: '/assets/aistudio/IMG_4304_135f6f90_135f6f90.jpeg',
    prepMinutes: 12,
    cookMinutes: 12,
    servings: 2,
    calories: 540,
    protein: 41,
    carbs: 52,
    fat: 16,
    ingredients: [
      { name: 'Chicken breast strips', qty: 300, unit: 'g', aisle: 'Protein', estimatedUsd: 4.2 },
      { name: 'Cooked black beans', qty: 240, unit: 'g', aisle: 'Pantry', estimatedUsd: 1.3 },
      { name: 'Corn tortillas', qty: 6, unit: 'pcs', aisle: 'Bakery', estimatedUsd: 1.6 },
      { name: 'Fresh cilantro & lime', qty: 1, unit: 'bunch', aisle: 'Produce', estimatedUsd: 1.1 },
      { name: 'Cherry tomatoes', qty: 120, unit: 'g', aisle: 'Produce', estimatedUsd: 1.3 },
    ],
    steps: [
      'Sear spiced chicken strips in a hot cast-iron skillet for 6 minutes.',
      'Warm black beans with cumin and lime juice.',
      'Fill charred corn tortillas with chicken, beans, tomatoes, and cilantro.',
    ],
  },
  {
    id: 'rec-crispy-tofu-salad',
    title: 'Crispy Tofu & Roasted Quinoa Greens',
    category: 'Lunch',
    description: 'Golden baked tofu cubes tossed with arugula, toasted quinoa crunch, tomatoes, and tahini citrus.',
    image: '/assets/aistudio/IMG_4309_72d63f9c_72d63f9c.jpeg',
    prepMinutes: 12,
    cookMinutes: 18,
    servings: 2,
    calories: 470,
    protein: 28,
    carbs: 38,
    fat: 22,
    batchFriendly: true,
    ingredients: [
      { name: 'Extra-firm tofu', qty: 350, unit: 'g', aisle: 'Protein', estimatedUsd: 2.8 },
      { name: 'Baby arugula & greens', qty: 140, unit: 'g', aisle: 'Produce', estimatedUsd: 2.1 },
      { name: 'Cherry tomatoes', qty: 140, unit: 'g', aisle: 'Produce', estimatedUsd: 1.5 },
      { name: 'Cooked quinoa', qty: 150, unit: 'g', aisle: 'Pantry', estimatedUsd: 1.1 },
    ],
    steps: [
      'Press tofu, cube, toss with tamari and cornstarch, and roast at 200°C for 18 minutes.',
      'Toss greens, tomatoes, and quinoa with lemon-tahini dressing.',
      'Top with warm crispy tofu.',
    ],
  },
  {
    id: 'rec-chicken-skillet',
    title: 'Garlic Herb Chicken & Roasted Veg Skillet',
    category: 'Dinner',
    description: 'Pan-roasted chicken breast with blistered sweet peppers, zucchini, and rosemary jus.',
    image: '/assets/aistudio/recipe_chicken_skillet_1795692436877_79e27fc0.jpg',
    prepMinutes: 10,
    cookMinutes: 20,
    servings: 3,
    calories: 510,
    protein: 48,
    carbs: 28,
    fat: 20,
    batchFriendly: true,
    ingredients: [
      { name: 'Chicken breast fillets', qty: 500, unit: 'g', aisle: 'Protein', estimatedUsd: 6.2 },
      { name: 'Bell peppers (red & yellow)', qty: 2, unit: 'pcs', aisle: 'Produce', estimatedUsd: 2.4 },
      { name: 'Zucchini', qty: 2, unit: 'pcs', aisle: 'Produce', estimatedUsd: 1.8 },
      { name: 'Garlic & rosemary', qty: 25, unit: 'g', aisle: 'Produce', estimatedUsd: 0.9 },
    ],
    steps: [
      'Season chicken breasts with garlic, salt, and smoked paprika; sear until golden.',
      'Roast sliced peppers and zucchini in the same skillet until caramelized.',
      'Rest chicken 5 minutes, slice, and spoon pan juices over top.',
    ],
  },
  {
    id: 'rec-lentil-curry',
    title: 'Coconut Red Lentil & Spinach Curry',
    category: 'Dinner',
    description: 'Velvety spiced red lentils simmered in coconut milk, ginger, tomato, and baby spinach.',
    image: '/assets/aistudio/recipe_lentil_curry_1795692437482_d7ed16b5.jpg',
    prepMinutes: 10,
    cookMinutes: 22,
    servings: 4,
    calories: 490,
    protein: 22,
    carbs: 58,
    fat: 18,
    batchFriendly: true,
    ingredients: [
      { name: 'Dry red lentils', qty: 280, unit: 'g', aisle: 'Pantry', estimatedUsd: 2.1 },
      { name: 'Light coconut milk', qty: 400, unit: 'ml', aisle: 'Pantry', estimatedUsd: 2.3 },
      { name: 'Baby spinach', qty: 150, unit: 'g', aisle: 'Produce', estimatedUsd: 2.0 },
      { name: 'Basmati rice', qty: 240, unit: 'g', aisle: 'Pantry', estimatedUsd: 1.5 },
      { name: 'Curry paste & ginger', qty: 40, unit: 'g', aisle: 'Spices', estimatedUsd: 1.1 },
    ],
    steps: [
      'Bloom curry paste and grated ginger in a pot for 2 minutes.',
      'Add rinsed red lentils, vegetable stock, and coconut milk; simmer 18 minutes.',
      'Fold in spinach until wilted and serve over steamed basmati rice.',
    ],
  },
  {
    id: 'rec-beef-broccoli',
    title: 'Ginger Soy Beef & Crisp Broccoli',
    category: 'Dinner',
    description: 'Velveted flank steak tossed with charred broccoli florets in a sticky sesame-ginger glaze.',
    image: '/assets/aistudio/IMG_4307_1673913f_1673913f.jpeg',
    prepMinutes: 12,
    cookMinutes: 10,
    servings: 2,
    calories: 560,
    protein: 45,
    carbs: 34,
    fat: 25,
    ingredients: [
      { name: 'Lean flank steak', qty: 340, unit: 'g', aisle: 'Protein', estimatedUsd: 7.4 },
      { name: 'Broccoli crowns', qty: 300, unit: 'g', aisle: 'Produce', estimatedUsd: 2.2 },
      { name: 'Low-sodium soy sauce & ginger', qty: 45, unit: 'ml', aisle: 'Pantry', estimatedUsd: 0.9 },
      { name: 'Jasmine rice', qty: 150, unit: 'g', aisle: 'Pantry', estimatedUsd: 1.0 },
    ],
    steps: [
      'Slice beef thinly against the grain and sear on high heat for 3 minutes.',
      'Flash-steam broccoli in the wok, then return beef with soy-ginger glaze.',
      'Toss 1 minute until glossy and serve.',
    ],
  },
  {
    id: 'rec-shrimp-noodles',
    title: 'Chili Garlic Shrimp & Zucchini Noodles',
    category: 'Dinner',
    description: 'Plump seared shrimp over light egg noodles with zucchini ribbons and crushed tomato chili oil.',
    image: '/assets/aistudio/IMG_4306_e27fff42_e27fff42.jpeg',
    prepMinutes: 10,
    cookMinutes: 10,
    servings: 2,
    calories: 485,
    protein: 37,
    carbs: 50,
    fat: 14,
    ingredients: [
      { name: 'Large raw shrimp (peeled)', qty: 300, unit: 'g', aisle: 'Protein', estimatedUsd: 6.8 },
      { name: 'Fresh egg noodles', qty: 180, unit: 'g', aisle: 'Pantry', estimatedUsd: 1.9 },
      { name: 'Zucchini', qty: 1, unit: 'pc', aisle: 'Produce', estimatedUsd: 0.9 },
      { name: 'Chili garlic oil', qty: 20, unit: 'ml', aisle: 'Spices', estimatedUsd: 0.7 },
    ],
    steps: [
      'Sear shrimp in chili garlic oil for 2 minutes per side.',
      'Boil noodles 4 minutes and toss with sliced zucchini in the skillet.',
      'Finish with fresh parsley and lemon.',
    ],
  },
  {
    id: 'rec-lemon-pea-pasta',
    title: 'Lemon Ricotta & Sweet Pea Linguine',
    category: 'Dinner',
    description: 'Bright weeknight pasta folded with whipped ricotta, sweet green peas, lemon zest, and cracked pepper.',
    image: '/assets/aistudio/IMG_4308_4ecf8a9d_4ecf8a9d.jpeg',
    prepMinutes: 6,
    cookMinutes: 12,
    servings: 2,
    calories: 520,
    protein: 23,
    carbs: 68,
    fat: 16,
    ingredients: [
      { name: 'Linguine pasta', qty: 180, unit: 'g', aisle: 'Pantry', estimatedUsd: 1.5 },
      { name: 'Part-skim ricotta', qty: 120, unit: 'g', aisle: 'Dairy', estimatedUsd: 1.9 },
      { name: 'Sweet green peas', qty: 160, unit: 'g', aisle: 'Produce', estimatedUsd: 1.4 },
      { name: 'Fresh lemons', qty: 2, unit: 'pcs', aisle: 'Produce', estimatedUsd: 1.1 },
    ],
    steps: [
      'Boil linguine and add peas for the final 2 minutes of cooking.',
      'Whisk ricotta with lemon juice, zest, and warm pasta water.',
      'Toss pasta in the glossy lemon sauce.',
    ],
  },
  {
    id: 'rec-almond-green-beans',
    title: 'Blistered Green Beans & Toasted Almonds',
    category: 'Snack',
    description: 'Crunchy wok-blistered green beans finished with roasted almonds, lemon zest, and flaky sea salt.',
    image: '/assets/aistudio/IMG_4305_74cf7aee_74cf7aee.jpeg',
    prepMinutes: 5,
    cookMinutes: 7,
    servings: 2,
    calories: 210,
    protein: 8,
    carbs: 14,
    fat: 14,
    ingredients: [
      { name: 'Fresh green beans', qty: 250, unit: 'g', aisle: 'Produce', estimatedUsd: 2.1 },
      { name: 'Whole almonds', qty: 45, unit: 'g', aisle: 'Pantry', estimatedUsd: 1.3 },
      { name: 'Extra-virgin olive oil', qty: 15, unit: 'ml', aisle: 'Pantry', estimatedUsd: 0.5 },
    ],
    steps: [
      'Char trimmed green beans in a dry hot skillet for 4 minutes.',
      'Toss with olive oil, toasted almonds, and flaky sea salt.',
    ],
  },
];

export function createSeedMealState(): MealPlannerState {
  const today = getTodayIso();
  const monday = getMondayIso(today);
  const daysMap: MealPlannerState['daysMap'] = {
    [monday]: { breakfast: 'rec-berry-oats', lunch: 'rec-salmon-bowl', dinner: 'rec-chicken-skillet', snack: 'rec-almond-green-beans' },
    [addDaysIso(monday, 1)]: { breakfast: 'rec-egg-cups', lunch: 'rec-black-bean-tacos', dinner: 'rec-lentil-curry', snack: 'rec-almond-green-beans' },
    [addDaysIso(monday, 2)]: { breakfast: 'rec-sourdough-eggs', lunch: 'rec-salmon-bowl', dinner: 'rec-beef-broccoli' },
    [addDaysIso(monday, 3)]: { breakfast: 'rec-berry-oats', lunch: 'rec-crispy-tofu-salad', dinner: 'rec-shrimp-noodles' },
    [addDaysIso(monday, 4)]: { breakfast: 'rec-egg-cups', lunch: 'rec-black-bean-tacos', dinner: 'rec-lemon-pea-pasta' },
    [addDaysIso(monday, 5)]: { breakfast: 'rec-sourdough-eggs', lunch: 'rec-crispy-tofu-salad', dinner: 'rec-chicken-skillet' },
    [addDaysIso(monday, 6)]: { breakfast: 'rec-berry-oats', lunch: 'rec-salmon-bowl', dinner: 'rec-lentil-curry' },
  };
  return {
    planningHorizonWeeks: 2,
    daysMap,
    customRecipes: [],
    favoriteIds: ['rec-salmon-bowl', 'rec-berry-oats', 'rec-chicken-skillet'],
    targets: {
      calories: 2150,
      protein: 150,
      carbs: 210,
      fat: 72,
      weeklyBudget: 120,
    },
    householdMultiplier: 1,
    checkedKeys: [],
    alreadyHaveKeys: [],
    manualItems: [
      { id: 'man-1', name: 'Sparkling mineral water (6-pack)', qty: '1 pack', aisle: 'Pantry', checked: false, estimatedUsd: 5.5 },
    ],
    completedPrepTaskIds: ['prep-1'],
    currencyCode: 'USD',
    regionalPriceFactor: 1,
  };
}

export const CURRENCY_CONFIG: Record<MealPlannerState['currencyCode'], { symbol: string; rate: number }> = {
  USD: { symbol: '$', rate: 1 },
  ZAR: { symbol: 'R', rate: 18.2 },
  EUR: { symbol: '€', rate: 0.92 },
  GBP: { symbol: '£', rate: 0.79 },
};

/* ==================== WORKOUT LOG SEED ==================== */
export const EXERCISE_LIBRARY: ExerciseLibraryItem[] = [
  { name: 'Barbell Bench Press', muscleGroup: 'Chest', equipment: 'Barbell', cues: 'Retract scapulae, touch lower chest, drive feet.' },
  { name: 'Incline Dumbbell Press', muscleGroup: 'Chest', equipment: 'Dumbbell', cues: '30° bench, control 2-second eccentric.' },
  { name: 'Weighted Pull-Ups', muscleGroup: 'Back', equipment: 'Bodyweight', cues: 'Initiate with lats, chest to bar.' },
  { name: 'Chest-Supported Row', muscleGroup: 'Back', equipment: 'Machine', cues: 'Pause 1s at peak contraction, keep ribs down.' },
  { name: 'Barbell Back Squat', muscleGroup: 'Legs', equipment: 'Barbell', cues: 'Brace core 360°, knees track over toes.' },
  { name: 'Romanian Deadlift', muscleGroup: 'Legs', equipment: 'Barbell', cues: 'Hinge hips back, soft knee bend, feel hamstring stretch.' },
  { name: 'Bulgarian Split Squat', muscleGroup: 'Legs', equipment: 'Dumbbell', cues: 'Slight forward torso lean, drive through front midfoot.' },
  { name: 'Overhead Barbell Press', muscleGroup: 'Shoulders', equipment: 'Barbell', cues: 'Glutes tight, press straight over crown of head.' },
  { name: 'Cable Lateral Raise', muscleGroup: 'Shoulders', equipment: 'Cable', cues: 'Sweep out toward walls, avoid shrugging traps.' },
  { name: 'EZ-Bar Preacher Curl', muscleGroup: 'Arms', equipment: 'Barbell', cues: 'Full stretch at bottom without bouncing.' },
  { name: 'Overhead Rope Tricep Extension', muscleGroup: 'Arms', equipment: 'Cable', cues: 'Keep elbows tucked, full triceps stretch behind head.' },
  { name: 'Hanging Leg Raise', muscleGroup: 'Core', equipment: 'Bodyweight', cues: 'Curl pelvis upward, zero swinging.' },
];

export function createSeedWorkoutTemplates(): WorkoutTemplateItem[] {
  return [
    {
      id: 'tpl-push',
      name: 'Push A — Upper Chest & Delts',
      splitType: 'Push',
      description: 'Compound pressing anchored by incline dumbbells and lateral delts.',
      source: 'preset',
      exercises: [
        { name: 'Barbell Bench Press', muscleGroup: 'Chest', targetSets: 3, targetReps: '6-8', restSeconds: 150 },
        { name: 'Overhead Barbell Press', muscleGroup: 'Shoulders', targetSets: 3, targetReps: '8-10', restSeconds: 120 },
        { name: 'Cable Lateral Raise', muscleGroup: 'Shoulders', targetSets: 3, targetReps: '12-15', restSeconds: 60 },
        { name: 'Overhead Rope Tricep Extension', muscleGroup: 'Arms', targetSets: 3, targetReps: '10-12', restSeconds: 75 },
      ],
    },
    {
      id: 'tpl-pull',
      name: 'Pull A — Lats, Upper Back & Biceps',
      splitType: 'Pull',
      description: 'Vertical and horizontal pulling with strict scapular control.',
      source: 'preset',
      exercises: [
        { name: 'Weighted Pull-Ups', muscleGroup: 'Back', targetSets: 3, targetReps: '6-8', restSeconds: 150 },
        { name: 'Chest-Supported Row', muscleGroup: 'Back', targetSets: 3, targetReps: '8-12', restSeconds: 120 },
        { name: 'EZ-Bar Preacher Curl', muscleGroup: 'Arms', targetSets: 3, targetReps: '10-12', restSeconds: 75 },
      ],
    },
    {
      id: 'tpl-legs',
      name: 'Legs A — Squat & Posterior Chain',
      splitType: 'Legs',
      description: 'Heavy squat strength paired with Romanian deadlift hinge volume.',
      source: 'preset',
      exercises: [
        { name: 'Barbell Back Squat', muscleGroup: 'Legs', targetSets: 3, targetReps: '5-8', restSeconds: 180 },
        { name: 'Romanian Deadlift', muscleGroup: 'Legs', targetSets: 3, targetReps: '8-10', restSeconds: 150 },
        { name: 'Bulgarian Split Squat', muscleGroup: 'Legs', targetSets: 3, targetReps: '10/leg', restSeconds: 90 },
        { name: 'Hanging Leg Raise', muscleGroup: 'Core', targetSets: 3, targetReps: '12-15', restSeconds: 60 },
      ],
    },
  ];
}

export function createSeedWorkouts(): WorkoutLogItem[] {
  const today = getTodayIso();
  return [
    {
      id: 'wk-1',
      date: addDaysIso(today, -4),
      title: 'Legs A — Squat & Posterior Chain',
      templateName: 'Legs A — Squat & Posterior Chain',
      isDeload: false,
      energyLevel: 8,
      sleepHours: 7.5,
      warmupItems: ['5 min incline walk', '90/90 hip switches', '2 ramp sets'],
      exercises: [
        {
          id: 'ex-1',
          name: 'Barbell Back Squat',
          muscleGroup: 'Legs',
          restSeconds: 180,
          sets: [
            { id: 's1', reps: 6, weightKg: 110, rpe: 8, completed: true },
            { id: 's2', reps: 6, weightKg: 110, rpe: 8.5, completed: true },
            { id: 's3', reps: 5, weightKg: 112.5, rpe: 9, completed: true },
          ],
        },
        {
          id: 'ex-2',
          name: 'Romanian Deadlift',
          muscleGroup: 'Legs',
          restSeconds: 150,
          sets: [
            { id: 's4', reps: 8, weightKg: 100, rpe: 8, completed: true },
            { id: 's5', reps: 8, weightKg: 100, rpe: 8.5, completed: true },
          ],
        },
      ],
      totalVolumeKg: 3482.5,
      totalSets: 5,
    },
    {
      id: 'wk-2',
      date: addDaysIso(today, -2),
      title: 'Push A — Upper Chest & Delts',
      templateName: 'Push A — Upper Chest & Delts',
      isDeload: false,
      energyLevel: 9,
      sleepHours: 8,
      warmupItems: ['Band pull-aparts', 'Scapular push-ups', 'Empty bar tempo reps'],
      exercises: [
        {
          id: 'ex-3',
          name: 'Barbell Bench Press',
          muscleGroup: 'Chest',
          restSeconds: 150,
          sets: [
            { id: 's6', reps: 8, weightKg: 82.5, rpe: 8, completed: true },
            { id: 's7', reps: 7, weightKg: 85, rpe: 8.5, completed: true },
            { id: 's8', reps: 6, weightKg: 85, rpe: 9, completed: true },
          ],
        },
        {
          id: 'ex-4',
          name: 'Overhead Barbell Press',
          muscleGroup: 'Shoulders',
          restSeconds: 120,
          sets: [
            { id: 's9', reps: 8, weightKg: 52.5, rpe: 8, completed: true },
            { id: 's10', reps: 8, weightKg: 52.5, rpe: 8.5, completed: true },
          ],
        },
      ],
      totalVolumeKg: 2605,
      totalSets: 5,
    },
  ];
}

export function createSeedPRs(): PersonalRecordItem[] {
  const today = getTodayIso();
  return [
    {
      id: 'pr-barbell-back-squat',
      exerciseName: 'Barbell Back Squat',
      muscleGroup: 'Legs',
      bestWeightKg: 112.5,
      bestWeightReps: 5,
      bestEstimated1RMKg: 131.3,
      bestSetVolumeKg: 660,
      achievedAt: addDaysIso(today, -4),
      workoutId: 'wk-1',
    },
    {
      id: 'pr-barbell-bench-press',
      exerciseName: 'Barbell Bench Press',
      muscleGroup: 'Chest',
      bestWeightKg: 85,
      bestWeightReps: 7,
      bestEstimated1RMKg: 104.8,
      bestSetVolumeKg: 660,
      achievedAt: addDaysIso(today, -2),
      workoutId: 'wk-2',
    },
    {
      id: 'pr-romanian-deadlift',
      exerciseName: 'Romanian Deadlift',
      muscleGroup: 'Legs',
      bestWeightKg: 100,
      bestWeightReps: 8,
      bestEstimated1RMKg: 126.7,
      bestSetVolumeKg: 800,
      achievedAt: addDaysIso(today, -4),
      workoutId: 'wk-1',
    },
  ];
}

export function createSeedTrainingGoals(): TrainingGoalItem[] {
  const today = getTodayIso();
  return [
    {
      id: 'tg-1',
      title: '120 kg Barbell Back Squat for 5',
      exerciseName: 'Barbell Back Squat',
      metricType: 'weight',
      targetValue: 120,
      startValue: 105,
      targetDate: addDaysIso(today, 45),
      status: 'active',
    },
    {
      id: 'tg-2',
      title: '100 kg Bench Press e1RM',
      exerciseName: 'Barbell Bench Press',
      metricType: 'e1rm',
      targetValue: 110,
      startValue: 95,
      targetDate: addDaysIso(today, 60),
      status: 'active',
    },
  ];
}

/* ==================== BODY PROGRESS SEED ==================== */
export function createSeedBodyGoals(): BodyGoalSettings {
  const today = getTodayIso();
  return {
    goalTitle: 'Lean Recomposition Phase',
    targetWeightKg: 74,
    targetBodyFatPct: 13.5,
    heightCm: 177,
    targetDate: addDaysIso(today, 75),
    targetMeasurementsCm: {
      chest: 104,
      waist: 78,
      hips: 96,
      arms: 38.5,
      thighs: 58,
      shoulders: 118,
    },
    showBmiCalculator: true,
  };
}

export function createSeedWeightLogs(): WeightLogItem[] {
  const today = getTodayIso();
  return [
    { id: 'wl-1', date: addDaysIso(today, -35), weightKg: 78.4, bodyFatPct: 16.4, energy: 7, clothesFit: 'Waistband snug after meals' },
    { id: 'wl-2', date: addDaysIso(today, -28), weightKg: 77.9, bodyFatPct: 16.1, energy: 7 },
    { id: 'wl-3', date: addDaysIso(today, -21), weightKg: 77.3, bodyFatPct: 15.8, energy: 8 },
    { id: 'wl-4', date: addDaysIso(today, -14), weightKg: 76.8, bodyFatPct: 15.4, energy: 8, clothesFit: 'Chinos sit comfortably' },
    { id: 'wl-5', date: addDaysIso(today, -7), weightKg: 76.2, bodyFatPct: 15.0, energy: 8 },
    { id: 'wl-6', date: today, weightKg: 75.7, bodyFatPct: 14.7, energy: 9, clothesFit: 'Linen shirt shoulders fitted, waist looser', notes: 'Morning fasted check-in after 8h sleep.' },
  ];
}

export function createSeedMeasurementLogs(): MeasurementLogItem[] {
  const today = getTodayIso();
  return [
    {
      id: 'ml-1',
      date: addDaysIso(today, -28),
      valuesCm: { chest: 101.5, waist: 82.0, hips: 97.5, arms: 36.8, thighs: 57.0, shoulders: 116.0, neck: 38.0, calves: 37.5 },
      notes: 'Baseline start of block',
    },
    {
      id: 'ml-2',
      date: today,
      valuesCm: { chest: 102.4, waist: 79.8, hips: 96.4, arms: 37.3, thighs: 57.4, shoulders: 117.0, neck: 38.0, calves: 37.8 },
      notes: 'Waist down 2.2 cm while arms & chest gained',
    },
  ];
}

export function createSeedClothingSizes(): ClothingSizeItem[] {
  const today = getTodayIso();
  return [
    { id: 'cs-1', date: addDaysIso(today, -21), category: 'bottoms', sizeLabel: '32W', fit: 'snug', notes: 'Slim chinos' },
    { id: 'cs-2', date: today, category: 'bottoms', sizeLabel: '31W', fit: 'just_right', notes: 'Clean drape with room to move' },
    { id: 'cs-3', date: today, category: 'tops', sizeLabel: 'Medium', fit: 'just_right', notes: 'Fitted across shoulders' },
  ];
}

export function createSeedBodyWins(): BodyWinItem[] {
  const today = getTodayIso();
  return [
    {
      id: 'bw-1',
      date: addDaysIso(today, -10),
      category: 'win',
      title: 'Consistent morning hydration & steps',
      content: 'Hit 9,500+ daily steps for 14 straight days without feeling drained.',
      pinned: true,
    },
    {
      id: 'bw-2',
      date: today,
      category: 'milestone',
      title: 'Down 2.7 kg with stronger Squat PR',
      content: 'Bodyweight trending down cleanly while barbell squat increased to 112.5 kg.',
      pinned: false,
    },
  ];
}

export function createSeedPhotoSets(): PhotoSetItem[] {
  return [];
}

/* ==================== HABIT TRACKER SEED ==================== */
export function createSeedHabits(): HabitItem[] {
  const today = getTodayIso();
  return [
    {
      id: 'hab-meditate',
      name: 'Morning mindfulness & breathwork',
      category: 'Mindfulness',
      streak: 12,
      streakFreeze: 2,
      frozenToday: false,
      completedToday: false,
      history: [true, true, true, true, false, true, false],
      notes: ['10 min box breathing before checking phone'],
      tags: ['morning', 'calm'],
      lastActiveDate: today,
      reminderTime: '07:30',
      color: '#7c3aed',
    },
    {
      id: 'hab-deep-work',
      name: '90-minute uninterrupted deep work',
      category: 'Focus',
      streak: 8,
      streakFreeze: 1,
      frozenToday: false,
      completedToday: true,
      history: [true, true, true, true, true, true, true],
      notes: ['Phone placed in hallway drawer'],
      tags: ['study', 'focus'],
      lastActiveDate: today,
      reminderTime: '09:00',
      color: '#2563eb',
    },
    {
      id: 'hab-hydration',
      name: '2.5L hydration & electrolytes',
      category: 'Fitness',
      streak: 6,
      streakFreeze: 1,
      frozenToday: false,
      completedToday: false,
      history: [false, true, true, true, true, true, false],
      notes: ['500ml right upon waking'],
      tags: ['health', 'recovery'],
      lastActiveDate: today,
      reminderTime: '13:00',
      color: '#059669',
    },
    {
      id: 'hab-journal',
      name: 'Evening gratitude & 3-line review',
      category: 'Reflection',
      streak: 5,
      streakFreeze: 2,
      frozenToday: false,
      completedToday: false,
      history: [true, false, true, true, true, true, false],
      notes: ['Write tomorrow’s #1 priority before bed'],
      tags: ['evening'],
      lastActiveDate: today,
      reminderTime: '21:15',
      color: '#d97706',
    },
  ];
}
