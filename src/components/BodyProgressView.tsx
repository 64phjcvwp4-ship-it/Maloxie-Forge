import { useMemo, useState } from 'react';
import {
  Camera,
  Check,
  Pin,
  Plus,
  Ruler,
  Scale,
  Shirt,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type {
  BodyGoalSettings,
  BodyWinItem,
  ClothingSizeItem,
  MeasurementLogItem,
  MeasurementValues,
  PhotoSetItem,
  WeightLogItem,
} from '../types/forge';
import { formatShortDate, getTodayIso } from '../data/seedData';
import { ForgeButton } from './ForgeButton';
import AnimatedContent from '@/components/AnimatedContent';

interface BodyProgressViewProps {
  unitSystem: 'metric' | 'imperial';
  onChangeUnitSystem: (sys: 'metric' | 'imperial') => void;
  bodyGoals: BodyGoalSettings;
  onUpdateBodyGoals: (goals: BodyGoalSettings) => void;
  weightLogs: WeightLogItem[];
  measurementLogs: MeasurementLogItem[];
  clothingSizes: ClothingSizeItem[];
  bodyWins: BodyWinItem[];
  photoSets: PhotoSetItem[];
  onAddWeightLog: (item: WeightLogItem) => void;
  onDeleteWeightLog: (id: string) => void;
  onAddMeasurementLog: (item: MeasurementLogItem) => void;
  onDeleteMeasurementLog: (id: string) => void;
  onAddClothingSize: (item: ClothingSizeItem) => void;
  onDeleteClothingSize: (id: string) => void;
  onAddBodyWin: (item: BodyWinItem) => void;
  onTogglePinWin: (id: string, pinned: boolean) => void;
  onDeleteBodyWin: (id: string) => void;
  onAddPhotoSet: (item: PhotoSetItem) => void;
  onDeletePhotoSet: (id: string) => void;
  onOpenMaloxieAi?: () => void;
}

type BodyTab = 'weight' | 'measurements' | 'photos' | 'journal';

const MEASUREMENT_SITES: { key: keyof MeasurementValues; label: string }[] = [
  { key: 'chest', label: 'Chest' },
  { key: 'waist', label: 'Waist' },
  { key: 'hips', label: 'Hips' },
  { key: 'arms', label: 'Arms' },
  { key: 'thighs', label: 'Thighs' },
  { key: 'shoulders', label: 'Shoulders' },
  { key: 'neck', label: 'Neck' },
  { key: 'calves', label: 'Calves' },
];

function displayWeight(kg: number, sys: 'metric' | 'imperial'): number {
  return sys === 'metric' ? Number(kg.toFixed(1)) : Number((kg * 2.20462).toFixed(1));
}

function toKg(val: number, sys: 'metric' | 'imperial'): number {
  return sys === 'metric' ? Number(val.toFixed(2)) : Number((val / 2.20462).toFixed(2));
}

function displayLen(cm: number | undefined, sys: 'metric' | 'imperial'): string {
  if (cm === undefined || Number.isNaN(cm)) return '—';
  return sys === 'metric' ? cm.toFixed(1) : (cm / 2.54).toFixed(1);
}

function toCm(val: number, sys: 'metric' | 'imperial'): number {
  return sys === 'metric' ? Number(val.toFixed(1)) : Number((val * 2.54).toFixed(1));
}

async function compressImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read selected image.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Unsupported image format.'));
      img.onload = () => {
        const maxDim = 900;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas context unavailable.'));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        let quality = 0.78;
        let out = canvas.toDataURL('image/jpeg', quality);
        while (out.length > 320000 && quality > 0.35) {
          quality -= 0.12;
          out = canvas.toDataURL('image/jpeg', quality);
        }
        resolve(out);
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

export function BodyProgressView({
  unitSystem,
  onChangeUnitSystem,
  bodyGoals,
  onUpdateBodyGoals,
  weightLogs,
  measurementLogs,
  clothingSizes,
  bodyWins,
  photoSets,
  onAddWeightLog,
  onDeleteWeightLog,
  onAddMeasurementLog,
  onDeleteMeasurementLog,
  onAddClothingSize,
  onDeleteClothingSize,
  onAddBodyWin,
  onTogglePinWin,
  onDeleteBodyWin,
  onAddPhotoSet,
  onDeletePhotoSet,
  onOpenMaloxieAi,
}: BodyProgressViewProps) {
  const today = getTodayIso();
  const [tab, setTab] = useState<BodyTab>('weight');

  const weightUnit = unitSystem === 'metric' ? 'kg' : 'lbs';
  const lenUnit = unitSystem === 'metric' ? 'cm' : 'in';

  // Weight Check-In Form (starts empty so users enter their own stats)
  const [wDate, setWDate] = useState(today);
  const [wInput, setWInput] = useState('');
  const [bfInput, setBfInput] = useState('');
  const [wEnergy, setWEnergy] = useState(5);
  const [wFit, setWFit] = useState('');
  const [wNotes, setWNotes] = useState('');

  // Measurement Check-In Form
  const [mDate, setMDate] = useState(today);
  const [mInputs, setMInputs] = useState<Record<string, string>>({});
  const [mNotes, setMNotes] = useState('');

  // Photo Upload State
  const [photoDate, setPhotoDate] = useState(today);
  const [photoLabel, setPhotoLabel] = useState('');
  const [photoFront, setPhotoFront] = useState<string | undefined>();
  const [photoSide, setPhotoSide] = useState<string | undefined>();
  const [photoBack, setPhotoBack] = useState<string | undefined>();
  const [photoAngle, setPhotoAngle] = useState<'front' | 'side' | 'back'>('front');
  const [compareLeftId, setCompareLeftId] = useState<string>('');
  const [compareRightId, setCompareRightId] = useState<string>('');

  // Clothing Size & Body Win Forms
  const [clothCategory, setClothCategory] = useState<ClothingSizeItem['category']>('bottoms');
  const [clothSize, setClothSize] = useState('');
  const [clothFit, setClothFit] = useState<ClothingSizeItem['fit']>('just_right');
  const [clothNotes, setClothNotes] = useState('');

  const [winCategory, setWinCategory] = useState<BodyWinItem['category']>('win');
  const [winTitle, setWinTitle] = useState('');
  const [winContent, setWinContent] = useState('');

  const sortedWeights = useMemo(
    () => [...weightLogs].sort((a, b) => a.date.localeCompare(b.date)),
    [weightLogs],
  );
  const sortedMeasurements = useMemo(
    () => [...measurementLogs].sort((a, b) => a.date.localeCompare(b.date)),
    [measurementLogs],
  );

  const latestWeight = sortedWeights[sortedWeights.length - 1];
  const firstWeight = sortedWeights[0];
  const weightDeltaKg =
    latestWeight && firstWeight ? Number((latestWeight.weightKg - firstWeight.weightKg).toFixed(1)) : 0;

  const bmiValue = useMemo(() => {
    if (!latestWeight || !bodyGoals.heightCm || bodyGoals.heightCm <= 0) return null;
    const hM = bodyGoals.heightCm / 100;
    return (latestWeight.weightKg / (hM * hM)).toFixed(1);
  }, [latestWeight, bodyGoals.heightCm]);

  const weightChartData = useMemo(
    () =>
      sortedWeights.map((w) => ({
        date: formatShortDate(w.date),
        weight: displayWeight(w.weightKg, unitSystem),
        bodyFat: w.bodyFatPct ?? null,
      })),
    [sortedWeights, unitSystem],
  );

  const baselineMeas = sortedMeasurements[0];
  const latestMeas = sortedMeasurements[sortedMeasurements.length - 1];

  const handlePhotoFile = async (angle: 'front' | 'side' | 'back', file: File | undefined) => {
    if (!file) return;
    const dataUrl = await compressImageToDataUrl(file);
    if (angle === 'front') setPhotoFront(dataUrl);
    if (angle === 'side') setPhotoSide(dataUrl);
    if (angle === 'back') setPhotoBack(dataUrl);
  };

  const leftPhotoSet = photoSets.find((p) => p.id === compareLeftId) || photoSets[0];
  const rightPhotoSet = photoSets.find((p) => p.id === compareRightId) || photoSets[photoSets.length - 1];

  return (
    <div data-theme="light" className="h-full overflow-y-auto overflow-x-hidden bg-transparent text-[#0F1B2D]">
      <AnimatedContent
        trigger="mount"
        distance={16}
        duration={0.45}
        stagger={0.05}
        scale={0.99}
        className="max-w-6xl mx-auto px-5 py-7 sm:px-8 sm:py-9 space-y-7"
      >
        {/* Glass Header */}
        <header className="rounded-3xl glass-board-body p-6 sm:p-7 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-medium text-blue-700">
              <Scale className="w-4 h-4" />
              <span>Maloxie Body Progress</span>
              <span aria-hidden="true">·</span>
              <span>{bodyGoals.goalTitle}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0F1B2D]">
              Composition &amp; Measurements
            </h1>
            <p className="text-sm text-[#475B75] max-w-xl">
              Weight &amp; body-fat trajectories, 8-site tape logs, side-by-side photo comparisons, clothing fit, and non-scale wins.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="glass-lift px-4 py-2.5 rounded-2xl bg-white/60 border border-white/80 backdrop-blur-md text-xs shadow-xs">
              <div className="text-[#475B75]">Latest Weight</div>
              <div className="font-mono-num font-semibold text-base text-[#0F1B2D]">
                {latestWeight ? `${displayWeight(latestWeight.weightKg, unitSystem)} ${weightUnit}` : '—'}
              </div>
            </div>
            <div className="glass-lift px-4 py-2.5 rounded-2xl glass-board-body-accent text-xs text-white">
              <div className="text-blue-100/85">Total Change</div>
              <div className="font-mono-num font-semibold text-base text-white">
                {weightDeltaKg > 0 ? `+${displayWeight(weightDeltaKg, unitSystem)}` : displayWeight(weightDeltaKg, unitSystem)}{' '}
                {weightUnit}
              </div>
            </div>
            <div className="flex items-center gap-1 p-1 rounded-2xl bg-white/55 border border-white/75 backdrop-blur-md">
              {(['metric', 'imperial'] as const).map((sys) => (
                <ForgeButton
                  key={sys}
                  size="xs"
                  radius={12}
                  tint={unitSystem === sys ? '#1d4ed8' : '#E4ECF7'}
                  opacity={unitSystem === sys ? 0.92 : 0.45}
                  onClick={() => onChangeUnitSystem(sys)}
                  className={`text-xs font-semibold whitespace-nowrap shrink-0 ${
                    unitSystem === sys ? 'text-white' : 'text-[#475B75] hover:text-[#0F1B2D]'
                  }`}
                >
                  {sys === 'metric' ? 'kg / cm' : 'lbs / in'}
                </ForgeButton>
              ))}
            </div>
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

        {/* Tabs */}
        <div className="flex flex-wrap items-center gap-1 p-1.5 rounded-2xl glass-board-body w-fit">
          {(
            [
              ['weight', 'Weight & Goals'],
              ['measurements', 'Tape Measurements'],
              ['photos', 'Progress Photos'],
              ['journal', 'Clothing Fit & Wins'],
            ] as const
          ).map(([id, label]) => (
            <ForgeButton
              key={id}
              size="sm"
              radius={12}
              tint={tab === id ? '#1d4ed8' : '#E4ECF7'}
              opacity={tab === id ? 0.92 : 0.45}
              onClick={() => setTab(id)}
              className={`text-xs font-semibold whitespace-nowrap shrink-0 ${
                tab === id ? 'text-white' : 'text-[#475B75] hover:text-[#0F1B2D]'
              }`}
            >
              {label}
            </ForgeButton>
          ))}
        </div>

        {/* TAB 1: WEIGHT & GOALS */}
        {tab === 'weight' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-8 space-y-6">
              <section className="rounded-3xl glass-board-body p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-lg font-semibold text-[#0F1B2D]">
                    Weight Trend ({weightUnit})
                  </h2>
                  <div className="text-xs text-[#475B75] font-mono-num">
                    {bodyGoals.targetWeightKg
                      ? `Target ${displayWeight(bodyGoals.targetWeightKg, unitSystem)} ${weightUnit}`
                      : ''}
                    {bodyGoals.showBmiCalculator && bmiValue ? ` · BMI ${bmiValue}` : ''}
                  </div>
                </div>
                {weightChartData.length === 0 ? (
                  <p className="py-10 text-center text-sm text-[#475B75]">Add your first weigh-in to plot your trend.</p>
                ) : (
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={weightChartData}>
                        <defs>
                          <linearGradient id="weightFill" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#2563eb" stopOpacity={0.22} />
                            <stop offset="95%" stopColor="#2563eb" stopOpacity={0.02} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid stroke="rgba(15,27,45,0.08)" vertical={false} />
                        <XAxis dataKey="date" stroke="#475b75" fontSize={12} />
                        <YAxis stroke="#475b75" fontSize={12} domain={['dataMin - 2', 'dataMax + 2']} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#ffffff',
                            border: '1px solid #d5e1f0',
                            borderRadius: '12px',
                            color: '#0f1b2d',
                            fontSize: '12px',
                          }}
                        />
                        <Area
                          type="monotone"
                          dataKey="weight"
                          stroke="#1d4ed8"
                          strokeWidth={2.5}
                          fill="url(#weightFill)"
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </section>

              <section className="rounded-3xl glass-board-body p-5 space-y-3">
                <h2 className="text-lg font-semibold text-[#0F1B2D]">Check-In History</h2>
                <div className="divide-y divide-[#D5E1F0]">
                  {[...sortedWeights].reverse().map((w) => (
                    <div key={w.id} className="py-3 flex items-center justify-between gap-3 text-sm">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 font-mono-num">
                          <span className="font-semibold text-[#0F1B2D]">
                            {displayWeight(w.weightKg, unitSystem)} {weightUnit}
                          </span>
                          {w.bodyFatPct !== undefined && (
                            <span className="text-xs text-blue-700 font-medium">{w.bodyFatPct}% BF</span>
                          )}
                          <span className="text-xs text-[#475B75]">· {formatShortDate(w.date)}</span>
                        </div>
                        {(w.clothesFit || w.notes) && (
                          <div className="text-xs text-[#475B75] truncate mt-0.5">
                            {w.clothesFit || w.notes}
                          </div>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => onDeleteWeightLog(w.id)}
                        className="p-1.5 text-[#64748B] hover:text-rose-600 shrink-0"
                        aria-label="Delete weigh-in"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </section>
            </div>

            {/* Right: Log Check-In + Goal Editor */}
            <div className="lg:col-span-4 min-w-0 space-y-5">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const parsedW = Number(wInput);
                  if (!wInput.trim() || Number.isNaN(parsedW)) return;
                  const kg = toKg(parsedW, unitSystem);
                  if (kg <= 15 || kg >= 400) return;
                  const bf = Number(bfInput);
                  onAddWeightLog({
                    id: `wl-${Date.now()}`,
                    date: wDate,
                    weightKg: kg,
                    ...(bfInput.trim() && bf >= 2 && bf <= 70 ? { bodyFatPct: bf } : {}),
                    energy: Math.min(10, Math.max(1, wEnergy)),
                    ...(wFit.trim() ? { clothesFit: wFit.trim().slice(0, 240) } : {}),
                    ...(wNotes.trim() ? { notes: wNotes.trim().slice(0, 600) } : {}),
                  });
                  setWInput('');
                  setBfInput('');
                  setWFit('');
                  setWNotes('');
                }}
                className="rounded-3xl glass-board-body p-5 space-y-3 text-xs min-w-0"
              >
                <h2 className="text-base font-semibold text-[#0F1B2D]">Log Weight Check-In</h2>
                <label className="block min-w-0 space-y-1 text-[#475B75]">
                  <span>Date</span>
                  <input
                    type="date"
                    value={wDate}
                    onChange={(e) => setWDate(e.target.value)}
                    className="block w-full min-w-0 max-w-full px-2.5 py-2 rounded-lg bg-[#F4F8FD] border border-[#C9D8EC] font-mono-num text-[#0F1B2D]"
                  />
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <label className="min-w-0 space-y-1 text-[#475B75]">
                    <span>Weight ({weightUnit})</span>
                    <input
                      type="number"
                      step="0.1"
                      value={wInput}
                      placeholder="Enter weight"
                      onChange={(e) => setWInput(e.target.value)}
                      className="w-full min-w-0 px-2.5 py-2 rounded-lg bg-[#F4F8FD] border border-[#C9D8EC] font-mono-num text-[#0F1B2D]"
                    />
                  </label>
                  <label className="min-w-0 space-y-1 text-[#475B75]">
                    <span>Body Fat % (opt)</span>
                    <input
                      type="number"
                      step="0.1"
                      value={bfInput}
                      placeholder="Optional"
                      onChange={(e) => setBfInput(e.target.value)}
                      className="w-full min-w-0 px-2.5 py-2 rounded-lg bg-[#F4F8FD] border border-[#C9D8EC] font-mono-num text-[#0F1B2D]"
                    />
                  </label>
                </div>
                <label className="block min-w-0 space-y-1 text-[#475B75]">
                  <span>Energy ({wEnergy}/10)</span>
                  <input
                    type="range"
                    min={1}
                    max={10}
                    value={wEnergy}
                    onChange={(e) => setWEnergy(Number(e.target.value))}
                    className="w-full accent-blue-700"
                  />
                </label>
                <input
                  type="text"
                  value={wFit}
                  maxLength={240}
                  onChange={(e) => setWFit(e.target.value)}
                  placeholder="Clothing fit note (e.g. Waistband looser)..."
                  className="w-full px-3 py-2 rounded-lg bg-[#F4F8FD] border border-[#C9D8EC] text-[#0F1B2D]"
                />
                <input
                  type="text"
                  value={wNotes}
                  maxLength={600}
                  onChange={(e) => setWNotes(e.target.value)}
                  placeholder="Context notes..."
                  className="w-full px-3 py-2 rounded-lg bg-[#F4F8FD] border border-[#C9D8EC] text-[#0F1B2D]"
                />
                <ForgeButton
                  type="submit"
                  size="md"
                  fullWidth
                  tint="#1d4ed8"
                  opacity={0.92}
                  className="text-white font-semibold whitespace-nowrap shrink-0"
                >
                  Save Check-In
                </ForgeButton>
              </form>

              <section className="rounded-3xl glass-board-body p-5 space-y-3 text-xs">
                <h2 className="text-base font-semibold text-[#0F1B2D]">Body Phase Target</h2>
                <label className="block space-y-1 text-[#475B75]">
                  <span>Phase Name</span>
                  <input
                    type="text"
                    value={bodyGoals.goalTitle}
                    placeholder="e.g., Lean Strength & Energy"
                    onChange={(e) => onUpdateBodyGoals({ ...bodyGoals, goalTitle: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-[#F4F8FD] border border-[#C9D8EC] text-[#0F1B2D]"
                  />
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <label className="min-w-0 space-y-1 text-[#475B75]">
                    <span>Target ({weightUnit})</span>
                    <input
                      type="number"
                      step="0.5"
                      value={bodyGoals.targetWeightKg ? displayWeight(bodyGoals.targetWeightKg, unitSystem) : ''}
                      placeholder="Set target"
                      onChange={(e) => {
                        const raw = e.target.value.trim();
                        onUpdateBodyGoals({
                          ...bodyGoals,
                          targetWeightKg: raw ? toKg(Number(raw), unitSystem) : undefined,
                        });
                      }}
                      className="w-full min-w-0 px-2.5 py-2 rounded-lg bg-[#F4F8FD] border border-[#C9D8EC] font-mono-num text-[#0F1B2D]"
                    />
                  </label>
                  <label className="min-w-0 space-y-1 text-[#475B75]">
                    <span>Height (cm)</span>
                    <input
                      type="number"
                      value={bodyGoals.heightCm || ''}
                      placeholder="Set height"
                      onChange={(e) => {
                        const raw = e.target.value.trim();
                        onUpdateBodyGoals({
                          ...bodyGoals,
                          heightCm: raw ? Number(raw) : undefined,
                        });
                      }}
                      className="w-full min-w-0 px-2.5 py-2 rounded-lg bg-[#F4F8FD] border border-[#C9D8EC] font-mono-num text-[#0F1B2D]"
                    />
                  </label>
                </div>
                <label className="inline-flex items-center gap-2 text-[#475B75] pt-1 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={bodyGoals.showBmiCalculator}
                    onChange={(e) =>
                      onUpdateBodyGoals({ ...bodyGoals, showBmiCalculator: e.target.checked })
                    }
                    className="accent-blue-700"
                  />
                  <span>Display BMI readout</span>
                </label>
              </section>
            </div>
          </div>
        )}

        {/* TAB 2: TAPE MEASUREMENTS */}
        {tab === 'measurements' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <section className="lg:col-span-7 rounded-3xl glass-board-body p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Ruler className="w-5 h-5 text-blue-700" />
                  <h2 className="text-lg font-semibold text-[#0F1B2D]">
                    8-Site Comparison ({lenUnit})
                  </h2>
                </div>
                <span className="text-xs text-[#475B75] font-mono-num">
                  {sortedMeasurements.length} tape logs
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="text-[#475B75] border-b border-[#D5E1F0]">
                      <th className="py-2 pr-3 text-left">Site</th>
                      <th className="py-2 px-2 text-right">Baseline</th>
                      <th className="py-2 px-2 text-right">Latest</th>
                      <th className="py-2 px-2 text-right">Change</th>
                      <th className="py-2 pl-2 text-right">Target</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#D5E1F0]">
                    {MEASUREMENT_SITES.map(({ key, label }) => {
                      const base = baselineMeas?.valuesCm[key];
                      const cur = latestMeas?.valuesCm[key];
                      const target = bodyGoals.targetMeasurementsCm?.[key];
                      const delta =
                        base !== undefined && cur !== undefined
                          ? Number(displayLen(cur - base, unitSystem))
                          : null;
                      return (
                        <tr key={key}>
                          <td className="py-2.5 pr-3 font-medium text-[#0F1B2D]">{label}</td>
                          <td className="py-2.5 px-2 text-right font-mono-num text-[#475B75]">
                            {displayLen(base, unitSystem)} {base !== undefined ? lenUnit : ''}
                          </td>
                          <td className="py-2.5 px-2 text-right font-mono-num font-semibold text-[#0F1B2D]">
                            {displayLen(cur, unitSystem)} {cur !== undefined ? lenUnit : ''}
                          </td>
                          <td className="py-2.5 px-2 text-right font-mono-num text-blue-700 font-medium">
                            {delta !== null ? `${delta > 0 ? '+' : ''}${delta} ${lenUnit}` : '—'}
                          </td>
                          <td className="py-2.5 pl-2 text-right font-mono-num text-[#475B75]">
                            {displayLen(target, unitSystem)} {target !== undefined ? lenUnit : ''}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="pt-3 border-t border-[#D5E1F0] space-y-2">
                <h3 className="text-xs font-semibold text-[#475B75]">Recent Tape Entries</h3>
                {sortedMeasurements
                  .slice()
                  .reverse()
                  .map((m) => (
                    <div
                      key={m.id}
                      className="p-3 rounded-2xl bg-white/55 border border-white/75 backdrop-blur-md flex items-center justify-between gap-3 text-xs"
                    >
                      <div>
                        <span className="font-mono-num font-semibold text-[#0F1B2D]">
                          {formatShortDate(m.date)}
                        </span>
                        <span className="text-[#475B75]">
                          {' · '}Waist {displayLen(m.valuesCm.waist, unitSystem)} {lenUnit} · Chest{' '}
                          {displayLen(m.valuesCm.chest, unitSystem)} {lenUnit}
                        </span>
                        {m.notes && <div className="text-[#475B75] mt-0.5">{m.notes}</div>}
                      </div>
                      <button
                        type="button"
                        onClick={() => onDeleteMeasurementLog(m.id)}
                        className="p-1 text-[#64748B] hover:text-rose-600"
                        aria-label="Delete measurement log"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
              </div>
            </section>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const valuesCm: MeasurementValues = {};
                MEASUREMENT_SITES.forEach(({ key }) => {
                  const num = Number(mInputs[key]);
                  if (num > 0) {
                    valuesCm[key] = toCm(num, unitSystem);
                  }
                });
                onAddMeasurementLog({
                  id: `ml-${Date.now()}`,
                  date: mDate,
                  valuesCm,
                  ...(mNotes.trim() ? { notes: mNotes.trim().slice(0, 600) } : {}),
                });
                setMNotes('');
              }}
              className="lg:col-span-5 min-w-0 rounded-3xl glass-board-body p-5 space-y-3 text-xs h-fit"
            >
              <h2 className="text-base font-semibold text-[#0F1B2D]">Record Tape Check-In ({lenUnit})</h2>
              <label className="block min-w-0 space-y-1 text-[#475B75]">
                <span>Date</span>
                <input
                  type="date"
                  value={mDate}
                  onChange={(e) => setMDate(e.target.value)}
                  className="block w-full min-w-0 max-w-full px-3 py-2 rounded-lg bg-[#F4F8FD] border border-[#C9D8EC] font-mono-num text-[#0F1B2D]"
                />
              </label>
              <div className="grid grid-cols-2 gap-2.5">
                {MEASUREMENT_SITES.map(({ key, label }) => (
                  <label key={key} className="min-w-0 space-y-1 text-[#475B75]">
                    <span>{label}</span>
                    <input
                      type="number"
                      step="0.1"
                      value={mInputs[key] || ''}
                      onChange={(e) => setMInputs((prev) => ({ ...prev, [key]: e.target.value }))}
                      className="w-full min-w-0 px-2.5 py-1.5 rounded-lg bg-[#F4F8FD] border border-[#C9D8EC] font-mono-num text-[#0F1B2D]"
                    />
                  </label>
                ))}
              </div>
              <input
                type="text"
                value={mNotes}
                maxLength={600}
                onChange={(e) => setMNotes(e.target.value)}
                placeholder="Notes (e.g. Fasted morning tape)..."
                className="w-full px-3 py-2 rounded-lg bg-[#F4F8FD] border border-[#C9D8EC] text-[#0F1B2D]"
              />
              <ForgeButton
                type="submit"
                size="md"
                fullWidth
                tint="#1d4ed8"
                opacity={0.92}
                className="text-white font-semibold"
              >
                Save Measurements
              </ForgeButton>
            </form>
          </div>
        )}

        {/* TAB 3: PROGRESS PHOTOS */}
        {tab === 'photos' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <section className="lg:col-span-5 min-w-0 rounded-3xl glass-board-body p-5 space-y-4 text-xs">
              <div className="flex items-center gap-2">
                <Camera className="w-4 h-4 text-blue-700" />
                <h2 className="text-base font-semibold text-[#0F1B2D]">Add Progress Photo Set</h2>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2 gap-2">
                <input
                  type="date"
                  value={photoDate}
                  onChange={(e) => setPhotoDate(e.target.value)}
                  className="block w-full min-w-0 max-w-full px-3 py-2 rounded-lg bg-[#F4F8FD] border border-[#C9D8EC] font-mono-num text-[#0F1B2D]"
                />
                <input
                  type="text"
                  value={photoLabel}
                  maxLength={100}
                  onChange={(e) => setPhotoLabel(e.target.value)}
                  placeholder="Label (e.g. Week 8)"
                  className="w-full min-w-0 px-3 py-2 rounded-lg bg-[#F4F8FD] border border-[#C9D8EC] text-[#0F1B2D]"
                />
              </div>

              <div className="grid grid-cols-3 gap-2">
                {(['front', 'side', 'back'] as const).map((angle) => {
                  const preview = angle === 'front' ? photoFront : angle === 'side' ? photoSide : photoBack;
                  return (
                    <label
                      key={angle}
                      className="rounded-xl bg-[#F4F8FD] border border-dashed border-[#A7C0DF] p-3 flex flex-col items-center justify-center gap-1.5 cursor-pointer hover:border-blue-600 min-h-[108px] overflow-hidden"
                    >
                      {preview ? (
                        <img src={preview} alt={`${angle} preview`} className="w-full h-24 object-cover rounded-lg" />
                      ) : (
                        <>
                          <Plus className="w-4 h-4 text-blue-700" />
                          <span className="capitalize text-[#475B75]">{angle}</span>
                        </>
                      )}
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => handlePhotoFile(angle, e.target.files?.[0])}
                      />
                    </label>
                  );
                })}
              </div>

              <ForgeButton
                size="md"
                fullWidth
                disabled={!photoFront && !photoSide && !photoBack}
                tint="#1d4ed8"
                opacity={0.92}
                onClick={() => {
                  onAddPhotoSet({
                    id: `ps-${Date.now()}`,
                    date: photoDate,
                    ...(photoLabel.trim() ? { label: photoLabel.trim().slice(0, 100) } : {}),
                    photos: {
                      ...(photoFront ? { front: photoFront } : {}),
                      ...(photoSide ? { side: photoSide } : {}),
                      ...(photoBack ? { back: photoBack } : {}),
                    },
                  });
                  setPhotoLabel('');
                  setPhotoFront(undefined);
                  setPhotoSide(undefined);
                  setPhotoBack(undefined);
                }}
                className="text-white font-semibold"
              >
                Save Photo Check-In
              </ForgeButton>
            </section>

            <section className="lg:col-span-7 rounded-3xl glass-board-body p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-semibold text-[#0F1B2D]">Side-by-Side Comparison</h2>
                <div className="flex items-center gap-1 p-1 rounded-lg bg-[#E4ECF7] border border-[#C9D8EC]">
                  {(['front', 'side', 'back'] as const).map((ang) => (
                    <ForgeButton
                      key={ang}
                      size="xs"
                      radius={10}
                      tint={photoAngle === ang ? '#1d4ed8' : '#E4ECF7'}
                      opacity={photoAngle === ang ? 0.92 : 0.45}
                      onClick={() => setPhotoAngle(ang)}
                      className={`text-xs font-semibold capitalize ${
                        photoAngle === ang ? 'text-white' : 'text-[#475B75] hover:text-[#0F1B2D]'
                      }`}
                    >
                      {ang}
                    </ForgeButton>
                  ))}
                </div>
              </div>

              {photoSets.length === 0 ? (
                <div className="py-12 text-center text-sm text-[#475B75]">
                  Upload your first compressed progress check-in to compare angles across weeks.
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {[
                      { label: 'Before / Left', set: leftPhotoSet, setter: setCompareLeftId },
                      { label: 'After / Right', set: rightPhotoSet, setter: setCompareRightId },
                    ].map((side, idx) => (
                      <div key={idx} className="space-y-2">
                        <select
                          value={side.set?.id || ''}
                          onChange={(e) => side.setter(e.target.value)}
                          className="w-full px-3 py-2 rounded-lg bg-[#F4F8FD] border border-[#C9D8EC] text-xs text-[#0F1B2D]"
                        >
                          {photoSets.map((ps) => (
                            <option key={ps.id} value={ps.id}>
                              {formatShortDate(ps.date)} {ps.label ? `· ${ps.label}` : ''}
                            </option>
                          ))}
                        </select>
                        <div className="h-64 rounded-2xl bg-white/55 border border-white/75 backdrop-blur-md overflow-hidden flex items-center justify-center">
                          {side.set?.photos[photoAngle] ? (
                            <img
                              src={side.set.photos[photoAngle]}
                              alt={`${side.label} ${photoAngle}`}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <span className="text-xs text-[#475B75]">No {photoAngle} photo</span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="flex flex-wrap gap-2 pt-2">
                    {photoSets.map((ps) => (
                      <div
                        key={ps.id}
                        className="px-3 py-1.5 rounded-lg bg-[#F4F8FD] border border-[#C9D8EC] text-xs flex items-center gap-2"
                      >
                        <span className="font-mono-num">{formatShortDate(ps.date)}</span>
                        {ps.label && <span className="text-[#475B75]">{ps.label}</span>}
                        <button
                          type="button"
                          onClick={() => onDeletePhotoSet(ps.id)}
                          className="text-[#64748B] hover:text-rose-600"
                          aria-label="Delete photo set"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </section>
          </div>
        )}

        {/* TAB 4: CLOTHING FIT & NON-SCALE WINS */}
        {tab === 'journal' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <section className="lg:col-span-6 rounded-3xl glass-board-body p-5 space-y-4">
              <div className="flex items-center gap-2">
                <Shirt className="w-4 h-4 text-blue-700" />
                <h2 className="text-lg font-semibold text-[#0F1B2D]">Clothing Size &amp; Fit Tracker</h2>
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!clothSize.trim()) return;
                  onAddClothingSize({
                    id: `cs-${Date.now()}`,
                    date: today,
                    category: clothCategory,
                    sizeLabel: clothSize.trim().slice(0, 40),
                    fit: clothFit,
                    ...(clothNotes.trim() ? { notes: clothNotes.trim().slice(0, 400) } : {}),
                  });
                  setClothSize('');
                  setClothNotes('');
                }}
                className="space-y-2 text-xs"
              >
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <select
                    value={clothCategory}
                    onChange={(e) => setClothCategory(e.target.value as ClothingSizeItem['category'])}
                    className="w-full min-w-0 px-2.5 py-2 rounded-lg bg-[#F4F8FD] border border-[#C9D8EC] text-[#0F1B2D]"
                  >
                    <option value="tops">Tops</option>
                    <option value="bottoms">Bottoms</option>
                    <option value="outerwear">Outerwear</option>
                    <option value="activewear">Activewear</option>
                  </select>
                  <input
                    type="text"
                    value={clothSize}
                    maxLength={40}
                    onChange={(e) => setClothSize(e.target.value)}
                    placeholder="Size (e.g. 31W, M)"
                    className="w-full min-w-0 px-2.5 py-2 rounded-lg bg-[#F4F8FD] border border-[#C9D8EC] text-[#0F1B2D]"
                  />
                  <select
                    value={clothFit}
                    onChange={(e) => setClothFit(e.target.value as ClothingSizeItem['fit'])}
                    className="w-full min-w-0 px-2.5 py-2 rounded-lg bg-[#F4F8FD] border border-[#C9D8EC] text-[#0F1B2D]"
                  >
                    <option value="tight">Tight</option>
                    <option value="snug">Snug</option>
                    <option value="just_right">Just right</option>
                    <option value="loose">Loose</option>
                  </select>
                </div>
                <div className="flex flex-wrap sm:flex-nowrap gap-2">
                  <input
                    type="text"
                    value={clothNotes}
                    maxLength={400}
                    onChange={(e) => setClothNotes(e.target.value)}
                    placeholder="Garment note..."
                    className="flex-1 min-w-0 px-3 py-2 rounded-lg bg-[#F4F8FD] border border-[#C9D8EC] text-[#0F1B2D]"
                  />
                  <ForgeButton
                    type="submit"
                    size="sm"
                    tint="#1d4ed8"
                    opacity={0.92}
                    className="text-white font-semibold whitespace-nowrap shrink-0"
                  >
                    Log Fit
                  </ForgeButton>
                </div>
              </form>

              <div className="divide-y divide-[#D5E1F0]">
                {clothingSizes.map((c) => (
                  <div key={c.id} className="py-3 flex items-center justify-between gap-2 text-xs">
                    <div>
                      <div className="font-semibold text-[#0F1B2D] capitalize">
                        {c.category} · {c.sizeLabel} ({c.fit.replace('_', ' ')})
                      </div>
                      <div className="text-[#475B75]">
                        {formatShortDate(c.date)}
                        {c.notes ? ` · ${c.notes}` : ''}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteClothingSize(c.id)}
                      className="p-1 text-[#64748B] hover:text-rose-600"
                      aria-label="Delete clothing size"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </section>

            <section className="lg:col-span-6 rounded-3xl glass-board-body p-5 space-y-4">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-blue-700" />
                <h2 className="text-lg font-semibold text-[#0F1B2D]">Non-Scale Wins &amp; Milestones</h2>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!winTitle.trim() || !winContent.trim()) return;
                  onAddBodyWin({
                    id: `bw-${Date.now()}`,
                    date: today,
                    category: winCategory,
                    title: winTitle.trim().slice(0, 120),
                    content: winContent.trim().slice(0, 1000),
                    pinned: false,
                  });
                  setWinTitle('');
                  setWinContent('');
                }}
                className="space-y-2 text-xs"
              >
                <div className="flex flex-wrap sm:flex-nowrap gap-2">
                  <select
                    value={winCategory}
                    onChange={(e) => setWinCategory(e.target.value as BodyWinItem['category'])}
                    className="min-w-0 px-2.5 py-2 rounded-lg bg-[#F4F8FD] border border-[#C9D8EC] text-[#0F1B2D]"
                  >
                    <option value="win">Non-Scale Win</option>
                    <option value="milestone">Milestone</option>
                    <option value="motivation">Motivation</option>
                  </select>
                  <input
                    type="text"
                    value={winTitle}
                    maxLength={120}
                    onChange={(e) => setWinTitle(e.target.value)}
                    placeholder="Headline..."
                    className="flex-1 min-w-0 px-3 py-2 rounded-lg bg-[#F4F8FD] border border-[#C9D8EC] text-[#0F1B2D]"
                  />
                </div>
                <textarea
                  rows={2}
                  value={winContent}
                  maxLength={1000}
                  onChange={(e) => setWinContent(e.target.value)}
                  placeholder="Write what improved (energy, posture, recovery, stamina)..."
                  className="w-full px-3 py-2 rounded-lg bg-[#F4F8FD] border border-[#C9D8EC] text-[#0F1B2D]"
                />
                <ForgeButton
                  type="submit"
                  size="sm"
                  tint="#1d4ed8"
                  opacity={0.92}
                  className="text-white font-semibold"
                >
                  Save Entry
                </ForgeButton>
              </form>

              <div className="space-y-2.5">
                {bodyWins.map((bw) => (
                  <div key={bw.id} className="p-3.5 rounded-2xl bg-white/55 border border-white/75 backdrop-blur-md space-y-1">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-[11px] text-blue-700 font-medium capitalize">
                          {bw.category} · {formatShortDate(bw.date)}
                        </div>
                        <h3 className="text-sm font-semibold text-[#0F1B2D]">{bw.title}</h3>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => onTogglePinWin(bw.id, !bw.pinned)}
                          className={`p-1 ${bw.pinned ? 'text-blue-700' : 'text-[#64748B] hover:text-[#0F1B2D]'}`}
                          aria-label="Pin note"
                        >
                          <Pin className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteBodyWin(bw.id)}
                          className="p-1 text-[#64748B] hover:text-rose-600"
                          aria-label="Delete win"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    <p className="text-xs text-[#475B75] leading-relaxed">{bw.content}</p>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}
      </AnimatedContent>
    </div>
  );
}
