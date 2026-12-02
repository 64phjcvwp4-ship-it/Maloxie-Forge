import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Archive,
  Check,
  ChefHat,
  Clock,
  Flame,
  Heart,
  Lightbulb,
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
import { ForgeButton, ForgeIconButton } from './ForgeButton';
import AnimatedContent from '@/components/AnimatedContent';

interface MealPlannerViewProps {
  state: MealPlannerState;
  onChange: (next: MealPlannerState) => void;
  onOpenMaloxieAi?: () => void;
}

type MealTab = 'calendar' | 'recipes' | 'groceries' | 'nutrition';

const PREP_STEPS = [
  { id: 'prep-1', title: 'Wash & chop bell peppers, broccoli, and greens', mins: 15 },
  { id: 'prep-2', title: 'Cook 2 batches of quinoa & basmati rice', mins: 20 },
  { id: 'prep-3', title: 'Portion chicken & salmon marinades into glass containers', mins: 12 },
  { id: 'prep-4', title: 'Pre-portion overnight oats & chia jars for 3 mornings', mins: 10 },
];

export function MealPlannerView({ state, onChange, onOpenMaloxieAi }: MealPlannerViewProps) {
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
  const [customPrepMinutes, setCustomPrepMinutes] = useState('10');
  const [customCookMinutes, setCustomCookMinutes] = useState('20');
  const [customServings, setCustomServings] = useState('2');
  const [customIngredientLine, setCustomIngredientLine] = useState('Chicken breast, 300g, Protein');
  const [customPrepNotes, setCustomPrepNotes] = useState('');
  const [customStepsText, setCustomStepsText] = useState('');

  useEffect(() => {
    if (!selectedRecipe && !slotPicker) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (selectedRecipe) setSelectedRecipe(null);
        else if (slotPicker) setSlotPicker(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedRecipe, slotPicker]);

  // Manual Grocery Input
  const [manualName, setManualName] = useState('');
  const [manualQty, setManualQty] = useState('1 unit');
  const [manualPrice, setManualPrice] = useState('4.50');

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

  return (
    <div data-theme="light" className="h-full overflow-y-auto overflow-x-hidden bg-transparent text-[#1E261B]">
      <AnimatedContent
        trigger="mount"
        distance={16}
        duration={0.45}
        stagger={0.05}
        scale={0.99}
        className="max-w-6xl mx-auto px-5 py-7 sm:px-8 sm:py-9 space-y-7"
      >
        {/* Culinary Glass Header */}
        <header className="rounded-3xl glass-board-meals p-6 sm:p-7 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-medium text-[#A84A28]">
              <Utensils className="w-4 h-4" />
              <span>Maloxie Meal Planner</span>
              <span aria-hidden="true">·</span>
              <span>{state.planningHorizonWeeks}-Week Horizon</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#1E261B]">
              Kitchen &amp; Macro Studio
            </h1>
            <p className="text-sm text-[#525E4C] max-w-xl">
              Multi-week meal calendar, visual recipe collection, auto-scaled grocery list, and Sunday prep workflow.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="glass-lift px-4 py-2.5 rounded-2xl bg-[#FAFBF7]/65 border border-white/75 backdrop-blur-md text-xs shadow-xs">
              <div className="text-[#525E4C]">Today Planned</div>
              <div className="font-mono-num font-semibold text-base text-[#1E261B]">
                {todayMacros.calories} / {state.targets.calories} kcal
              </div>
            </div>
            <div className="glass-lift px-4 py-2.5 rounded-2xl glass-board-meals-accent text-xs text-white">
              <div className="text-orange-100/85">Est. Grocery</div>
              <div className="font-mono-num font-semibold text-base text-white">
                {formatMoney(totalEstimatedCostUsd)}
              </div>
            </div>
            <ForgeButton
              size="md"
              tint="#A84A28"
              opacity={0.92}
              onClick={() => {
                setTab('recipes');
                setShowCustomForm(true);
              }}
              className="text-white text-xs font-semibold whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Custom Meal
            </ForgeButton>
            {onOpenMaloxieAi && (
              <ForgeButton
                size="md"
                tint="#09090b"
                opacity={0.92}
                onClick={onOpenMaloxieAi}
                className="text-white text-xs font-semibold whitespace-nowrap shrink-0"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Maloxie AI
              </ForgeButton>
            )}
          </div>
        </header>

        {/* Sub-nav & Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1 p-1.5 rounded-2xl glass-board-meals">
            {(
              [
                ['calendar', 'Meal Calendar'],
                ['recipes', 'Recipe Library'],
                ['groceries', 'Smart Grocery List'],
                ['nutrition', 'Nutrition & Prep'],
              ] as const
            ).map(([id, label]) => (
              <ForgeButton
                key={id}
                size="sm"
                radius={12}
                tint={tab === id ? '#A84A28' : '#E9EFE0'}
                opacity={tab === id ? 0.92 : 0.45}
                onClick={() => setTab(id)}
                className={`text-xs font-semibold whitespace-nowrap shrink-0 ${
                  tab === id ? 'text-white' : 'text-[#525E4C] hover:text-[#1E261B]'
                }`}
              >
                {label}
              </ForgeButton>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FAFBF7]/70 backdrop-blur-md border border-white/75">
              <span className="text-[#525E4C]">Horizon</span>
              <select
                value={state.planningHorizonWeeks}
                onChange={(e) => onChange({ ...state, planningHorizonWeeks: Number(e.target.value) })}
                className="bg-transparent font-mono-num font-semibold text-[#1E261B] focus:outline-none"
              >
                <option value={1} className="bg-[#FAFBF7]">1 wk</option>
                <option value={2} className="bg-[#FAFBF7]">2 wks</option>
                <option value={3} className="bg-[#FAFBF7]">3 wks</option>
                <option value={4} className="bg-[#FAFBF7]">4 wks</option>
              </select>
            </label>
            <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FAFBF7]/70 backdrop-blur-md border border-white/75">
              <span className="text-[#525E4C]">Servings</span>
              <select
                value={state.householdMultiplier}
                onChange={(e) => onChange({ ...state, householdMultiplier: Number(e.target.value) })}
                className="bg-transparent font-mono-num font-semibold text-[#1E261B] focus:outline-none"
              >
                <option value={1} className="bg-[#FAFBF7]">1x</option>
                <option value={2} className="bg-[#FAFBF7]">2x</option>
                <option value={3} className="bg-[#FAFBF7]">3x</option>
                <option value={4} className="bg-[#FAFBF7]">4x</option>
              </select>
            </label>
            <select
              value={state.currencyCode}
              onChange={(e) =>
                onChange({ ...state, currencyCode: e.target.value as MealPlannerState['currencyCode'] })
              }
              className="px-3 py-1.5 rounded-xl bg-[#FAFBF7]/70 backdrop-blur-md border border-white/75 font-mono-num font-semibold text-[#1E261B]"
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
                    className={`rounded-3xl glass-board-meals glass-lift p-4 space-y-3 ${
                      isToday ? 'ring-2 ring-[#A84A28]/55' : ''
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#D6DEC9]">
                      <div>
                        <div className="text-sm font-semibold text-[#1E261B]">
                          {new Date(`${date}T12:00:00`).toLocaleDateString('en-US', { weekday: 'short' })} ·{' '}
                          {formatShortDate(date)}
                        </div>
                        {isToday && <div className="text-[11px] text-[#A84A28] font-medium">Today</div>}
                      </div>
                      <span className="font-mono-num text-xs text-[#525E4C]">{dayKcal} kcal</span>
                    </div>

                    <div className="space-y-2">
                      {(['breakfast', 'lunch', 'dinner', 'snack'] as MealSlot[]).map((slot) => {
                        const r = day[slot] ? recipeMap.get(day[slot] as string) : undefined;
                        return (
                          <div key={slot} className="flex items-center justify-between gap-2 text-xs">
                            <button
                              type="button"
                              onClick={() => setSlotPicker({ date, slot })}
                              className="flex-1 text-left p-2 rounded-lg bg-[#E9EFE0]/65 hover:bg-[#E9EFE0] border border-[#CFD8C0] transition min-w-0"
                            >
                              <div className="text-[11px] capitalize text-[#525E4C]">{slot}</div>
                              <div className="font-medium text-[#1E261B] truncate mt-0.5">
                                {r ? r.title : '+ Assign meal'}
                              </div>
                            </button>
                            {r && (
                              <button
                                type="button"
                                aria-label="Clear slot"
                                onClick={() => assignRecipeToSlot(date, slot, null)}
                                className="p-1.5 text-[#525E4C] hover:text-[#1E261B]"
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
            {/* Filter Bar */}
            <div className="rounded-3xl glass-board-meals p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-1.5">
                {['All', 'Favorites', 'Breakfast', 'Lunch', 'Dinner', 'Snack'].map((cat) => (
                  <ForgeButton
                    key={cat}
                    size="xs"
                    radius={12}
                    tint={categoryFilter === cat ? '#A84A28' : '#E9EFE0'}
                    opacity={categoryFilter === cat ? 0.92 : 0.72}
                    onClick={() => setCategoryFilter(cat)}
                    className={`text-xs font-semibold ${
                      categoryFilter === cat ? 'text-white' : 'text-[#525E4C] hover:text-[#1E261B]'
                    }`}
                  >
                    {cat}
                  </ForgeButton>
                ))}
              </div>
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search recipes..."
                className="px-3.5 py-2 rounded-lg bg-[#E9EFE0]/65 border border-[#CFD8C0] text-xs text-[#1E261B] placeholder:text-[#525E4C]/70 w-full lg:w-64"
              />
            </div>

            {/* Custom Recipe Form */}
            {showCustomForm && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!customTitle.trim()) return;
                  const parts = customIngredientLine.split(',').map((s) => s.trim());
                  const parsedSteps = customStepsText
                    .split('\n')
                    .map((line) => line.replace(/^\d+[\).\-\s]+/, '').trim())
                    .filter(Boolean);
                  const rec: MealRecipe = {
                    id: `rec-cust-${Date.now()}`,
                    title: customTitle.trim(),
                    category: customCategory,
                    description: 'Custom household recipe added to Maloxie Meal Planner.',
                    image: '/assets/aistudio/recipe_chicken_skillet_1795692436877_79e27fc0.jpg',
                    prepMinutes: Math.max(0, Number(customPrepMinutes) || 10),
                    cookMinutes: Math.max(0, Number(customCookMinutes) || 20),
                    servings: Math.max(1, Number(customServings) || 2),
                    calories: Number(customCalories) || 500,
                    protein: Number(customProtein) || 35,
                    carbs: Number(customCarbs) || 45,
                    fat: Number(customFat) || 18,
                    batchFriendly: true,
                    difficulty: 'Easy',
                    prepNotes: customPrepNotes.trim() || undefined,
                    ingredients: [
                      {
                        name: parts[0] || 'Main ingredient',
                        qty: 300,
                        unit: 'g',
                        aisle: (parts[2] as RecipeIngredient['aisle']) || 'Protein',
                        estimatedUsd: 4.5,
                      },
                    ],
                    steps:
                      parsedSteps.length > 0
                        ? parsedSteps
                        : [
                            `Prep and portion ${parts[0] || 'your main ingredients'} evenly so everything cooks at the same rate.`,
                            'Cook over medium heat with seasoning until browned and cooked through, stirring occasionally for even heat.',
                            'Rest briefly for 2–3 minutes off the heat, adjust seasoning to taste, and plate warm.',
                          ],
                  };
                  onChange({ ...state, customRecipes: [rec, ...state.customRecipes] });
                  setCustomTitle('');
                  setCustomPrepNotes('');
                  setCustomStepsText('');
                  setShowCustomForm(false);
                }}
                className="rounded-3xl glass-board-meals p-5 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-semibold text-[#1E261B]">Add Custom Meal</h3>
                  <ForgeIconButton
                    iconSize="sm"
                    tint="#E9EFE0"
                    opacity={0.8}
                    aria-label="Close custom recipe form"
                    onClick={() => setShowCustomForm(false)}
                    className="text-[#525E4C] hover:text-[#1E261B]"
                  >
                    <X className="w-4 h-4" />
                  </ForgeIconButton>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5">
                  <input
                    type="text"
                    value={customTitle}
                    onChange={(e) => setCustomTitle(e.target.value)}
                    placeholder="Meal title..."
                    className="sm:col-span-2 min-w-0 px-3 py-2 rounded-lg bg-[#E9EFE0]/65 border border-[#CFD8C0] text-xs text-[#1E261B]"
                  />
                  <select
                    value={customCategory}
                    onChange={(e) => setCustomCategory(e.target.value as MealRecipe['category'])}
                    className="min-w-0 px-3 py-2 rounded-lg bg-[#E9EFE0]/65 border border-[#CFD8C0] text-xs text-[#1E261B]"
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
                    className="min-w-0 px-3 py-2 rounded-lg bg-[#E9EFE0]/65 border border-[#CFD8C0] text-xs font-mono-num text-[#1E261B]"
                  />
                  <input
                    type="number"
                    value={customProtein}
                    onChange={(e) => setCustomProtein(e.target.value)}
                    placeholder="Protein g"
                    className="min-w-0 px-3 py-2 rounded-lg bg-[#E9EFE0]/65 border border-[#CFD8C0] text-xs font-mono-num text-[#1E261B]"
                  />
                  <ForgeButton
                    type="submit"
                    size="sm"
                    tint="#A84A28"
                    opacity={0.92}
                    className="text-white text-xs font-semibold"
                  >
                    Save Recipe
                  </ForgeButton>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                  <input
                    type="number"
                    value={customCarbs}
                    onChange={(e) => setCustomCarbs(e.target.value)}
                    placeholder="Carbs g"
                    className="min-w-0 px-3 py-2 rounded-lg bg-[#E9EFE0]/65 border border-[#CFD8C0] text-xs font-mono-num text-[#1E261B]"
                  />
                  <input
                    type="number"
                    value={customFat}
                    onChange={(e) => setCustomFat(e.target.value)}
                    placeholder="Fat g"
                    className="min-w-0 px-3 py-2 rounded-lg bg-[#E9EFE0]/65 border border-[#CFD8C0] text-xs font-mono-num text-[#1E261B]"
                  />
                  <input
                    type="number"
                    min="0"
                    value={customPrepMinutes}
                    onChange={(e) => setCustomPrepMinutes(e.target.value)}
                    placeholder="Prep min"
                    className="min-w-0 px-3 py-2 rounded-lg bg-[#E9EFE0]/65 border border-[#CFD8C0] text-xs font-mono-num text-[#1E261B]"
                  />
                  <input
                    type="number"
                    min="0"
                    value={customCookMinutes}
                    onChange={(e) => setCustomCookMinutes(e.target.value)}
                    placeholder="Cook min"
                    className="min-w-0 px-3 py-2 rounded-lg bg-[#E9EFE0]/65 border border-[#CFD8C0] text-xs font-mono-num text-[#1E261B]"
                  />
                  <input
                    type="number"
                    min="1"
                    value={customServings}
                    onChange={(e) => setCustomServings(e.target.value)}
                    placeholder="Servings"
                    className="min-w-0 px-3 py-2 rounded-lg bg-[#E9EFE0]/65 border border-[#CFD8C0] text-xs font-mono-num text-[#1E261B]"
                  />
                  <input
                    type="text"
                    value={customIngredientLine}
                    onChange={(e) => setCustomIngredientLine(e.target.value)}
                    placeholder="Key ingredient, qty, aisle"
                    className="col-span-2 sm:col-span-3 lg:col-span-1 min-w-0 px-3 py-2 rounded-lg bg-[#E9EFE0]/65 border border-[#CFD8C0] text-xs text-[#1E261B]"
                  />
                </div>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    value={customPrepNotes}
                    onChange={(e) => setCustomPrepNotes(e.target.value)}
                    placeholder="Prep ahead / mise en place note (optional)..."
                    className="min-w-0 px-3 py-2 rounded-lg bg-[#E9EFE0]/65 border border-[#CFD8C0] text-xs text-[#1E261B]"
                  />
                  <textarea
                    rows={2}
                    value={customStepsText}
                    onChange={(e) => setCustomStepsText(e.target.value)}
                    placeholder="Step-by-step cooking instructions (one step per line, optional)..."
                    className="min-w-0 px-3 py-2 rounded-lg bg-[#E9EFE0]/65 border border-[#CFD8C0] text-xs text-[#1E261B] resize-y"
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
                    className="rounded-3xl glass-board-meals glass-lift overflow-hidden flex flex-col"
                  >
                    <div className="relative h-44 bg-[#E9EFE0]">
                      <img
                        src={rec.image}
                        alt={rec.title}
                        loading="lazy"
                        decoding="async"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />
                      <div className="absolute top-3 right-3">
                        <ForgeIconButton
                          iconSize="sm"
                          tint="#18181b"
                          opacity={0.62}
                          aria-label="Favorite recipe"
                          onClick={() =>
                            onChange({
                              ...state,
                              favoriteIds: isFav
                                ? state.favoriteIds.filter((id) => id !== rec.id)
                                : [...state.favoriteIds, rec.id],
                            })
                          }
                          className="text-white"
                        >
                          <Heart className={`w-4 h-4 ${isFav ? 'fill-[#E4A88E] text-[#E4A88E]' : ''}`} />
                        </ForgeIconButton>
                      </div>
                      <div className="absolute bottom-3 left-4 right-4">
                        <div className="text-[11px] text-[#F5CBB8] font-medium">
                          {rec.category} · {rec.prepMinutes}m prep · {rec.cookMinutes}m cook
                        </div>
                        <h3 className="text-base font-semibold text-white leading-snug">{rec.title}</h3>
                      </div>
                    </div>

                    <div className="p-4 flex-1 flex flex-col justify-between gap-4">
                      <p className="text-xs text-[#525E4C] leading-relaxed">{rec.description}</p>
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#D6DEC9] text-xs">
                        <div className="font-mono-num text-[#1E261B] font-medium">
                          {rec.calories} kcal · {rec.protein}g P · {rec.steps.length} steps
                        </div>
                        <ForgeButton
                          size="xs"
                          tint="#E9EFE0"
                          opacity={0.85}
                          onClick={() => setSelectedRecipe(rec)}
                          className="text-[#A84A28] hover:text-[#8C3B1E] text-xs font-semibold whitespace-nowrap shrink-0"
                        >
                          View Recipe
                        </ForgeButton>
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
            <section className="lg:col-span-8 min-w-0 rounded-3xl glass-board-meals p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <ShoppingBasket className="w-5 h-5 text-[#A84A28]" />
                  <h2 className="text-lg font-semibold text-[#1E261B]">
                    Aggregated List ({state.planningHorizonWeeks} wk · {state.householdMultiplier}x)
                  </h2>
                </div>
                <span className="font-mono-num text-sm font-semibold text-[#A84A28]">
                  Est. Total: {formatMoney(totalEstimatedCostUsd)}
                </span>
              </div>

              <div className="divide-y divide-[#D6DEC9]">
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
                            checked ? 'bg-[#A84A28] border-[#A84A28] text-white' : 'border-[#B8C4A8]'
                          }`}
                        >
                          {checked && <Check className="w-3.5 h-3.5" />}
                        </span>
                        <div className="min-w-0">
                          <div className={`truncate ${checked || have ? 'line-through text-[#525E4C]/55' : 'text-[#1E261B]'}`}>
                            {item.name}
                          </div>
                          <div className="text-xs text-[#525E4C]">
                            {item.aisle} ·{' '}
                            <span className="font-mono-num">
                              {Math.round(item.qty)} {item.unit}
                            </span>
                          </div>
                        </div>
                      </button>

                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-mono-num text-xs text-[#3C4637]">
                          {have ? 'In pantry' : formatMoney(item.estimatedUsd)}
                        </span>
                        <ForgeButton
                          size="xs"
                          tint={have ? '#2F5B39' : '#E9EFE0'}
                          opacity={have ? 0.9 : 0.78}
                          onClick={() =>
                            onChange({
                              ...state,
                              alreadyHaveKeys: have
                                ? state.alreadyHaveKeys.filter((k) => k !== item.key)
                                : [...state.alreadyHaveKeys, item.key],
                            })
                          }
                          className={`text-[11px] font-semibold ${
                            have ? 'text-white' : 'text-[#525E4C] hover:text-[#1E261B]'
                          }`}
                        >
                          {have ? 'Have' : 'Pantry?'}
                        </ForgeButton>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            <section className="lg:col-span-4 min-w-0 rounded-3xl glass-board-meals p-5 space-y-4">
              <h2 className="text-lg font-semibold text-[#1E261B]">Extra Household Items</h2>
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
                  className="w-full min-w-0 px-3 py-2 rounded-lg bg-[#E9EFE0]/65 border border-[#CFD8C0] text-xs text-[#1E261B]"
                />
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    value={manualQty}
                    onChange={(e) => setManualQty(e.target.value)}
                    placeholder="Qty"
                    className="flex-1 min-w-[84px] px-3 py-2 rounded-lg bg-[#E9EFE0]/65 border border-[#CFD8C0] text-xs text-[#1E261B]"
                  />
                  <input
                    type="number"
                    step="0.5"
                    value={manualPrice}
                    onChange={(e) => setManualPrice(e.target.value)}
                    placeholder="USD"
                    className="w-20 min-w-0 px-2.5 py-2 rounded-lg bg-[#E9EFE0]/65 border border-[#CFD8C0] text-xs font-mono-num text-[#1E261B]"
                  />
                  <ForgeButton
                    type="submit"
                    size="sm"
                    tint="#A84A28"
                    opacity={0.92}
                    className="text-white text-xs font-semibold whitespace-nowrap shrink-0"
                  >
                    Add
                  </ForgeButton>
                </div>
              </form>

              <div className="divide-y divide-[#D6DEC9]">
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
                      className={`text-left min-w-0 flex-1 break-words ${m.checked ? 'line-through text-[#525E4C]/55' : 'text-[#1E261B]'}`}
                    >
                      {m.name} ({m.qty})
                    </button>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-mono-num text-[#3C4637]">{formatMoney(m.estimatedUsd)}</span>
                      <button
                        type="button"
                        onClick={() =>
                          onChange({
                            ...state,
                            manualItems: state.manualItems.filter((item) => item.id !== m.id),
                          })
                        }
                        className="text-[#525E4C]/65 hover:text-rose-700"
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
            <section className="lg:col-span-6 rounded-3xl glass-board-meals p-5 space-y-4">
              <h2 className="text-lg font-semibold text-[#1E261B]">Today’s Macros vs Daily Targets</h2>
              {(
                [
                  ['Calories', todayMacros.calories, state.targets.calories, 'kcal', '#A84A28'],
                  ['Protein', todayMacros.protein, state.targets.protein, 'g', '#2F6B48'],
                  ['Carbs', todayMacros.carbs, state.targets.carbs, 'g', '#3B6E8C'],
                  ['Fat', todayMacros.fat, state.targets.fat, 'g', '#B97828'],
                ] as const
              ).map(([label, val, target, unit, barColor]) => {
                const pct = Math.min(100, Math.round((val / Math.max(1, target)) * 100));
                return (
                  <div key={label} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-[#1E261B]">{label}</span>
                      <span className="font-mono-num text-[#525E4C]">
                        {val} / {target} {unit} ({pct}%)
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-[#E9EFE0] overflow-hidden">
                      <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, backgroundColor: barColor }} />
                    </div>
                  </div>
                );
              })}

              <div className="pt-3 border-t border-[#D6DEC9] grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {(
                  [
                    ['calories', 'Target kcal'],
                    ['protein', 'Protein g'],
                    ['carbs', 'Carbs g'],
                    ['fat', 'Fat g'],
                  ] as const
                ).map(([key, label]) => (
                  <label key={key} className="text-[11px] text-[#525E4C] space-y-1 block">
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
                      className="w-full px-2.5 py-1.5 rounded-lg bg-[#E9EFE0]/65 border border-[#CFD8C0] font-mono-num text-xs text-[#1E261B]"
                    />
                  </label>
                ))}
              </div>
            </section>

            <section className="lg:col-span-6 rounded-3xl glass-board-meals p-5 space-y-4">
              <div className="flex items-center gap-2">
                <ChefHat className="w-5 h-5 text-[#A84A28]" />
                <h2 className="text-lg font-semibold text-[#1E261B]">Sunday Meal Prep Studio</h2>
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
                      className="w-full p-3.5 rounded-xl bg-[#E9EFE0]/65 border border-[#CFD8C0] flex items-center justify-between gap-3 text-left"
                    >
                      <div className="flex items-center gap-3">
                        <span
                          className={`w-5 h-5 rounded border flex items-center justify-center shrink-0 ${
                            done ? 'bg-[#A84A28] border-[#A84A28] text-white' : 'border-[#B8C4A8]'
                          }`}
                        >
                          {done && <Check className="w-3.5 h-3.5" />}
                        </span>
                        <span className={`text-sm ${done ? 'line-through text-[#525E4C]/55' : 'text-[#1E261B]'}`}>
                          {step.title}
                        </span>
                      </div>
                      <span className="font-mono-num text-xs text-[#A84A28] shrink-0">{step.mins}m</span>
                    </button>
                  );
                })}
              </div>
            </section>
          </div>
        )}
      </AnimatedContent>

      {/* Slot Picker Modal */}
      {slotPicker &&
        createPortal(
          <div
            onClick={() => setSlotPicker(null)}
            className="fixed inset-0 z-[60] bg-[#1E261B]/45 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="max-w-lg w-full rounded-3xl glass-board-meals p-5 space-y-4 max-h-[80vh] flex flex-col"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-base font-semibold capitalize text-[#1E261B]">
                  Assign {slotPicker.slot} · {formatShortDate(slotPicker.date)}
                </h3>
                <ForgeIconButton
                  iconSize="sm"
                  tint="#E9EFE0"
                  opacity={0.8}
                  aria-label="Close slot picker"
                  onClick={() => setSlotPicker(null)}
                  className="text-[#525E4C] hover:text-[#1E261B]"
                >
                  <X className="w-4 h-4" />
                </ForgeIconButton>
              </div>
              <div className="overflow-y-auto space-y-2 pr-1">
                {allRecipes.map((rec) => (
                  <button
                    key={rec.id}
                    type="button"
                    onClick={() => assignRecipeToSlot(slotPicker.date, slotPicker.slot, rec.id)}
                    className="w-full p-2.5 rounded-xl bg-[#E9EFE0]/65 hover:bg-[#E9EFE0] border border-[#CFD8C0] flex items-center gap-3 text-left transition"
                  >
                    <img
                      src={rec.image}
                      alt={rec.title}
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      className="w-12 h-12 rounded-lg object-cover shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-medium text-[#1E261B] truncate">{rec.title}</div>
                      <div className="text-xs text-[#525E4C] font-mono-num">
                        {rec.calories} kcal · {rec.protein}g P · {rec.category}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>,
          document.body,
        )}

      {/* Recipe Detail Modal */}
      {selectedRecipe &&
        createPortal(
          <div
            onClick={() => setSelectedRecipe(null)}
            className="fixed inset-0 z-[60] bg-[#1E261B]/45 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="max-w-2xl w-full rounded-3xl glass-board-meals overflow-hidden max-h-[88vh] flex flex-col"
            >
            <div className="relative h-48 sm:h-52 shrink-0">
              <img
                src={selectedRecipe.image}
                alt={selectedRecipe.title}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent" />
              <div className="absolute top-3 right-3">
                <ForgeIconButton
                  iconSize="sm"
                  tint="#18181b"
                  opacity={0.72}
                  aria-label="Close recipe details"
                  onClick={() => setSelectedRecipe(null)}
                  className="text-white"
                >
                  <X className="w-4 h-4" />
                </ForgeIconButton>
              </div>
              <div className="absolute bottom-3 left-5 right-5">
                <div className="text-xs text-[#F5CBB8] font-medium">
                  {selectedRecipe.category} · {selectedRecipe.servings} servings ·{' '}
                  {selectedRecipe.difficulty ?? 'Easy'}
                  {selectedRecipe.batchFriendly ? ' · Batch-friendly' : ''}
                </div>
                <h3 className="text-xl font-bold text-white leading-tight mt-0.5">{selectedRecipe.title}</h3>
              </div>
            </div>

            <div className="p-5 sm:p-6 overflow-y-auto overflow-x-hidden space-y-5 text-sm text-[#1E261B]">
              <p className="text-xs sm:text-sm text-[#3C4637] leading-relaxed">
                {selectedRecipe.description}
              </p>

              {/* Timing & Macro Summary */}
              <div className="grid grid-cols-3 gap-2 text-xs">
                <div className="p-2.5 rounded-xl bg-[#E9EFE0]/65 border border-[#CFD8C0] flex items-center gap-2">
                  <Clock className="w-4 h-4 text-[#A84A28] shrink-0" />
                  <div className="min-w-0">
                    <div className="text-[11px] text-[#525E4C]">Prep Time</div>
                    <div className="font-mono-num font-semibold text-[#1E261B]">
                      {selectedRecipe.prepMinutes} min
                    </div>
                  </div>
                </div>
                <div className="p-2.5 rounded-xl bg-[#E9EFE0]/65 border border-[#CFD8C0] flex items-center gap-2">
                  <Flame className="w-4 h-4 text-[#A84A28] shrink-0" />
                  <div className="min-w-0">
                    <div className="text-[11px] text-[#525E4C]">Cook Time</div>
                    <div className="font-mono-num font-semibold text-[#1E261B]">
                      {selectedRecipe.cookMinutes} min
                    </div>
                  </div>
                </div>
                <div className="p-2.5 rounded-xl bg-[#E9EFE0]/65 border border-[#CFD8C0] flex items-center gap-2">
                  <ChefHat className="w-4 h-4 text-[#A84A28] shrink-0" />
                  <div className="min-w-0">
                    <div className="text-[11px] text-[#525E4C]">Total</div>
                    <div className="font-mono-num font-semibold text-[#1E261B]">
                      {selectedRecipe.prepMinutes + selectedRecipe.cookMinutes} min
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 p-3 rounded-xl bg-[#E9EFE0]/70 border border-[#CFD8C0] font-mono-num text-center text-xs">
                <div>
                  <div className="text-[#525E4C]">Calories</div>
                  <div className="font-semibold text-base text-[#1E261B]">{selectedRecipe.calories}</div>
                </div>
                <div>
                  <div className="text-[#525E4C]">Protein</div>
                  <div className="font-semibold text-base text-[#1E261B]">{selectedRecipe.protein}g</div>
                </div>
                <div>
                  <div className="text-[#525E4C]">Carbs</div>
                  <div className="font-semibold text-base text-[#1E261B]">{selectedRecipe.carbs}g</div>
                </div>
                <div>
                  <div className="text-[#525E4C]">Fat</div>
                  <div className="font-semibold text-base text-[#1E261B]">{selectedRecipe.fat}g</div>
                </div>
              </div>

              {selectedRecipe.prepNotes && (
                <div className="p-3.5 rounded-xl bg-[#FAFBF7]/80 border border-[#CFD8C0] space-y-1">
                  <div className="text-[11px] font-semibold uppercase tracking-wide text-[#A84A28]">
                    Prep Ahead &amp; Mise en Place
                  </div>
                  <p className="text-xs text-[#3C4637] leading-relaxed">{selectedRecipe.prepNotes}</p>
                </div>
              )}

              {selectedRecipe.equipment && selectedRecipe.equipment.length > 0 && (
                <div>
                  <h4 className="font-semibold text-[#A84A28] mb-2 text-xs uppercase tracking-wide">
                    Equipment Needed
                  </h4>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedRecipe.equipment.map((eq, i) => (
                      <span
                        key={i}
                        className="px-2.5 py-1 rounded-lg bg-[#E9EFE0]/80 border border-[#CFD8C0] text-xs text-[#3C4637]"
                      >
                        {eq}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <div className="flex flex-wrap items-baseline justify-between gap-2 mb-2">
                  <h4 className="font-semibold text-[#A84A28] text-xs uppercase tracking-wide">
                    Ingredients ({selectedRecipe.servings} servings)
                  </h4>
                  {state.householdMultiplier > 1 && (
                    <span className="text-[11px] text-[#525E4C] font-mono-num">
                      Grocery list scaled {state.householdMultiplier}x
                    </span>
                  )}
                </div>
                <ul className="divide-y divide-[#D6DEC9] rounded-xl bg-[#E9EFE0]/45 border border-[#CFD8C0] px-3 text-xs text-[#3C4637]">
                  {selectedRecipe.ingredients.map((ing, i) => (
                    <li key={i} className="py-2 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <span className="font-medium text-[#1E261B]">{ing.name}</span>
                        <span className="text-[#525E4C] ml-1.5">({ing.aisle})</span>
                      </div>
                      <span className="font-mono-num font-semibold text-[#1E261B] shrink-0">
                        {ing.qty} {ing.unit}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <h4 className="font-semibold text-[#A84A28] mb-2.5 text-xs uppercase tracking-wide">
                  Step-by-Step Instructions ({selectedRecipe.steps.length} steps)
                </h4>
                <ol className="space-y-2.5">
                  {selectedRecipe.steps.map((stepText, i) => (
                    <li
                      key={i}
                      className="p-3 rounded-xl bg-[#E9EFE0]/55 border border-[#CFD8C0] flex items-start gap-3 text-xs sm:text-[13px] text-[#1E261B] leading-relaxed"
                    >
                      <span className="w-6 h-6 rounded-lg bg-[#A84A28] text-white font-mono-num text-xs font-semibold flex items-center justify-center shrink-0 mt-0.5">
                        {i + 1}
                      </span>
                      <span className="flex-1 text-[#3C4637]">{stepText}</span>
                    </li>
                  ))}
                </ol>
              </div>

              {selectedRecipe.chefTips && selectedRecipe.chefTips.length > 0 && (
                <div className="p-3.5 rounded-xl bg-[#FAFBF7]/80 border border-[#CFD8C0] space-y-2">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-[#A84A28]">
                    <Lightbulb className="w-3.5 h-3.5" />
                    <span>Chef Tips</span>
                  </div>
                  <ul className="space-y-1.5 text-xs text-[#3C4637] leading-relaxed">
                    {selectedRecipe.chefTips.map((tip, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="text-[#A84A28] font-bold">•</span>
                        <span>{tip}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {selectedRecipe.storageNote && (
                <div className="p-3.5 rounded-xl bg-[#E9EFE0]/65 border border-[#CFD8C0] space-y-1">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-[#2F5B39]">
                    <Archive className="w-3.5 h-3.5" />
                    <span>Storage &amp; Reheating</span>
                  </div>
                  <p className="text-xs text-[#3C4637] leading-relaxed">{selectedRecipe.storageNote}</p>
                </div>
              )}

              <div className="pt-2 border-t border-[#D6DEC9] flex flex-wrap gap-2">
                {(['breakfast', 'lunch', 'dinner', 'snack'] as MealSlot[]).map((slot) => (
                  <ForgeButton
                    key={slot}
                    size="xs"
                    tint="#A84A28"
                    opacity={0.92}
                    onClick={() => {
                      assignRecipeToSlot(today, slot, selectedRecipe.id);
                      setSelectedRecipe(null);
                      setTab('calendar');
                    }}
                    className="text-white text-xs font-semibold capitalize"
                  >
                    + Today {slot}
                  </ForgeButton>
                ))}
              </div>
            </div>
          </div>
        </div>,
          document.body,
        )}
    </div>
  );
}
