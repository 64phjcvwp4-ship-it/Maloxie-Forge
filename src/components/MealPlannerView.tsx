import { useMemo, useState } from 'react';
import {
  Check,
  ChefHat,
  Heart,
  Plus,
  ShoppingBasket,
  Sparkles,
  Trash2,
  Utensils,
  X,
} from 'lucide-react';
import type {
  MealPlannerState,
  MealRecipe,
  MealSlot,
  RecipeIngredient,
} from '../types/forge';
import {
  addDaysIso,
  BUILT_IN_RECIPES,
  CURRENCY_CONFIG,
  formatShortDate,
  getMondayIso,
  getTodayIso,
} from '../data/seedData';

interface MealPlannerViewProps {
  state: MealPlannerState;
  onChange: (next: MealPlannerState) => void;
}

type MealTab = 'calendar' | 'recipes' | 'groceries' | 'nutrition';

const PREP_STEPS = [
  { id: 'prep-1', title: 'Wash & chop bell peppers, broccoli, and greens', mins: 15 },
  { id: 'prep-2', title: 'Cook 2 batches of quinoa & basmati rice', mins: 20 },
  { id: 'prep-3', title: 'Portion chicken & salmon marinades into glass containers', mins: 12 },
  { id: 'prep-4', title: 'Pre-portion overnight oats & chia jars for 3 mornings', mins: 10 },
];

export function MealPlannerView({ state, onChange }: MealPlannerViewProps) {
  const today = getTodayIso();
  const monday = getMondayIso(today);

  const [tab, setTab] = useState<MealTab>('calendar');
  const [selectedRecipe, setSelectedRecipe] = useState<MealRecipe | null>(null);
  const [slotPicker, setSlotPicker] = useState<{ date: string; slot: MealSlot } | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');

  // Custom Recipe Drawer
  const [showCustomForm, setShowCustomForm] = useState(false);
  const [customTitle, setCustomTitle] = useState('');
  const [customCategory, setCustomCategory] = useState<MealRecipe['category']>('Dinner');
  const [customCalories, setCustomCalories] = useState('520');
  const [customProtein, setCustomProtein] = useState('38');
  const [customCarbs, setCustomCarbs] = useState('45');
  const [customFat, setCustomFat] = useState('18');
  const [customIngredientLine, setCustomIngredientLine] = useState('Chicken breast, 300g, Protein');

  // Manual Grocery Input
  const [manualName, setManualName] = useState('');
  const [manualQty, setManualQty] = useState('1 unit');
  const [manualPrice, setManualPrice] = useState('4.50');

  // AI Meal Architect
  const [aiCraving, setAiCraving] = useState('');
  const [aiSlot, setAiSlot] = useState<MealRecipe['category']>('Dinner');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  const allRecipes = useMemo(
    () => [...BUILT_IN_RECIPES, ...state.customRecipes],
    [state.customRecipes],
  );

  const currency = CURRENCY_CONFIG[state.currencyCode] || CURRENCY_CONFIG.USD;
  const formatMoney = (usd: number) => {
    const val = usd * currency.rate * state.regionalPriceFactor;
    return `${currency.symbol}${val.toFixed(val >= 100 ? 0 : 2)}`;
  };

  const horizonDates = useMemo(() => {
    const totalDays = state.planningHorizonWeeks * 7;
    return Array.from({ length: totalDays }, (_, i) => addDaysIso(monday, i));
  }, [monday, state.planningHorizonWeeks]);

  const recipeMap = useMemo(() => {
    const m = new Map<string, MealRecipe>();
    allRecipes.forEach((r) => m.set(r.id, r));
    return m;
  }, [allRecipes]);

  // Aggregated Grocery List across horizonDates
  const groceryAgg = useMemo(() => {
    const map = new Map<
      string,
      {
        key: string;
        name: string;
        aisle: string;
        unit: string;
        qty: number;
        estimatedUsd: number;
      }
    >();

    for (const date of horizonDates) {
      const day = state.daysMap[date];
      if (!day) continue;
      const slots: (string | null | undefined)[] = [day.breakfast, day.lunch, day.dinner, day.snack];
      for (const recId of slots) {
        if (!recId) continue;
        const rec = recipeMap.get(recId);
        if (!rec) continue;
        const scale = state.householdMultiplier / Math.max(1, rec.servings);
        for (const ing of rec.ingredients) {
          const key = `${ing.name.toLowerCase()}__${ing.unit.toLowerCase()}`;
          const prev = map.get(key);
          if (prev) {
            prev.qty += ing.qty * scale;
            prev.estimatedUsd += ing.estimatedUsd * scale;
          } else {
            map.set(key, {
              key,
              name: ing.name,
              aisle: ing.aisle,
              unit: ing.unit,
              qty: ing.qty * scale,
              estimatedUsd: ing.estimatedUsd * scale,
            });
          }
        }
      }
    }

    return Array.from(map.values()).sort((a, b) => a.aisle.localeCompare(b.aisle) || a.name.localeCompare(b.name));
  }, [horizonDates, state.daysMap, state.householdMultiplier, recipeMap]);

  const totalEstimatedCostUsd = useMemo(() => {
    const autoSum = groceryAgg
      .filter((item) => !state.alreadyHaveKeys.includes(item.key))
      .reduce((s, item) => s + item.estimatedUsd, 0);
    const manSum = state.manualItems.reduce((s, item) => s + item.estimatedUsd, 0);
    return autoSum + manSum;
  }, [groceryAgg, state.alreadyHaveKeys, state.manualItems]);

  const todayPlan = state.daysMap[today] || {};
  const todayMacros = useMemo(() => {
    const ids = [todayPlan.breakfast, todayPlan.lunch, todayPlan.dinner, todayPlan.snack].filter(Boolean) as string[];
    return ids.reduce(
      (acc, id) => {
        const r = recipeMap.get(id);
        if (!r) return acc;
        return {
          calories: acc.calories + r.calories,
          protein: acc.protein + r.protein,
          carbs: acc.carbs + r.carbs,
          fat: acc.fat + r.fat,
        };
      },
      { calories: 0, protein: 0, carbs: 0, fat: 0 },
    );
  }, [todayPlan, recipeMap]);

  const filteredRecipes = useMemo(() => {
    return allRecipes.filter((r) => {
      if (categoryFilter === 'Favorites' && !state.favoriteIds.includes(r.id)) return false;
      if (categoryFilter !== 'All' && categoryFilter !== 'Favorites' && r.category !== categoryFilter) {
        return false;
      }
      if (searchQuery.trim() && !r.title.toLowerCase().includes(searchQuery.toLowerCase())) {
        return false;
      }
      return true;
    });
  }, [allRecipes, categoryFilter, searchQuery, state.favoriteIds]);

  const assignRecipeToSlot = (date: string, slot: MealSlot, recipeId: string | null) => {
    const existing = state.daysMap[date] || {};
    onChange({
      ...state,
      daysMap: {
        ...state.daysMap,
        [date]: {
          ...existing,
          [slot]: recipeId,
        },
      },
    });
    setSlotPicker(null);
  };

  const handleGenerateAiMeal = async () => {
    setAiLoading(true);
    setAiError(null);
    try {
      const res = await fetch('/api/ai/meal-suggest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          craving: aiCraving || 'High-protein, wholesome Mediterranean-style meal',
          mealSlot: aiSlot,
          targetCalories: Math.round(state.targets.calories / 3.5),
          targetProtein: Math.round(state.targets.protein / 3.5),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to generate recipe.');

      const newRecipe: MealRecipe = {
        id: `rec-ai-${Date.now()}`,
        title: data.title || 'Custom Culinary Bowl',
        category: (['Breakfast', 'Lunch', 'Dinner', 'Snack'].includes(data.category)
          ? data.category
          : aiSlot) as MealRecipe['category'],
        description: data.description || 'Tailored to your daily calorie and protein targets.',
        image: '/assets/aistudio/recipe_salmon_bowl_1795692436896_10a8e16b.jpg',
        prepMinutes: Number(data.prepMinutes) || 10,
        cookMinutes: Number(data.cookMinutes) || 15,
        servings: Number(data.servings) || 2,
        calories: Number(data.calories) || 520,
        protein: Number(data.protein) || 38,
        carbs: Number(data.carbs) || 46,
        fat: Number(data.fat) || 18,
        batchFriendly: true,
        ingredients: Array.isArray(data.ingredients) && data.ingredients.length > 0
          ? data.ingredients.map((i: RecipeIngredient) => ({
              name: i.name || 'Whole food ingredient',
              qty: Number(i.qty) || 100,
              unit: i.unit || 'g',
              aisle: (['Produce', 'Protein', 'Pantry', 'Dairy', 'Bakery', 'Spices'].includes(i.aisle)
                ? i.aisle
                : 'Pantry') as RecipeIngredient['aisle'],
              estimatedUsd: Number(i.estimatedUsd) || 2,
            }))
          : [{ name: 'Seasonal produce & protein', qty: 300, unit: 'g', aisle: 'Produce', estimatedUsd: 4 }],
        steps: Array.isArray(data.steps) && data.steps.length > 0 ? data.steps : ['Prep ingredients and cook until tender.'],
      };

      onChange({
        ...state,
        customRecipes: [newRecipe, ...state.customRecipes],
        favoriteIds: [newRecipe.id, ...state.favoriteIds],
      });
      setSelectedRecipe(newRecipe);
      setAiCraving('');
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Request failed');
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div className="h-full overflow-y-auto bg-[#3B392D] text-[#FAF8F6]">
      <div className="max-w-6xl mx-auto px-5 py-7 sm:px-8 sm:py-9 space-y-7">
        {/* Culinary Header */}
        <header className="rounded-2xl bg-[#292820] border border-[#D9D0CB]/15 p-6 sm:p-7 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-medium text-[#E4A88E]">
              <Utensils className="w-4 h-4" />
              <span>Maloxie Meal Planner</span>
              <span aria-hidden="true">·</span>
              <span>{state.planningHorizonWeeks}-Week Horizon</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#FAF8F6]">
              Kitchen &amp; Macro Studio
            </h1>
            <p className="text-sm text-[#D9D0CB]/80 max-w-xl">
              Multi-week meal calendar, visual recipe collection, auto-scaled grocery list, and Sunday prep workflow.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="px-4 py-2 rounded-xl bg-black/25 border border-[#D9D0CB]/15 text-xs">
              <div className="text-[#D9D0CB]/70">Today Planned</div>
              <div className="font-mono-num font-semibold text-base text-[#FAF8F6]">
                {todayMacros.calories} / {state.targets.calories} kcal
              </div>
            </div>
            <div className="px-4 py-2 rounded-xl bg-black/25 border border-[#D9D0CB]/15 text-xs">
              <div className="text-[#D9D0CB]/70">Est. Grocery</div>
              <div className="font-mono-num font-semibold text-base text-[#E4A88E]">
                {formatMoney(totalEstimatedCostUsd)}
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setTab('recipes');
                setShowCustomForm(true);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#B86B4B] text-white text-xs font-semibold hover:brightness-110 transition whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Custom Meal
            </button>
          </div>
        </header>

        {/* Sub-nav & Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[#292820] border border-[#D9D0CB]/15">
            {(
              [
                ['calendar', 'Meal Calendar'],
                ['recipes', 'Recipe Library'],
                ['groceries', 'Smart Grocery List'],
                ['nutrition', 'Nutrition & Prep'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition whitespace-nowrap shrink-0 ${
                  tab === id
                    ? 'bg-[#B86B4B] text-white'
                    : 'text-[#D9D0CB]/80 hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#292820] border border-[#D9D0CB]/15">
              <span className="text-[#D9D0CB]/75">Horizon</span>
              <select
                value={state.planningHorizonWeeks}
                onChange={(e) => onChange({ ...state, planningHorizonWeeks: Number(e.target.value) })}
                className="bg-transparent font-mono-num font-semibold text-[#FAF8F6] focus:outline-none"
              >
                <option value={1} className="bg-[#292820]">1 wk</option>
                <option value={2} className="bg-[#292820]">2 wks</option>
                <option value={3} className="bg-[#292820]">3 wks</option>
                <option value={4} className="bg-[#292820]">4 wks</option>
              </select>
            </label>
            <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#292820] border border-[#D9D0CB]/15">
              <span className="text-[#D9D0CB]/75">Servings</span>
              <select
                value={state.householdMultiplier}
                onChange={(e) => onChange({ ...state, householdMultiplier: Number(e.target.value) })}
                className="bg-transparent font-mono-num font-semibold text-[#FAF8F6] focus:outline-none"
              >
                <option value={1} className="bg-[#292820]">1x</option>
                <option value={2} className="bg-[#292820]">2x</option>
                <option value={3} className="bg-[#292820]">3x</option>
                <option value={4} className="bg-[#292820]">4x</option>
              </select>
            </label>
            <select
              value={state.currencyCode}
              onChange={(e) =>
                onChange({ ...state, currencyCode: e.target.value as MealPlannerState['currencyCode'] })
              }
              className="px-3 py-1.5 rounded-lg bg-[#292820] border border-[#D9D0CB]/15 font-mono-num font-semibold text-[#FAF8F6]"
            >
              <option value="USD">USD ($)</option>
              <option value="ZAR">ZAR (R)</option>
              <option value="EUR">EUR (€)</option>
              <option value="GBP">GBP (£)</option>
            </select>
          </div>
        </div>

        {/* MEAL CALENDAR */}
        {tab === 'calendar' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
              {horizonDates.slice(0, 14).map((date) => {
                const day = state.daysMap[date] || {};
                const isToday = date === today;
                const dayKcal = (['breakfast', 'lunch', 'dinner', 'snack'] as MealSlot[]).reduce((sum, s) => {
                  const r = day[s] ? recipeMap.get(day[s] as string) : undefined;
                  return sum + (r?.calories ?? 0);
                }, 0);

                return (
                  <div
                    key={date}
                    className={`rounded-2xl p-4 border space-y-3 ${
                      isToday
                        ? 'bg-[#292820] border-[#E4A88E]/50'
                        : 'bg-[#292820]/85 border-[#D9D0CB]/12'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#D9D0CB]/10">
                      <div>
                        <div className="text-sm font-semibold text-[#FAF8F6]">
                          {new Date(`${date}T12:00:00`).toLocaleDateString('en-US', { weekday: 'short' })} ·{' '}
                          {formatShortDate(date)}
                        </div>
                        {isToday && <div className="text-[11px] text-[#E4A88E] font-medium">Today</div>}
                      </div>
                      <span className="font-mono-num text-xs text-[#D9D0CB]">{dayKcal} kcal</span>
                    </div>

                    <div className="space-y-2">
                      {(['breakfast', 'lunch', 'dinner', 'snack'] as MealSlot[]).map((slot) => {
                        const r = day[slot] ? recipeMap.get(day[slot] as string) : undefined;
                        return (
                          <div key={slot} className="flex items-center justify-between gap-2 text-xs">
                            <button
                              type="button"
                              onClick={() => setSlotPicker({ date, slot })}
                              className="flex-1 text-left p-2 rounded-lg bg-black/20 hover:bg-black/35 transition min-w-0"
                            >
                              <div className="text-[11px] capitalize text-[#D9D0CB]/60">{slot}</div>
                              <div className="font-medium text-[#FAF8F6] truncate mt-0.5">
                                {r ? r.title : '+ Assign meal'}
                              </div>
                            </button>
                            {r && (
                              <button
                                type="button"
                                aria-label="Clear slot"
                                onClick={() => assignRecipeToSlot(date, slot, null)}
                                className="p-1.5 text-[#D9D0CB]/50 hover:text-white"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* RECIPE LIBRARY */}
        {tab === 'recipes' && (
          <div className="space-y-6">
            {/* AI Recipe Generator + Filter Bar */}
            <div className="rounded-2xl bg-[#292820] border border-[#D9D0CB]/15 p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-1.5">
                {['All', 'Favorites', 'Breakfast', 'Lunch', 'Dinner', 'Snack'].map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategoryFilter(cat)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                      categoryFilter === cat
                        ? 'bg-[#B86B4B] text-white'
                        : 'bg-black/20 text-[#D9D0CB] hover:text-white'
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
                placeholder="Search recipes..."
                className="px-3.5 py-2 rounded-lg bg-black/25 border border-[#D9D0CB]/15 text-xs text-[#FAF8F6] placeholder:text-[#D9D0CB]/50 w-full lg:w-64"
              />
            </div>

            {/* AI Meal Architect */}
            <div className="rounded-2xl bg-[#292820] border border-[#E4A88E]/25 p-5 space-y-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#E4A88E]">
                <Sparkles className="w-4 h-4" />
                <span>AI Recipe Architect</span>
              </div>
              <div className="flex flex-wrap gap-2">
                <select
                  value={aiSlot}
                  onChange={(e) => setAiSlot(e.target.value as MealRecipe['category'])}
                  className="px-3 py-2 rounded-lg bg-black/25 border border-[#D9D0CB]/15 text-xs text-[#FAF8F6]"
                >
                  <option value="Breakfast">Breakfast</option>
                  <option value="Lunch">Lunch</option>
                  <option value="Dinner">Dinner</option>
                  <option value="Snack">Snack</option>
                </select>
                <input
                  type="text"
                  value={aiCraving}
                  onChange={(e) => setAiCraving(e.target.value)}
                  placeholder="Describe craving, dietary note, or ingredients on hand..."
                  className="flex-1 min-w-[220px] px-3 py-2 rounded-lg bg-black/25 border border-[#D9D0CB]/15 text-xs text-[#FAF8F6]"
                />
                <button
                  type="button"
                  disabled={aiLoading}
                  onClick={handleGenerateAiMeal}
                  className="px-4 py-2 rounded-lg bg-[#B86B4B] text-white text-xs font-semibold hover:brightness-110 disabled:opacity-50 whitespace-nowrap shrink-0"
                >
                  {aiLoading ? 'Creating...' : 'Create AI Recipe'}
                </button>
              </div>
              {aiError && <p className="text-xs text-rose-300">{aiError}</p>}
            </div>

            {/* Custom Recipe Form */}
            {showCustomForm && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!customTitle.trim()) return;
                  const parts = customIngredientLine.split(',').map((s) => s.trim());
                  const rec: MealRecipe = {
                    id: `rec-cust-${Date.now()}`,
                    title: customTitle.trim(),
                    category: customCategory,
                    description: 'Custom household recipe added to Maloxie Meal Planner.',
                    image: '/assets/aistudio/recipe_chicken_skillet_1795692436877_79e27fc0.jpg',
                    prepMinutes: 10,
                    cookMinutes: 20,
                    servings: 2,
                    calories: Number(customCalories) || 500,
                    protein: Number(customProtein) || 35,
                    carbs: Number(customCarbs) || 45,
                    fat: Number(customFat) || 18,
                    batchFriendly: true,
                    ingredients: [
                      {
                        name: parts[0] || 'Main ingredient',
                        qty: 300,
                        unit: 'g',
                        aisle: (parts[2] as RecipeIngredient['aisle']) || 'Protein',
                        estimatedUsd: 4.5,
                      },
                    ],
                    steps: ['Prepare and season ingredients, cook through, and serve warm.'],
                  };
                  onChange({ ...state, customRecipes: [rec, ...state.customRecipes] });
                  setCustomTitle('');
                  setShowCustomForm(false);
                }}
                className="rounded-2xl bg-[#292820] border border-[#D9D0CB]/20 p-5 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-semibold">Add Custom Meal</h3>
                  <button type="button" onClick={() => setShowCustomForm(false)} className="text-[#D9D0CB]">
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5">
                  <input
                    type="text"
                    value={customTitle}
                    onChange={(e) => setCustomTitle(e.target.value)}
                    placeholder="Meal title..."
                    className="sm:col-span-2 px-3 py-2 rounded-lg bg-black/25 border border-[#D9D0CB]/15 text-xs"
                  />
                  <select
                    value={customCategory}
                    onChange={(e) => setCustomCategory(e.target.value as MealRecipe['category'])}
                    className="px-3 py-2 rounded-lg bg-black/25 border border-[#D9D0CB]/15 text-xs"
                  >
                    <option value="Breakfast">Breakfast</option>
                    <option value="Lunch">Lunch</option>
                    <option value="Dinner">Dinner</option>
                    <option value="Snack">Snack</option>
                  </select>
                  <input
                    type="number"
                    value={customCalories}
                    onChange={(e) => setCustomCalories(e.target.value)}
                    placeholder="kcal"
                    className="px-3 py-2 rounded-lg bg-black/25 border border-[#D9D0CB]/15 text-xs font-mono-num"
                  />
                  <input
                    type="number"
                    value={customProtein}
                    onChange={(e) => setCustomProtein(e.target.value)}
                    placeholder="Protein g"
                    className="px-3 py-2 rounded-lg bg-black/25 border border-[#D9D0CB]/15 text-xs font-mono-num"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-lg bg-[#B86B4B] text-white text-xs font-semibold"
                  >
                    Save Recipe
                  </button>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <input
                    type="number"
                    value={customCarbs}
                    onChange={(e) => setCustomCarbs(e.target.value)}
                    placeholder="Carbs g"
                    className="px-3 py-2 rounded-lg bg-black/25 border border-[#D9D0CB]/15 text-xs font-mono-num"
                  />
                  <input
                    type="number"
                    value={customFat}
                    onChange={(e) => setCustomFat(e.target.value)}
                    placeholder="Fat g"
                    className="px-3 py-2 rounded-lg bg-black/25 border border-[#D9D0CB]/15 text-xs font-mono-num"
                  />
                  <input
                    type="text"
                    value={customIngredientLine}
                    onChange={(e) => setCustomIngredientLine(e.target.value)}
                    placeholder="Key ingredient, qty, aisle"
                    className="col-span-2 px-3 py-2 rounded-lg bg-black/25 border border-[#D9D0CB]/15 text-xs"
                  />
                </div>
              </form>
            )}

            {/* Recipe Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
              {filteredRecipes.map((rec) => {
                const isFav = state.favoriteIds.includes(rec.id);
                return (
                  <article
                    key={rec.id}
                    className="rounded-2xl bg-[#292820] border border-[#D9D0CB]/15 overflow-hidden flex flex-col"
                  >
                    <div className="relative h-44 bg-[#1c1b15]">
                      <img
                        src={rec.image}
                        alt={rec.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />
                      <button
                        type="button"
                        aria-label="Favorite recipe"
                        onClick={() =>
                          onChange({
                            ...state,
                            favoriteIds: isFav
                              ? state.favoriteIds.filter((id) => id !== rec.id)
                              : [...state.favoriteIds, rec.id],
                          })
                        }
                        className="absolute top-3 right-3 w-8 h-8 rounded-full bg-black/50 flex items-center justify-center text-white hover:bg-black/75 transition"
                      >
                        <Heart className={`w-4 h-4 ${isFav ? 'fill-[#E4A88E] text-[#E4A88E]' : ''}`} />
                      </button>
                      <div className="absolute bottom-3 left-4 right-4">
                        <div className="text-[11px] text-[#E4A88E] font-medium">
                          {rec.category} · {rec.prepMinutes + rec.cookMinutes}m
                        </div>
                        <h3 className="text-base font-semibold text-white leading-snug">{rec.title}</h3>
                      </div>
                    </div>

                    <div className="p-4 flex-1 flex flex-col justify-between gap-4">
                      <p className="text-xs text-[#D9D0CB]/80 leading-relaxed">{rec.description}</p>
                      <div className="flex items-center justify-between gap-2 pt-3 border-t border-[#D9D0CB]/10 text-xs">
                        <div className="font-mono-num text-[#FAF8F6]">
                          {rec.calories} kcal · {rec.protein}g P
                        </div>
                        <button
                          type="button"
                          onClick={() => setSelectedRecipe(rec)}
                          className="px-3 py-1.5 rounded-lg bg-[#B86B4B]/20 border border-[#E4A88E]/35 text-[#E4A88E] font-semibold hover:bg-[#B86B4B] hover:text-white transition whitespace-nowrap shrink-0"
                        >
                          View &amp; Schedule
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        )}

        {/* SMART GROCERY LIST */}
        {tab === 'groceries' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <section className="lg:col-span-8 rounded-2xl bg-[#292820] border border-[#D9D0CB]/15 p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <ShoppingBasket className="w-5 h-5 text-[#E4A88E]" />
                  <h2 className="text-lg font-semibold">
                    Aggregated List ({state.planningHorizonWeeks} wk · {state.householdMultiplier}x)
                  </h2>
                </div>
                <span className="font-mono-num text-sm font-semibold text-[#E4A88E]">
                  Est. Total: {formatMoney(totalEstimatedCostUsd)}
                </span>
              </div>

              <div className="divide-y divide-[#D9D0CB]/10">
                {groceryAgg.map((item) => {
                  const checked = state.checkedKeys.includes(item.key);
                  const have = state.alreadyHaveKeys.includes(item.key);
                  return (
                    <div key={item.key} className="py-2.5 flex items-center justify-between gap-3 text-sm">
                      <button
                        type="button"
                        onClick={() =>
                          onChange({
                            ...state,
                            checkedKeys: checked
                              ? state.checkedKeys.filter((k) => k !== item.key)
                              : [...state.checkedKeys, item.key],
                          })
                        }
                        className="flex items-center gap-3 text-left min-w-0 flex-1"
                      >
                        <span
                          className={`w-5 h-5 rounded border flex items-center justify-center shrink-0 ${
                            checked ? 'bg-[#B86B4B] border-[#B86B4B] text-white' : 'border-[#D9D0CB]/30'
                          }`}
                        >
                          {checked && <Check className="w-3.5 h-3.5" />}
                        </span>
                        <div className="min-w-0">
                          <div className={`truncate ${checked || have ? 'line-through text-[#D9D0CB]/45' : ''}`}>
                            {item.name}
                          </div>
                          <div className="text-xs text-[#D9D0CB]/60">
                            {item.aisle} ·{' '}
                            <span className="font-mono-num">
                              {Math.round(item.qty)} {item.unit}
                            </span>
                          </div>
                        </div>
                      </button>

                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-mono-num text-xs text-[#D9D0CB]">
                          {have ? 'In pantry' : formatMoney(item.estimatedUsd)}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            onChange({
                              ...state,
                              alreadyHaveKeys: have
                                ? state.alreadyHaveKeys.filter((k) => k !== item.key)
                                : [...state.alreadyHaveKeys, item.key],
                            })
                          }
                          className={`px-2.5 py-1 rounded text-[11px] font-medium transition ${
                            have
                              ? 'bg-emerald-500/20 text-emerald-300'
                              : 'bg-black/25 text-[#D9D0CB]/75 hover:text-white'
                          }`}
                        >
                          {have ? 'Have' : 'Pantry?'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            <section className="lg:col-span-4 rounded-2xl bg-[#292820] border border-[#D9D0CB]/15 p-5 space-y-4">
              <h2 className="text-lg font-semibold">Extra Household Items</h2>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!manualName.trim()) return;
                  onChange({
                    ...state,
                    manualItems: [
                      ...state.manualItems,
                      {
                        id: `man-${Date.now()}`,
                        name: manualName.trim(),
                        qty: manualQty.trim() || '1',
                        aisle: 'Pantry',
                        checked: false,
                        estimatedUsd: Number(manualPrice) || 0,
                      },
                    ],
                  });
                  setManualName('');
                }}
                className="space-y-2"
              >
                <input
                  type="text"
                  value={manualName}
                  onChange={(e) => setManualName(e.target.value)}
                  placeholder="Coffee beans, paper towels..."
                  className="w-full px-3 py-2 rounded-lg bg-black/25 border border-[#D9D0CB]/15 text-xs"
                />
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={manualQty}
                    onChange={(e) => setManualQty(e.target.value)}
                    placeholder="Qty"
                    className="flex-1 px-3 py-2 rounded-lg bg-black/25 border border-[#D9D0CB]/15 text-xs"
                  />
                  <input
                    type="number"
                    step="0.5"
                    value={manualPrice}
                    onChange={(e) => setManualPrice(e.target.value)}
                    placeholder="USD"
                    className="w-20 px-2.5 py-2 rounded-lg bg-black/25 border border-[#D9D0CB]/15 text-xs font-mono-num"
                  />
                  <button
                    type="submit"
                    className="px-3.5 py-2 rounded-lg bg-[#B86B4B] text-white text-xs font-semibold shrink-0"
                  >
                    Add
                  </button>
                </div>
              </form>

              <div className="divide-y divide-[#D9D0CB]/10">
                {state.manualItems.map((m) => (
                  <div key={m.id} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                    <button
                      type="button"
                      onClick={() =>
                        onChange({
                          ...state,
                          manualItems: state.manualItems.map((item) =>
                            item.id === m.id ? { ...item, checked: !item.checked } : item,
                          ),
                        })
                      }
                      className={`text-left ${m.checked ? 'line-through text-[#D9D0CB]/45' : ''}`}
                    >
                      {m.name} ({m.qty})
                    </button>
                    <div className="flex items-center gap-2">
                      <span className="font-mono-num">{formatMoney(m.estimatedUsd)}</span>
                      <button
                        type="button"
                        onClick={() =>
                          onChange({
                            ...state,
                            manualItems: state.manualItems.filter((item) => item.id !== m.id),
                          })
                        }
                        className="text-[#D9D0CB]/50 hover:text-rose-300"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}

        {/* NUTRITION & PREP */}
        {tab === 'nutrition' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <section className="lg:col-span-6 rounded-2xl bg-[#292820] border border-[#D9D0CB]/15 p-5 space-y-4">
              <h2 className="text-lg font-semibold">Today’s Macros vs Daily Targets</h2>
              {(
                [
                  ['Calories', todayMacros.calories, state.targets.calories, 'kcal', '#E4A88E'],
                  ['Protein', todayMacros.protein, state.targets.protein, 'g', '#34d399'],
                  ['Carbs', todayMacros.carbs, state.targets.carbs, 'g', '#60a5fa'],
                  ['Fat', todayMacros.fat, state.targets.fat, 'g', '#fbbf24'],
                ] as const
              ).map(([label, val, target, unit, barColor]) => {
                const pct = Math.min(100, Math.round((val / Math.max(1, target)) * 100));
                return (
                  <div key={label} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-[#FAF8F6]">{label}</span>
                      <span className="font-mono-num text-[#D9D0CB]">
                        {val} / {target} {unit} ({pct}%)
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-black/35 overflow-hidden">
                      <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, backgroundColor: barColor }} />
                    </div>
                  </div>
                );
              })}

              <div className="pt-3 border-t border-[#D9D0CB]/10 grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {(
                  [
                    ['calories', 'Target kcal'],
                    ['protein', 'Protein g'],
                    ['carbs', 'Carbs g'],
                    ['fat', 'Fat g'],
                  ] as const
                ).map(([key, label]) => (
                  <label key={key} className="text-[11px] text-[#D9D0CB]/75 space-y-1 block">
                    <span>{label}</span>
                    <input
                      type="number"
                      value={state.targets[key]}
                      onChange={(e) =>
                        onChange({
                          ...state,
                          targets: { ...state.targets, [key]: Number(e.target.value) || 0 },
                        })
                      }
                      className="w-full px-2.5 py-1.5 rounded-lg bg-black/25 border border-[#D9D0CB]/15 font-mono-num text-xs text-[#FAF8F6]"
                    />
                  </label>
                ))}
              </div>
            </section>

            <section className="lg:col-span-6 rounded-2xl bg-[#292820] border border-[#D9D0CB]/15 p-5 space-y-4">
              <div className="flex items-center gap-2">
                <ChefHat className="w-5 h-5 text-[#E4A88E]" />
                <h2 className="text-lg font-semibold">Sunday Meal Prep Studio</h2>
              </div>
              <div className="space-y-2.5">
                {PREP_STEPS.map((step) => {
                  const done = state.completedPrepTaskIds.includes(step.id);
                  return (
                    <button
                      key={step.id}
                      type="button"
                      onClick={() =>
                        onChange({
                          ...state,
                          completedPrepTaskIds: done
                            ? state.completedPrepTaskIds.filter((id) => id !== step.id)
                            : [...state.completedPrepTaskIds, step.id],
                        })
                      }
                      className="w-full p-3.5 rounded-xl bg-black/20 border border-[#D9D0CB]/10 flex items-center justify-between gap-3 text-left"
                    >
                      <div className="flex items-center gap-3">
                        <span
                          className={`w-5 h-5 rounded border flex items-center justify-center shrink-0 ${
                            done ? 'bg-[#B86B4B] border-[#B86B4B] text-white' : 'border-[#D9D0CB]/30'
                          }`}
                        >
                          {done && <Check className="w-3.5 h-3.5" />}
                        </span>
                        <span className={`text-sm ${done ? 'line-through text-[#D9D0CB]/45' : 'text-[#FAF8F6]'}`}>
                          {step.title}
                        </span>
                      </div>
                      <span className="font-mono-num text-xs text-[#E4A88E] shrink-0">{step.mins}m</span>
                    </button>
                  );
                })}
              </div>
            </section>
          </div>
        )}
      </div>

      {/* Slot Picker Modal */}
      {slotPicker && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="max-w-lg w-full rounded-2xl bg-[#292820] border border-[#D9D0CB]/20 p-5 space-y-4 max-h-[80vh] flex flex-col">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold capitalize">
                Assign {slotPicker.slot} · {formatShortDate(slotPicker.date)}
              </h3>
              <button type="button" onClick={() => setSlotPicker(null)}>
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="overflow-y-auto space-y-2 pr-1">
              {allRecipes.map((rec) => (
                <button
                  key={rec.id}
                  type="button"
                  onClick={() => assignRecipeToSlot(slotPicker.date, slotPicker.slot, rec.id)}
                  className="w-full p-2.5 rounded-xl bg-black/25 hover:bg-black/45 flex items-center gap-3 text-left transition"
                >
                  <img
                    src={rec.image}
                    alt={rec.title}
                    referrerPolicy="no-referrer"
                    className="w-12 h-12 rounded-lg object-cover shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-medium text-[#FAF8F6] truncate">{rec.title}</div>
                    <div className="text-xs text-[#D9D0CB]/70 font-mono-num">
                      {rec.calories} kcal · {rec.protein}g P · {rec.category}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Recipe Detail Modal */}
      {selectedRecipe && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="max-w-xl w-full rounded-2xl bg-[#292820] border border-[#D9D0CB]/20 overflow-hidden max-h-[85vh] flex flex-col">
            <div className="relative h-48 shrink-0">
              <img
                src={selectedRecipe.image}
                alt={selectedRecipe.title}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent" />
              <button
                type="button"
                onClick={() => setSelectedRecipe(null)}
                className="absolute top-3 right-3 w-8 h-8 rounded-full bg-black/60 text-white flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
              <div className="absolute bottom-3 left-5 right-5">
                <div className="text-xs text-[#E4A88E]">
                  {selectedRecipe.category} · {selectedRecipe.servings} servings ·{' '}
                  {selectedRecipe.prepMinutes + selectedRecipe.cookMinutes}m
                </div>
                <h3 className="text-xl font-bold text-white">{selectedRecipe.title}</h3>
              </div>
            </div>

            <div className="p-5 overflow-y-auto space-y-4 text-sm">
              <div className="grid grid-cols-4 gap-2 p-3 rounded-xl bg-black/25 font-mono-num text-center text-xs">
                <div>
                  <div className="text-[#D9D0CB]/60">Calories</div>
                  <div className="font-semibold text-base">{selectedRecipe.calories}</div>
                </div>
                <div>
                  <div className="text-[#D9D0CB]/60">Protein</div>
                  <div className="font-semibold text-base">{selectedRecipe.protein}g</div>
                </div>
                <div>
                  <div className="text-[#D9D0CB]/60">Carbs</div>
                  <div className="font-semibold text-base">{selectedRecipe.carbs}g</div>
                </div>
                <div>
                  <div className="text-[#D9D0CB]/60">Fat</div>
                  <div className="font-semibold text-base">{selectedRecipe.fat}g</div>
                </div>
              </div>

              <div>
                <h4 className="font-semibold text-[#E4A88E] mb-2 text-xs uppercase tracking-wide">Ingredients</h4>
                <ul className="space-y-1 text-xs text-[#D9D0CB]">
                  {selectedRecipe.ingredients.map((ing, i) => (
                    <li key={i} className="flex justify-between">
                      <span>{ing.name}</span>
                      <span className="font-mono-num">
                        {ing.qty} {ing.unit}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <h4 className="font-semibold text-[#E4A88E] mb-2 text-xs uppercase tracking-wide">Method</h4>
                <ol className="space-y-1.5 text-xs text-[#FAF8F6]/90 list-decimal list-inside">
                  {selectedRecipe.steps.map((s, i) => (
                    <li key={i}>{s}</li>
                  ))}
                </ol>
              </div>

              <div className="pt-2 flex flex-wrap gap-2">
                {(['breakfast', 'lunch', 'dinner', 'snack'] as MealSlot[]).map((slot) => (
                  <button
                    key={slot}
                    type="button"
                    onClick={() => {
                      assignRecipeToSlot(today, slot, selectedRecipe.id);
                      setSelectedRecipe(null);
                      setTab('calendar');
                    }}
                    className="px-3 py-1.5 rounded-lg bg-[#B86B4B] text-white text-xs font-semibold capitalize"
                  >
                    + Today {slot}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
