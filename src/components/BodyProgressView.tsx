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
}: BodyProgressViewProps) {
  const today = getTodayIso();
  const [tab, setTab] = useState<BodyTab>('weight');

  const weightUnit = unitSystem === 'metric' ? 'kg' : 'lbs';
  const lenUnit = unitSystem === 'metric' ? 'cm' : 'in';

  // Weight Check-In Form
  const [wDate, setWDate] = useState(today);
  const [wInput, setWInput] = useState('75.5');
  const [bfInput, setBfInput] = useState('14.5');
  const [wEnergy, setWEnergy] = useState(8);
  const [wFit, setWFit] = useState('');
  const [wNotes, setWNotes] = useState('');

  // Measurement Check-In Form
  const [mDate, setMDate] = useState(today);
  const [mInputs, setMInputs] = useState<Record<string, string>>({
    chest: '102.5',
    waist: '79.5',
    hips: '96.2',
    arms: '37.5',
    thighs: '57.5',
    shoulders: '117.2',
    neck: '38.0',
    calves: '37.8',
  });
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
    <div className="h-full overflow-y-auto bg-[#0b0b0e] text-[#f3f1ee]">
      <div className="max-w-6xl mx-auto px-5 py-7 sm:px-8 sm:py-9 space-y-7">
        {/* Header */}
        <header className="rounded-2xl bg-[#131318] border border-white/[0.085] p-6 sm:p-7 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-medium text-[#60a5fa]">
              <Scale className="w-4 h-4" />
              <span>Maloxie Body Progress</span>
              <span aria-hidden="true">·</span>
              <span>{bodyGoals.goalTitle}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#f3f1ee]">
              Composition &amp; Measurements
            </h1>
            <p className="text-sm text-[#a39f99] max-w-xl">
              Weight &amp; body-fat trajectories, 8-site tape logs, side-by-side photo comparisons, clothing fit, and non-scale wins.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="px-4 py-2 rounded-xl bg-[#1a1a21] border border-white/[0.08] text-xs">
              <div className="text-[#a39f99]">Latest Weight</div>
              <div className="font-mono-num font-semibold text-base text-[#f3f1ee]">
                {latestWeight ? `${displayWeight(latestWeight.weightKg, unitSystem)} ${weightUnit}` : '—'}
              </div>
            </div>
            <div className="px-4 py-2 rounded-xl bg-[#1a1a21] border border-white/[0.08] text-xs">
              <div className="text-[#a39f99]">Total Change</div>
              <div className="font-mono-num font-semibold text-base text-[#60a5fa]">
                {weightDeltaKg > 0 ? `+${displayWeight(weightDeltaKg, unitSystem)}` : displayWeight(weightDeltaKg, unitSystem)}{' '}
                {weightUnit}
              </div>
            </div>
            <div className="flex items-center gap-1 p-1 rounded-xl bg-[#1a1a21] border border-white/[0.08]">
              {(['metric', 'imperial'] as const).map((sys) => (
                <button
                  key={sys}
                  type="button"
                  onClick={() => onChangeUnitSystem(sys)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition whitespace-nowrap shrink-0 ${
                    unitSystem === sys ? 'bg-[#60a5fa] text-[#071426]' : 'text-[#a39f99] hover:text-[#f3f1ee]'
                  }`}
                >
                  {sys === 'metric' ? 'kg / cm' : 'lbs / in'}
                </button>
              ))}
            </div>
          </div>
        </header>

        {/* Tabs */}
        <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[#131318] border border-white/[0.085] w-fit">
          {(
            [
              ['weight', 'Weight & Goals'],
              ['measurements', 'Tape Measurements'],
              ['photos', 'Progress Photos'],
              ['journal', 'Clothing Fit & Wins'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition whitespace-nowrap shrink-0 ${
                tab === id ? 'bg-[#60a5fa] text-[#071426]' : 'text-[#a39f99] hover:text-[#f3f1ee]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* TAB 1: WEIGHT & GOALS */}
        {tab === 'weight' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-8 space-y-6">
              <section className="forge-surface rounded-2xl p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-lg font-semibold text-[#f3f1ee]">
                    Weight Trend ({weightUnit})
                  </h2>
                  <div className="text-xs text-[#a39f99] font-mono-num">
                    {bodyGoals.targetWeightKg
                      ? `Target ${displayWeight(bodyGoals.targetWeightKg, unitSystem)} ${weightUnit}`
                      : ''}
                    {bodyGoals.showBmiCalculator && bmiValue ? ` · BMI ${bmiValue}` : ''}
                  </div>
                </div>
                {weightChartData.length === 0 ? (
                  <p className="py-10 text-center text-sm text-[#a39f99]">Add your first weigh-in to plot your trend.</p>
                ) : (
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={weightChartData}>
                        <defs>
                          <linearGradient id="weightFill" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#60a5fa" stopOpacity={0.35} />
                            <stop offset="95%" stopColor="#60a5fa" stopOpacity={0.02} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
                        <XAxis dataKey="date" stroke="#a39f99" fontSize={12} />
                        <YAxis stroke="#a39f99" fontSize={12} domain={['dataMin - 2', 'dataMax + 2']} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#1a1a21',
                            border: '1px solid rgba(255,255,255,0.12)',
                            borderRadius: '12px',
                            color: '#f3f1ee',
                            fontSize: '12px',
                          }}
                        />
                        <Area
                          type="monotone"
                          dataKey="weight"
                          stroke="#60a5fa"
                          strokeWidth={2.5}
                          fill="url(#weightFill)"
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </section>

              <section className="forge-surface rounded-2xl p-5 space-y-3">
                <h2 className="text-lg font-semibold text-[#f3f1ee]">Check-In History</h2>
                <div className="divide-y divide-white/[0.06]">
                  {[...sortedWeights].reverse().map((w) => (
                    <div key={w.id} className="py-3 flex items-center justify-between gap-3 text-sm">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 font-mono-num">
                          <span className="font-semibold text-[#f3f1ee]">
                            {displayWeight(w.weightKg, unitSystem)} {weightUnit}
                          </span>
                          {w.bodyFatPct !== undefined && (
                            <span className="text-xs text-[#60a5fa]">{w.bodyFatPct}% BF</span>
                          )}
                          <span className="text-xs text-[#a39f99]">· {formatShortDate(w.date)}</span>
                        </div>
                        {(w.clothesFit || w.notes) && (
                          <div className="text-xs text-[#a39f99] truncate mt-0.5">
                            {w.clothesFit || w.notes}
                          </div>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => onDeleteWeightLog(w.id)}
                        className="p-1.5 text-[#a39f99] hover:text-rose-300 shrink-0"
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
            <div className="lg:col-span-4 space-y-5">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const kg = toKg(Number(wInput) || 70, unitSystem);
                  if (kg <= 15 || kg >= 400) return;
                  const bf = Number(bfInput);
                  onAddWeightLog({
                    id: `wl-${Date.now()}`,
                    date: wDate,
                    weightKg: kg,
                    ...(bf >= 2 && bf <= 70 ? { bodyFatPct: bf } : {}),
                    energy: Math.min(10, Math.max(1, wEnergy)),
                    ...(wFit.trim() ? { clothesFit: wFit.trim().slice(0, 240) } : {}),
                    ...(wNotes.trim() ? { notes: wNotes.trim().slice(0, 600) } : {}),
                  });
                  setWFit('');
                  setWNotes('');
                }}
                className="forge-surface rounded-2xl p-5 space-y-3 text-xs"
              >
                <h2 className="text-base font-semibold text-[#f3f1ee]">Log Weight Check-In</h2>
                <div className="grid grid-cols-2 gap-2">
                  <label className="space-y-1 text-[#a39f99]">
                    <span>Date</span>
                    <input
                      type="date"
                      value={wDate}
                      onChange={(e) => setWDate(e.target.value)}
                      className="w-full px-2.5 py-2 rounded-lg bg-[#1a1a21] border border-white/[0.08] font-mono-num text-[#f3f1ee]"
                    />
                  </label>
                  <label className="space-y-1 text-[#a39f99]">
                    <span>Weight ({weightUnit})</span>
                    <input
                      type="number"
                      step="0.1"
                      value={wInput}
                      onChange={(e) => setWInput(e.target.value)}
                      className="w-full px-2.5 py-2 rounded-lg bg-[#1a1a21] border border-white/[0.08] font-mono-num text-[#f3f1ee]"
                    />
                  </label>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <label className="space-y-1 text-[#a39f99]">
                    <span>Body Fat % (opt)</span>
                    <input
                      type="number"
                      step="0.1"
                      value={bfInput}
                      onChange={(e) => setBfInput(e.target.value)}
                      className="w-full px-2.5 py-2 rounded-lg bg-[#1a1a21] border border-white/[0.08] font-mono-num text-[#f3f1ee]"
                    />
                  </label>
                  <label className="space-y-1 text-[#a39f99]">
                    <span>Energy ({wEnergy}/10)</span>
                    <input
                      type="range"
                      min={1}
                      max={10}
                      value={wEnergy}
                      onChange={(e) => setWEnergy(Number(e.target.value))}
                      className="w-full mt-2 accent-[#60a5fa]"
                    />
                  </label>
                </div>
                <input
                  type="text"
                  value={wFit}
                  maxLength={240}
                  onChange={(e) => setWFit(e.target.value)}
                  placeholder="Clothing fit note (e.g. Waistband looser)..."
                  className="w-full px-3 py-2 rounded-lg bg-[#1a1a21] border border-white/[0.08] text-[#f3f1ee]"
                />
                <input
                  type="text"
                  value={wNotes}
                  maxLength={600}
                  onChange={(e) => setWNotes(e.target.value)}
                  placeholder="Context notes..."
                  className="w-full px-3 py-2 rounded-lg bg-[#1a1a21] border border-white/[0.08] text-[#f3f1ee]"
                />
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-xl bg-[#60a5fa] text-[#071426] font-semibold whitespace-nowrap shrink-0"
                >
                  Save Check-In
                </button>
              </form>

              <section className="forge-surface rounded-2xl p-5 space-y-3 text-xs">
                <h2 className="text-base font-semibold text-[#f3f1ee]">Body Phase Target</h2>
                <label className="block space-y-1 text-[#a39f99]">
                  <span>Phase Name</span>
                  <input
                    type="text"
                    value={bodyGoals.goalTitle}
                    onChange={(e) => onUpdateBodyGoals({ ...bodyGoals, goalTitle: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-[#1a1a21] border border-white/[0.08] text-[#f3f1ee]"
                  />
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <label className="space-y-1 text-[#a39f99]">
                    <span>Target ({weightUnit})</span>
                    <input
                      type="number"
                      step="0.5"
                      value={displayWeight(bodyGoals.targetWeightKg || 74, unitSystem)}
                      onChange={(e) =>
                        onUpdateBodyGoals({
                          ...bodyGoals,
                          targetWeightKg: toKg(Number(e.target.value) || 74, unitSystem),
                        })
                      }
                      className="w-full px-2.5 py-2 rounded-lg bg-[#1a1a21] border border-white/[0.08] font-mono-num text-[#f3f1ee]"
                    />
                  </label>
                  <label className="space-y-1 text-[#a39f99]">
                    <span>Height (cm)</span>
                    <input
                      type="number"
                      value={bodyGoals.heightCm || 176}
                      onChange={(e) =>
                        onUpdateBodyGoals({ ...bodyGoals, heightCm: Number(e.target.value) || 176 })
                      }
                      className="w-full px-2.5 py-2 rounded-lg bg-[#1a1a21] border border-white/[0.08] font-mono-num text-[#f3f1ee]"
                    />
                  </label>
                </div>
                <label className="inline-flex items-center gap-2 text-[#a39f99] pt-1 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={bodyGoals.showBmiCalculator}
                    onChange={(e) =>
                      onUpdateBodyGoals({ ...bodyGoals, showBmiCalculator: e.target.checked })
                    }
                    className="accent-[#60a5fa]"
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
            <section className="lg:col-span-7 forge-surface rounded-2xl p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Ruler className="w-5 h-5 text-[#60a5fa]" />
                  <h2 className="text-lg font-semibold text-[#f3f1ee]">
                    8-Site Comparison ({lenUnit})
                  </h2>
                </div>
                <span className="text-xs text-[#a39f99] font-mono-num">
                  {sortedMeasurements.length} tape logs
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="text-[#a39f99] border-b border-white/[0.08]">
                      <th className="py-2 pr-3 text-left">Site</th>
                      <th className="py-2 px-2 text-right">Baseline</th>
                      <th className="py-2 px-2 text-right">Latest</th>
                      <th className="py-2 px-2 text-right">Change</th>
                      <th className="py-2 pl-2 text-right">Target</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.05]">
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
                          <td className="py-2.5 pr-3 font-medium text-[#f3f1ee]">{label}</td>
                          <td className="py-2.5 px-2 text-right font-mono-num text-[#a39f99]">
                            {displayLen(base, unitSystem)} {base !== undefined ? lenUnit : ''}
                          </td>
                          <td className="py-2.5 px-2 text-right font-mono-num font-semibold text-[#f3f1ee]">
                            {displayLen(cur, unitSystem)} {cur !== undefined ? lenUnit : ''}
                          </td>
                          <td className="py-2.5 px-2 text-right font-mono-num text-[#60a5fa]">
                            {delta !== null ? `${delta > 0 ? '+' : ''}${delta} ${lenUnit}` : '—'}
                          </td>
                          <td className="py-2.5 pl-2 text-right font-mono-num text-[#a39f99]">
                            {displayLen(target, unitSystem)} {target !== undefined ? lenUnit : ''}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="pt-3 border-t border-white/[0.06] space-y-2">
                <h3 className="text-xs font-semibold text-[#a39f99]">Recent Tape Entries</h3>
                {sortedMeasurements
                  .slice()
                  .reverse()
                  .map((m) => (
                    <div
                      key={m.id}
                      className="p-3 rounded-xl bg-[#1a1a21] flex items-center justify-between gap-3 text-xs"
                    >
                      <div>
                        <span className="font-mono-num font-semibold text-[#f3f1ee]">
                          {formatShortDate(m.date)}
                        </span>
                        <span className="text-[#a39f99]">
                          {' · '}Waist {displayLen(m.valuesCm.waist, unitSystem)} {lenUnit} · Chest{' '}
                          {displayLen(m.valuesCm.chest, unitSystem)} {lenUnit}
                        </span>
                        {m.notes && <div className="text-[#a39f99] mt-0.5">{m.notes}</div>}
                      </div>
                      <button
                        type="button"
                        onClick={() => onDeleteMeasurementLog(m.id)}
                        className="p-1 text-[#a39f99] hover:text-rose-300"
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
              className="lg:col-span-5 forge-surface rounded-2xl p-5 space-y-3 text-xs h-fit"
            >
              <h2 className="text-base font-semibold text-[#f3f1ee]">Record Tape Check-In ({lenUnit})</h2>
              <label className="block space-y-1 text-[#a39f99]">
                <span>Date</span>
                <input
                  type="date"
                  value={mDate}
                  onChange={(e) => setMDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#1a1a21] border border-white/[0.08] font-mono-num text-[#f3f1ee]"
                />
              </label>
              <div className="grid grid-cols-2 gap-2.5">
                {MEASUREMENT_SITES.map(({ key, label }) => (
                  <label key={key} className="space-y-1 text-[#a39f99]">
                    <span>{label}</span>
                    <input
                      type="number"
                      step="0.1"
                      value={mInputs[key] || ''}
                      onChange={(e) => setMInputs((prev) => ({ ...prev, [key]: e.target.value }))}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-[#1a1a21] border border-white/[0.08] font-mono-num text-[#f3f1ee]"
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
                className="w-full px-3 py-2 rounded-lg bg-[#1a1a21] border border-white/[0.08] text-[#f3f1ee]"
              />
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-[#60a5fa] text-[#071426] font-semibold"
              >
                Save Measurements
              </button>
            </form>
          </div>
        )}

        {/* TAB 3: PROGRESS PHOTOS */}
        {tab === 'photos' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <section className="lg:col-span-5 forge-surface rounded-2xl p-5 space-y-4 text-xs">
              <div className="flex items-center gap-2">
                <Camera className="w-4 h-4 text-[#60a5fa]" />
                <h2 className="text-base font-semibold text-[#f3f1ee]">Add Progress Photo Set</h2>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="date"
                  value={photoDate}
                  onChange={(e) => setPhotoDate(e.target.value)}
                  className="px-3 py-2 rounded-lg bg-[#1a1a21] border border-white/[0.08] font-mono-num text-[#f3f1ee]"
                />
                <input
                  type="text"
                  value={photoLabel}
                  maxLength={100}
                  onChange={(e) => setPhotoLabel(e.target.value)}
                  placeholder="Label (e.g. Week 8)"
                  className="px-3 py-2 rounded-lg bg-[#1a1a21] border border-white/[0.08] text-[#f3f1ee]"
                />
              </div>

              <div className="grid grid-cols-3 gap-2">
                {(['front', 'side', 'back'] as const).map((angle) => {
                  const preview = angle === 'front' ? photoFront : angle === 'side' ? photoSide : photoBack;
                  return (
                    <label
                      key={angle}
                      className="rounded-xl bg-[#1a1a21] border border-dashed border-white/15 p-3 flex flex-col items-center justify-center gap-1.5 cursor-pointer hover:border-[#60a5fa]/60 min-h-[108px] overflow-hidden"
                    >
                      {preview ? (
                        <img src={preview} alt={`${angle} preview`} className="w-full h-24 object-cover rounded-lg" />
                      ) : (
                        <>
                          <Plus className="w-4 h-4 text-[#60a5fa]" />
                          <span className="capitalize text-[#a39f99]">{angle}</span>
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

              <button
                type="button"
                disabled={!photoFront && !photoSide && !photoBack}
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
                className="w-full py-2.5 rounded-xl bg-[#60a5fa] text-[#071426] font-semibold disabled:opacity-45"
              >
                Save Photo Check-In
              </button>
            </section>

            <section className="lg:col-span-7 forge-surface rounded-2xl p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-semibold text-[#f3f1ee]">Side-by-Side Comparison</h2>
                <div className="flex items-center gap-1 p-1 rounded-lg bg-[#1a1a21]">
                  {(['front', 'side', 'back'] as const).map((ang) => (
                    <button
                      key={ang}
                      type="button"
                      onClick={() => setPhotoAngle(ang)}
                      className={`px-2.5 py-1 rounded text-xs font-semibold capitalize ${
                        photoAngle === ang ? 'bg-[#60a5fa] text-[#071426]' : 'text-[#a39f99]'
                      }`}
                    >
                      {ang}
                    </button>
                  ))}
                </div>
              </div>

              {photoSets.length === 0 ? (
                <div className="py-12 text-center text-sm text-[#a39f99]">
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
                          className="w-full px-3 py-2 rounded-lg bg-[#1a1a21] border border-white/[0.08] text-xs text-[#f3f1ee]"
                        >
                          {photoSets.map((ps) => (
                            <option key={ps.id} value={ps.id}>
                              {formatShortDate(ps.date)} {ps.label ? `· ${ps.label}` : ''}
                            </option>
                          ))}
                        </select>
                        <div className="h-64 rounded-xl bg-[#1a1a21] border border-white/[0.06] overflow-hidden flex items-center justify-center">
                          {side.set?.photos[photoAngle] ? (
                            <img
                              src={side.set.photos[photoAngle]}
                              alt={`${side.label} ${photoAngle}`}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <span className="text-xs text-[#a39f99]">No {photoAngle} photo</span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="flex flex-wrap gap-2 pt-2">
                    {photoSets.map((ps) => (
                      <div
                        key={ps.id}
                        className="px-3 py-1.5 rounded-lg bg-[#1a1a21] text-xs flex items-center gap-2"
                      >
                        <span className="font-mono-num">{formatShortDate(ps.date)}</span>
                        {ps.label && <span className="text-[#a39f99]">{ps.label}</span>}
                        <button
                          type="button"
                          onClick={() => onDeletePhotoSet(ps.id)}
                          className="text-[#a39f99] hover:text-rose-300"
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
            <section className="lg:col-span-6 forge-surface rounded-2xl p-5 space-y-4">
              <div className="flex items-center gap-2">
                <Shirt className="w-4 h-4 text-[#60a5fa]" />
                <h2 className="text-lg font-semibold text-[#f3f1ee]">Clothing Size &amp; Fit Tracker</h2>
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
                <div className="grid grid-cols-3 gap-2">
                  <select
                    value={clothCategory}
                    onChange={(e) => setClothCategory(e.target.value as ClothingSizeItem['category'])}
                    className="px-2.5 py-2 rounded-lg bg-[#1a1a21] border border-white/[0.08] text-[#f3f1ee]"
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
                    className="px-2.5 py-2 rounded-lg bg-[#1a1a21] border border-white/[0.08] text-[#f3f1ee]"
                  />
                  <select
                    value={clothFit}
                    onChange={(e) => setClothFit(e.target.value as ClothingSizeItem['fit'])}
                    className="px-2.5 py-2 rounded-lg bg-[#1a1a21] border border-white/[0.08] text-[#f3f1ee]"
                  >
                    <option value="tight">Tight</option>
                    <option value="snug">Snug</option>
                    <option value="just_right">Just right</option>
                    <option value="loose">Loose</option>
                  </select>
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={clothNotes}
                    maxLength={400}
                    onChange={(e) => setClothNotes(e.target.value)}
                    placeholder="Garment note..."
                    className="flex-1 px-3 py-2 rounded-lg bg-[#1a1a21] border border-white/[0.08] text-[#f3f1ee]"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-lg bg-[#60a5fa] text-[#071426] font-semibold whitespace-nowrap shrink-0"
                  >
                    Log Fit
                  </button>
                </div>
              </form>

              <div className="divide-y divide-white/[0.06]">
                {clothingSizes.map((c) => (
                  <div key={c.id} className="py-3 flex items-center justify-between gap-2 text-xs">
                    <div>
                      <div className="font-semibold text-[#f3f1ee] capitalize">
                        {c.category} · {c.sizeLabel} ({c.fit.replace('_', ' ')})
                      </div>
                      <div className="text-[#a39f99]">
                        {formatShortDate(c.date)}
                        {c.notes ? ` · ${c.notes}` : ''}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteClothingSize(c.id)}
                      className="p-1 text-[#a39f99] hover:text-rose-300"
                      aria-label="Delete clothing size"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </section>

            <section className="lg:col-span-6 forge-surface rounded-2xl p-5 space-y-4">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#60a5fa]" />
                <h2 className="text-lg font-semibold text-[#f3f1ee]">Non-Scale Wins &amp; Milestones</h2>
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
                <div className="flex gap-2">
                  <select
                    value={winCategory}
                    onChange={(e) => setWinCategory(e.target.value as BodyWinItem['category'])}
                    className="px-2.5 py-2 rounded-lg bg-[#1a1a21] border border-white/[0.08] text-[#f3f1ee]"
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
                    className="flex-1 px-3 py-2 rounded-lg bg-[#1a1a21] border border-white/[0.08] text-[#f3f1ee]"
                  />
                </div>
                <textarea
                  rows={2}
                  value={winContent}
                  maxLength={1000}
                  onChange={(e) => setWinContent(e.target.value)}
                  placeholder="Write what improved (energy, posture, recovery, stamina)..."
                  className="w-full px-3 py-2 rounded-lg bg-[#1a1a21] border border-white/[0.08] text-[#f3f1ee]"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#60a5fa] text-[#071426] font-semibold"
                >
                  Save Entry
                </button>
              </form>

              <div className="space-y-2.5">
                {bodyWins.map((bw) => (
                  <div key={bw.id} className="p-3.5 rounded-xl bg-[#1a1a21] border border-white/[0.07] space-y-1">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-[11px] text-[#60a5fa] capitalize">
                          {bw.category} · {formatShortDate(bw.date)}
                        </div>
                        <h3 className="text-sm font-semibold text-[#f3f1ee]">{bw.title}</h3>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => onTogglePinWin(bw.id, !bw.pinned)}
                          className={`p-1 ${bw.pinned ? 'text-[#60a5fa]' : 'text-[#a39f99] hover:text-white'}`}
                          aria-label="Pin note"
                        >
                          <Pin className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteBodyWin(bw.id)}
                          className="p-1 text-[#a39f99] hover:text-rose-300"
                          aria-label="Delete win"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    <p className="text-xs text-[#a39f99] leading-relaxed">{bw.content}</p>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}
      </div>
    </div>
  );
}
