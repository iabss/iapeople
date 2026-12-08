import {
  AlertTriangle,
  ArrowLeft,
  Award,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardList,
  Copy,
  Info,
  Pencil,
  Printer,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { DIMENSION_META, DIMENSION_ORDER, DISC_PROFILES } from '../data/discData';
import { PEOPLE_STRENGTH_PROFILES } from '../data/peopleInsights';
import type { AssessmentRecord, DiscScores, ProfileCode } from '../types/disc';
import {
  buildTextSummary,
  evaluateBehavioralIndicators,
  evaluateEntrepreneurPotential,
  evaluateJobPriorityAndCurrentFit,
  evaluateLeadershipFactors,
  evaluatePeopleOrientation,
  evaluatePersonalCircumplex,
  evaluateProfileValidity,
  evaluateThreeGraphConclusion,
  formatIndonesianDate,
  formatSignedNumber,
  formatTimestamp,
  getEffectiveRecommendedJobLevels,
  getGraphPointCategory,
  getRecordMetrics,
  graphPointToIntensity,
} from '../utils/discEngine';
import { DiscCircumplexChart } from './DiscCircumplexChart';

interface AnalysisTabProps {
  record: AssessmentRecord | null;
  allRecords: AssessmentRecord[];
  isAdmin: boolean;
  onSelectRecord: (id: string) => void;
  onUpdateRoleDepartment: (recordId: string, roleDepartment: string) => Promise<boolean>;
  onStartNewAssessment: () => void;
  onGoToDatabase: () => void;
  onCopySuccess: () => void;
  onCopyError: () => void;
}

interface CompactDiscGraphColumnProps {
  number: '1' | '2' | '3';
  label: string;
  sourceLabel: string;
  profileCode: ProfileCode;
  graphScores: DiscScores;
  rawScores: DiscScores;
  rawPrefix: string;
  strokeColor: string;
  summary: string;
  takeawayLabel: string;
  takeawayText: string;
  traitHeading: string;
  traits: string[];
}

function CompactDiscGraphColumn({
  number,
  label,
  sourceLabel,
  profileCode,
  graphScores,
  rawScores,
  rawPrefix,
  strokeColor,
  summary,
  takeawayLabel,
  takeawayText,
  traitHeading,
  traits,
}: CompactDiscGraphColumnProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const insight = DISC_PROFILES[profileCode];
  const chartData = DIMENSION_ORDER.map((dim) => ({
    dimension: dim,
    fullName: `${dim} · ${DIMENSION_META[dim].name}`,
    value: graphScores[dim],
    raw: rawScores[dim],
    hex: DIMENSION_META[dim].hex,
  }));

  // Pure inline SVG coordinates (guaranteed crisp in both screen & PDF print without ResizeObserver collapse)
  const padLeft = 30;
  const padRight = 244;
  const padTop = 14;
  const padBottom = 130;
  const plotHeight = padBottom - padTop;
  const yTicks = [8, 4, 0, -4, -8];
  const getY = (val: number) =>
    Number((padTop + ((8 - Math.max(-8, Math.min(8, val))) / 16) * plotHeight).toFixed(2));
  const getX = (idx: number) => 52 + idx * 58;

  const plottedPoints = chartData.map((item, idx) => ({
    ...item,
    cx: getX(idx),
    cy: getY(item.value),
  }));
  const polylinePoints = plottedPoints.map((p) => `${p.cx},${p.cy}`).join(' ');
  const hoveredPoint = hoveredIdx !== null ? plottedPoints[hoveredIdx] : null;

  return (
    <div className="flex flex-col justify-between p-5 sm:p-6 print:p-3">
      <div>
        {/* Column Header */}
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-xs font-medium text-slate-500 print:text-[10px]">
              {number}. {sourceLabel}
            </p>
            <h3 className="mt-0.5 text-sm font-bold text-slate-900 print:text-xs">{label}</h3>
          </div>
          <div className="shrink-0 text-right">
            <span
              className="font-mono text-xl font-bold leading-none print:text-base"
              style={{ color: DIMENSION_META[insight.primary].hex }}
            >
              {profileCode}
            </span>
            <p className="mt-0.5 text-[11px] font-medium text-slate-500 print:text-[9.5px]">
              {insight.classicalPattern}
            </p>
          </div>
        </div>

        {/* Crisp Vector DISC Curve (Pure SVG — 100% Reliable in Browser & PDF Print) */}
        <div
          className="relative mt-3 h-44 w-full print:mt-2 print:h-32"
          onMouseLeave={() => setHoveredIdx(null)}
        >
          <svg
            viewBox="0 0 260 154"
            className="block h-full w-full overflow-visible"
            role="img"
            aria-label={`Grafik ${label} (${profileCode})`}
          >
            {/* Horizontal Gridlines & Y-Axis Ticks */}
            {yTicks.map((tick) => {
              const y = getY(tick);
              const isMidline = tick === 0;
              return (
                <g key={tick}>
                  <line
                    x1={padLeft}
                    y1={y}
                    x2={padRight}
                    y2={y}
                    stroke={isMidline ? '#334155' : '#E2E8F0'}
                    strokeWidth={isMidline ? 1.25 : 0.85}
                    strokeDasharray={isMidline ? '3.5 3' : '2.5 2.5'}
                  />
                  <text
                    x={padLeft - 6}
                    y={y + 3}
                    textAnchor="end"
                    fill={isMidline ? '#334155' : '#94A3B8'}
                    fontSize="9.5"
                    fontWeight={isMidline ? '700' : '500'}
                    fontFamily="'IBM Plex Mono', monospace"
                  >
                    {tick > 0 ? `+${tick}` : tick}
                  </text>
                </g>
              );
            })}

            {/* Vertical Column Guides */}
            {plottedPoints.map((pt) => (
              <line
                key={`v-${pt.dimension}`}
                x1={pt.cx}
                y1={padTop}
                x2={pt.cx}
                y2={padBottom}
                stroke="#F1F5F9"
                strokeWidth={0.9}
              />
            ))}

            {/* Baseline Border */}
            <line
              x1={padLeft}
              y1={padBottom}
              x2={padRight}
              y2={padBottom}
              stroke="#CBD5E1"
              strokeWidth={1}
            />

            {/* Main DISC Curve Polyline */}
            <polyline
              fill="none"
              stroke={strokeColor}
              strokeWidth={2.25}
              strokeLinecap="round"
              strokeLinejoin="round"
              points={polylinePoints}
            />

            {/* Data Dots, Value Labels & X-Axis Labels */}
            {plottedPoints.map((pt, idx) => {
              const isHovered = hoveredIdx === idx;
              const labelY =
                pt.value >= 5.5
                  ? pt.cy + 14
                  : pt.value <= -5.5
                  ? pt.cy - 9
                  : pt.value >= 0
                  ? pt.cy - 9
                  : pt.cy + 14;

              return (
                <g
                  key={pt.dimension}
                  className="cursor-pointer"
                  onMouseEnter={() => setHoveredIdx(idx)}
                >
                  {/* Invisible wider hit area for smooth desktop hover */}
                  <circle cx={pt.cx} cy={pt.cy} r={14} fill="transparent" />
                  <circle
                    cx={pt.cx}
                    cy={pt.cy}
                    r={isHovered ? 6 : 4.75}
                    fill={pt.hex}
                    stroke="#FFFFFF"
                    strokeWidth={1.8}
                  />
                  <text
                    x={pt.cx}
                    y={labelY}
                    textAnchor="middle"
                    fill="#334155"
                    fontSize="9"
                    fontWeight="700"
                    fontFamily="'IBM Plex Mono', monospace"
                  >
                    {formatSignedNumber(pt.value)}
                  </text>
                  <text
                    x={pt.cx}
                    y={147}
                    textAnchor="middle"
                    fill="#0F172A"
                    fontSize="11.5"
                    fontWeight="700"
                    fontFamily="'IBM Plex Mono', monospace"
                  >
                    {pt.dimension}
                  </text>
                </g>
              );
            })}
          </svg>

          {/* Interactive Tooltip (Screen Only) */}
          {hoveredPoint && (
            <div className="no-print pointer-events-none absolute right-2 top-1 z-10 rounded-lg border border-slate-200 bg-white/95 px-2.5 py-1.5 shadow-sm backdrop-blur-xs">
              <p className="text-[11px] font-semibold text-slate-900">{hoveredPoint.fullName}</p>
              <p className="font-mono text-[11px] font-bold tabular-nums text-slate-900">
                Grafik: {formatSignedNumber(hoveredPoint.value)}
              </p>
              <p className="font-mono text-[10px] tabular-nums text-slate-500">
                {rawPrefix}:{' '}
                {rawPrefix === 'CHANGE' ? formatSignedNumber(hoveredPoint.raw) : hoveredPoint.raw}
              </p>
            </div>
          )}
        </div>

        {/* Hairline Score Row */}
        <div className="mt-2 grid grid-cols-4 border-y border-slate-100 py-2 text-center font-mono text-xs tabular-nums print:mt-1.5 print:py-1 print:text-[10px]">
          {DIMENSION_ORDER.map((dim) => (
            <div key={dim}>
              <span className="font-semibold" style={{ color: DIMENSION_META[dim].hex }}>
                {dim}
              </span>
              <span className="ml-1 font-bold text-slate-800">
                {formatSignedNumber(graphScores[dim])}
              </span>
            </div>
          ))}
        </div>

        {/* Concise Reading Conclusion */}
        <p className="mt-3.5 text-xs leading-relaxed text-slate-700 print:mt-2 print:text-[10px] print:leading-snug">
          {summary}
        </p>
        <p className="mt-2 text-xs leading-relaxed text-slate-600 print:mt-1.5 print:text-[10px] print:leading-snug">
          <span className="font-semibold text-slate-900">{takeawayLabel}:</span> {takeawayText}
        </p>
      </div>

      {/* Compact Core Traits */}
      <div className="mt-4 border-t border-slate-100 pt-3 print:mt-2 print:pt-2">
        <p className="text-[11px] font-semibold text-slate-500 print:text-[9.5px]">{traitHeading}</p>
        <p className="mt-1 text-xs leading-relaxed text-slate-700 print:mt-0.5 print:text-[10px] print:leading-snug">
          {traits.slice(0, 5).join(' · ')}
        </p>
      </div>
    </div>
  );
}

export function AnalysisTab({
  record,
  allRecords,
  isAdmin,
  onSelectRecord,
  onUpdateRoleDepartment,
  onStartNewAssessment,
  onGoToDatabase,
  onCopySuccess,
  onCopyError,
}: AnalysisTabProps) {
  const [copied, setCopied] = useState(false);
  const [showTechnicalDetails, setShowTechnicalDetails] = useState(false);
  const [isEditingRole, setIsEditingRole] = useState(false);
  const [roleDraft, setRoleDraft] = useState(record?.roleDepartment ?? '');
  const [isSavingRole, setIsSavingRole] = useState(false);

  useEffect(() => {
    setIsEditingRole(false);
    setRoleDraft(record?.roleDepartment ?? '');
  }, [record?.id, record?.roleDepartment]);

  if (!record) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white px-6 py-16 text-center">
        <ClipboardList className="mx-auto h-9 w-9 text-slate-400" />
        <h2 className="mt-4 text-lg font-semibold text-slate-900">
          Belum Ada Data Analisis Individu
        </h2>
        <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-500">
          Selesaikan pengisian kuesioner DISC atau pilih peserta dari daftar rekap laporan untuk
          melihat analisis profil individual.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={onStartNewAssessment}
            className="rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-slate-800 whitespace-nowrap shrink-0"
          >
            Mulai Asesmen Baru
          </button>
          <button
            type="button"
            onClick={onGoToDatabase}
            className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            Buka Daftar Laporan
          </button>
        </div>
      </div>
    );
  }

  const metrics = getRecordMetrics(record);
  const insight = DISC_PROFILES[record.profileType];
  const publicInsight = DISC_PROFILES[record.publicProfileType];
  const coreInsight = DISC_PROFILES[record.coreProfileType];
  const peopleProfile = PEOPLE_STRENGTH_PROFILES[record.profileType];
  const peopleOrientation = evaluatePeopleOrientation(record);
  const validity = evaluateProfileValidity(record);
  const threeGraphConclusion = evaluateThreeGraphConclusion(record);
  const behavioralIndicators = evaluateBehavioralIndicators(record);
  const circumplex = evaluatePersonalCircumplex(record);
  const leadershipFactors = evaluateLeadershipFactors(record);
  const entrepreneur = evaluateEntrepreneurPotential(record);
  const effectiveJobLevels = getEffectiveRecommendedJobLevels(record);
  const jobEvaluation = evaluateJobPriorityAndCurrentFit(record);
  const priorityRankByTitle = new Map(
    jobEvaluation.prioritizedRoles.map((item) => [item.title, item])
  );
  const displayedProfessions = entrepreneur.hasPotential
    ? [...insight.suitableProfessions, 'Entrepreneur / Business Owner']
    : insight.suitableProfessions;

  const isLegacyLikert = record.testFormat === 'LEGACY_LIKERT';

  const roleStatusVisual =
    jobEvaluation.currentRoleStatus === 'Sudah Sangat Sesuai'
      ? {
          text: 'text-emerald-700',
          bar: 'bg-emerald-600',
          icon: <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />,
        }
      : jobEvaluation.currentRoleStatus === 'Sudah Sesuai'
      ? {
          text: 'text-sky-700',
          bar: 'bg-sky-600',
          icon: <CheckCircle2 className="h-4 w-4 shrink-0 text-sky-600" />,
        }
      : jobEvaluation.currentRoleStatus === 'Cukup Sesuai · Perlu Penyesuaian'
      ? {
          text: 'text-amber-700',
          bar: 'bg-amber-500',
          icon: <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />,
        }
      : jobEvaluation.currentRoleStatus === 'Belum Sesuai · Perlu Penyelarasan'
      ? {
          text: 'text-rose-700',
          bar: 'bg-rose-600',
          icon: <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600" />,
        }
      : {
          text: 'text-slate-600',
          bar: 'bg-slate-400',
          icon: <Info className="h-4 w-4 shrink-0 text-slate-500" />,
        };

  const validityAccentText =
    validity.status === 'Valid & Konsisten'
      ? 'text-emerald-700'
      : validity.status === 'Valid · Adaptasi Tinggi'
      ? 'text-sky-700'
      : 'text-amber-700';

  const changeBarData = DIMENSION_ORDER.map((dim) => {
    const meta = DIMENSION_META[dim];
    const changeVal = metrics.change[dim];
    const point = metrics.graph3[dim];
    return {
      dimension: dim,
      fullName: `${dim} · ${meta.name}`,
      change: changeVal,
      point,
      category: getGraphPointCategory(point),
      fill: meta.hex,
    };
  });

  const radarData = DIMENSION_ORDER.map((dim) => ({
    subject: `${dim} (${DIMENSION_META[dim].name})`,
    mask: graphPointToIntensity(metrics.graph1[dim]),
    core: graphPointToIntensity(metrics.graph2[dim]),
    fullMark: 100,
  }));

  const handleCopySummary = async () => {
    const text = buildTextSummary(record);
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      onCopySuccess();
      setTimeout(() => setCopied(false), 2000);
    } catch {
      onCopyError();
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const handleStartEditRole = () => {
    if (!isAdmin) return;
    setRoleDraft(record.roleDepartment || '');
    setIsEditingRole(true);
  };

  const handleCancelEditRole = () => {
    setIsEditingRole(false);
    setRoleDraft(record.roleDepartment || '');
  };

  const handleSaveRole = async (explicitValue?: string) => {
    if (!isAdmin || isSavingRole) return;
    const nextValue = (explicitValue ?? roleDraft).trim().slice(0, 160);
    setIsSavingRole(true);
    try {
      const ok = await onUpdateRoleDepartment(record.id, nextValue);
      if (ok) {
        setRoleDraft(nextValue);
        setIsEditingRole(false);
      }
    } finally {
      setIsSavingRole(false);
    }
  };

  const mostSum = metrics.most.D + metrics.most.I + metrics.most.S + metrics.most.C;
  const leastSum = metrics.least.D + metrics.least.I + metrics.least.S + metrics.least.C;
  const changeSum = metrics.change.D + metrics.change.I + metrics.change.S + metrics.change.C;

  return (
    <div className="space-y-6 print:space-y-2.5">
      {/* Top Toolbar (Hidden in Print) */}
      <div className="no-print flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onGoToDatabase}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 transition-colors hover:text-slate-900 whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Kembali ke Rekap</span>
          </button>

          {allRecords.length > 1 && (
            <div className="flex items-center gap-2">
              <span className="text-slate-300" aria-hidden="true">
                /
              </span>
              <label htmlFor="participant-switcher" className="sr-only">
                Pilih Peserta
              </label>
              <select
                id="participant-switcher"
                value={record.id}
                onChange={(e) => onSelectRecord(e.target.value)}
                className="rounded-lg border border-slate-200 bg-white py-1.5 pl-3 pr-8 text-xs font-medium text-slate-800 transition-colors focus:border-slate-900 focus:outline-none"
              >
                {allRecords.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.participantName} ({item.profileType} ·{' '}
                    {formatIndonesianDate(item.assessmentDate)})
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleCopySummary}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            {copied ? (
              <Check className="h-3.5 w-3.5 text-emerald-600" />
            ) : (
              <Copy className="h-3.5 w-3.5 text-slate-500" />
            )}
            <span>{copied ? 'Tersalin' : 'Salin Ringkasan'}</span>
          </button>

          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-slate-800 whitespace-nowrap shrink-0"
          >
            <Printer className="h-3.5 w-3.5" />
            <span>Cetak PDF</span>
          </button>
        </div>
      </div>

      {/* Legacy Format Notice (only when applicable) */}
      {isLegacyLikert && (
        <div className="print-break-inside-avoid flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50/70 px-5 py-3.5 text-xs leading-relaxed text-amber-950">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
          <p>
            <strong>Arsip Format Lama:</strong> Data ini diisi sebelum pembaruan MMI FORM A (24
            kotak M/L), sehingga Grafik 1, 2, dan 3 bernilai identik. Isi ulang formulir MMI FORM A
            untuk mendapatkan pemisahan Mask vs Core secara penuh.
          </p>
        </div>
      )}

      {/* 1. RINGKASAN EKSEKUTIF PROFIL (HALAMAN 1) */}
      <section className="print-break-inside-avoid rounded-xl border border-slate-200 bg-white">
        {/* Identity + Primary Profile */}
        <div className="flex flex-col gap-5 p-6 sm:p-7 md:flex-row md:items-end md:justify-between print:flex-row print:items-end print:justify-between print:gap-4 print:p-4">
          <div className="min-w-0">
            <p className="text-xs text-slate-500 print:text-[10px]">
              <span>{isLegacyLikert ? 'Arsip DISC Lama' : 'Laporan Personal DISC · MMI FORM A'}</span>
              <span className="mx-1.5 text-slate-300" aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{formatIndonesianDate(record.assessmentDate)}</span>
              <span className="mx-1.5 text-slate-300" aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{record.id}</span>
            </p>
            <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl print:mt-1 print:text-xl">
              {record.participantName}
            </h1>
            <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-slate-600 print:text-xs">
              {record.gender && (
                <>
                  <span>{record.gender}</span>
                  <span className="text-slate-300" aria-hidden="true">·</span>
                </>
              )}
              <span>{record.roleDepartment || 'Jabatan / Divisi belum dicantumkan'}</span>
              {isAdmin && (
                <button
                  type="button"
                  onClick={handleStartEditRole}
                  className="no-print inline-flex items-center gap-1 text-xs font-medium text-indigo-700 transition-colors hover:text-indigo-900 hover:underline whitespace-nowrap shrink-0"
                  title="Ubah jabatan peserta (Khusus Administrator)"
                >
                  <Pencil className="h-3 w-3" />
                  <span>Edit Jabatan</span>
                </button>
              )}
            </div>
          </div>

          <div className="border-t border-slate-100 pt-4 md:border-t-0 md:border-l md:pl-6 md:pt-0 md:text-right print:border-t-0 print:border-l print:pl-4 print:pt-0 print:text-right shrink-0">
            <p className="text-xs font-medium text-slate-500 print:text-[10px]">
              Profil Utama · {insight.classicalPattern}
            </p>
            <div className="mt-1 flex items-baseline gap-2.5 md:justify-end print:justify-end">
              <span
                className="font-mono text-3xl font-bold tracking-tight leading-none print:text-2xl"
                style={{ color: DIMENSION_META[insight.primary].hex }}
              >
                {insight.code}
              </span>
              <span className="text-lg font-semibold text-slate-900 print:text-sm">
                {insight.archetype}
              </span>
            </div>
            <p className="mt-1.5 font-mono text-xs text-slate-500 tabular-nums print:mt-1 print:text-[10px]">
              Mask (G1) <strong className="text-slate-800">{record.publicProfileType}</strong>
              <span className="mx-1.5 text-slate-300">·</span>
              Core (G2) <strong className="text-slate-800">{record.coreProfileType}</strong>
              <span className="mx-1.5 text-slate-300">·</span>
              Mirror (G3) <strong className="text-slate-800">{record.profileType}</strong>
            </p>
          </div>
        </div>

        {/* 4-Column Executive Indicators Strip */}
        <div className="grid grid-cols-1 divide-y divide-slate-100 border-y border-slate-100 sm:grid-cols-2 lg:grid-cols-4 lg:divide-x lg:divide-y-0 print:grid-cols-4 print:divide-x print:divide-y-0">
          {/* Energi Sosial */}
          <div className="px-6 py-4 print:px-3.5 print:py-2.5">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-xs text-slate-500 print:text-[10px]">Energi Sosial</span>
              <span className="text-sm font-bold text-slate-900 print:text-xs">
                {behavioralIndicators.socialEnergy}
              </span>
            </div>
            <div className="mt-2 flex h-1.5 w-full overflow-hidden rounded-full bg-slate-100 print:mt-1.5">
              <div
                className="bg-slate-800"
                style={{ width: `${behavioralIndicators.introvertPercent}%` }}
              />
              <div
                className="bg-amber-400"
                style={{ width: `${behavioralIndicators.extrovertPercent}%` }}
              />
            </div>
            <p className="mt-1.5 font-mono text-[11px] tabular-nums text-slate-500 print:mt-1 print:text-[9.5px]">
              Introvert {behavioralIndicators.introvertPercent}% · Extrovert{' '}
              {behavioralIndicators.extrovertPercent}%
            </p>
          </div>

          {/* Kecenderungan Peran */}
          <div className="px-6 py-4 print:px-3.5 print:py-2.5">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-xs text-slate-500 print:text-[10px]">Peran Kerja</span>
              <span className="text-sm font-bold text-slate-900 print:text-xs">
                {behavioralIndicators.roleScope}
              </span>
            </div>
            <div className="mt-2 flex h-1.5 w-full overflow-hidden rounded-full bg-slate-100 print:mt-1.5">
              <div
                className="bg-emerald-600"
                style={{ width: `${behavioralIndicators.spesialisPercent}%` }}
              />
              <div
                className="bg-sky-500"
                style={{ width: `${behavioralIndicators.generalisPercent}%` }}
              />
            </div>
            <p className="mt-1.5 font-mono text-[11px] tabular-nums text-slate-500 print:mt-1 print:text-[9.5px]">
              Spesialis {behavioralIndicators.spesialisPercent}% · Generalis{' '}
              {behavioralIndicators.generalisPercent}%
            </p>
          </div>

          {/* Orientasi People vs Tugas */}
          <div className="px-6 py-4 print:px-3.5 print:py-2.5">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-xs text-slate-500 print:text-[10px]">Orientasi Kerja</span>
              <span className="text-sm font-bold text-slate-900 print:text-xs">
                {peopleOrientation.peoplePercent >= 55
                  ? 'Relasi (People)'
                  : peopleOrientation.taskPercent >= 55
                  ? 'Tugas & Sistem'
                  : 'Seimbang'}
              </span>
            </div>
            <div className="mt-2 flex h-1.5 w-full overflow-hidden rounded-full bg-slate-100 print:mt-1.5">
              <div
                className="bg-emerald-600"
                style={{ width: `${peopleOrientation.peoplePercent}%` }}
              />
              <div
                className="bg-indigo-500"
                style={{ width: `${peopleOrientation.taskPercent}%` }}
              />
            </div>
            <p className="mt-1.5 font-mono text-[11px] tabular-nums text-slate-500 print:mt-1 print:text-[9.5px]">
              People {peopleOrientation.peoplePercent}% · Tugas {peopleOrientation.taskPercent}% ·{' '}
              {peopleOrientation.paceLabel.replace('Ritme ', '')}
            </p>
          </div>

          {/* Validitas & Adaptasi */}
          <div className="px-6 py-4 print:px-3.5 print:py-2.5">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-xs text-slate-500 print:text-[10px]">Validitas Profil</span>
              <span className={`text-sm font-bold print:text-xs ${validityAccentText}`}>
                {validity.status}
              </span>
            </div>
            <p className="mt-2 font-mono text-xs font-semibold tabular-nums text-slate-800 print:mt-1.5 print:text-[10.5px]">
              Kepercayaan {validity.confidenceScore}%
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500 print:text-[9.5px]">
              Adaptasi {validity.adaptationLevel}
            </p>
          </div>
        </div>

        {/* Concise Core Personality Description */}
        <div className="px-6 py-5 sm:px-7 print:px-4 print:py-3">
          <p className="text-xs font-semibold text-slate-500 print:text-[10px]">
            Ringkasan Karakter · {insight.tagline}
          </p>
          <p className="mt-1.5 max-w-4xl text-sm leading-relaxed text-slate-700 print:mt-1 print:text-[11px] print:leading-snug">
            {insight.personalityDescription}
          </p>
        </div>
      </section>

      {/* 2. TIGA GRAFIK KLASIK DISC & KESIMPULAN HASIL BACA (1. MASK · 2. CORE · 3. MIRROR) */}
      <section className="print-break-inside-avoid rounded-xl border border-slate-200 bg-white">
        <div className="flex flex-col gap-1 border-b border-slate-100 px-6 py-4 sm:flex-row sm:items-baseline sm:justify-between print:flex-row print:items-baseline print:justify-between print:px-4 print:py-2.5">
          <div>
            <h2 className="text-base font-bold tracking-tight text-slate-900 print:text-sm">
              Profil 3 Grafik &amp; Kesimpulan Hasil Baca
            </h2>
            <p className="text-xs text-slate-500 print:text-[10px]">
              Skala norma -8 s.d. +8 (garis tengah = 0) · 1. Mask (Adaptif), 2. Core (Alami), 3.
              Mirror (Aktual).
            </p>
          </div>
          <span className="font-mono text-xs font-semibold text-slate-700 print:text-[10.5px] shrink-0">
            {threeGraphConclusion.alignmentLabel}
          </span>
        </div>

        <div className="grid grid-cols-1 divide-y divide-slate-100 lg:grid-cols-3 lg:divide-x lg:divide-y-0 print:grid-cols-3 print:divide-x print:divide-y-0">
          <CompactDiscGraphColumn
            number="1"
            label="Mask / Public Self"
            sourceLabel="Grafik 1 · MOST"
            profileCode={record.publicProfileType}
            graphScores={metrics.graph1}
            rawScores={metrics.most}
            rawPrefix="MOST"
            strokeColor="#059669"
            summary={threeGraphConclusion.mask.summary}
            takeawayLabel={threeGraphConclusion.mask.takeawayLabel}
            takeawayText={threeGraphConclusion.mask.takeawayText}
            traitHeading="Perilaku yang biasa ditunjukkan"
            traits={publicInsight.traits}
          />

          <CompactDiscGraphColumn
            number="2"
            label="Core / Private Self"
            sourceLabel="Grafik 2 · LEAST"
            profileCode={record.coreProfileType}
            graphScores={metrics.graph2}
            rawScores={metrics.least}
            rawPrefix="LEAST"
            strokeColor="#E11D48"
            summary={threeGraphConclusion.core.summary}
            takeawayLabel={threeGraphConclusion.core.takeawayLabel}
            takeawayText={threeGraphConclusion.core.takeawayText}
            traitHeading="Respons alami di bawah tekanan"
            traits={coreInsight.underPressureTraits}
          />

          <CompactDiscGraphColumn
            number="3"
            label="Mirror / Perceived Self"
            sourceLabel="Grafik 3 · CHANGE"
            profileCode={record.profileType}
            graphScores={metrics.graph3}
            rawScores={metrics.change}
            rawPrefix="CHANGE"
            strokeColor="#0F172A"
            summary={threeGraphConclusion.mirror.summary}
            takeawayLabel={threeGraphConclusion.mirror.takeawayLabel}
            takeawayText={threeGraphConclusion.mirror.takeawayText}
            traitHeading="Karakter asli & citra diri"
            traits={insight.traits}
          />
        </div>

        {/* Concise Synthesis & Core vs Mask Note */}
        <div className="border-t border-slate-100 bg-slate-50/60 px-6 py-4 print:px-4 print:py-2.5">
          <p className="text-xs leading-relaxed text-slate-700 print:text-[10px] print:leading-snug">
            <strong className="font-semibold text-slate-900">
              Sintesis Keselarasan (1. Mask → 2. Core → 3. Mirror):{' '}
            </strong>
            {threeGraphConclusion.synthesisSummary}
          </p>
          <p className="mt-2 text-[11px] leading-relaxed text-slate-500 print:mt-1 print:text-[9.5px] print:leading-snug">
            <strong className="font-semibold text-slate-700">Catatan Esensi DISC:</strong>{' '}
            <em>Kepribadian Alami (Core)</em> adalah jati diri yang muncul saat rileks maupun di
            bawah tekanan; <em>Kepribadian Adaptif (Mask)</em> adalah penyesuaian terhadap tuntutan
            lingkungan—jika dipaksakan terlalu lama berbeda dari sifat alami dapat memicu kelelahan.
          </p>
        </div>
      </section>

      {/* 3. PETA CIRCUMPLEX DISC & INTERAKSI PEOPLE (HALAMAN 2) */}
      <section className="print-page-break-before print-break-inside-avoid rounded-xl border border-slate-200 bg-white">
        <div className="flex flex-col gap-1 border-b border-slate-100 px-6 py-4 sm:flex-row sm:items-baseline sm:justify-between print:flex-row print:items-baseline print:justify-between print:px-4 print:py-2">
          <div>
            <h2 className="text-base font-bold tracking-tight text-slate-900 print:text-[13px]">
              Peta Circumplex &amp; Dinamika Tim
            </h2>
            <p className="text-xs text-slate-500 print:text-[9.5px]">
              Posisi pada 4 kuadran DISC, 3 prioritas perilaku utama, dan gaya kolaborasi dengan
              orang lain.
            </p>
          </div>
          <span className="font-mono text-xs font-semibold text-slate-700 print:text-[10px] shrink-0">
            {circumplex.naturalPoint.quadrantLabel} ·{' '}
            {circumplex.naturalPoint.primaryPriority.label}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-8 p-6 lg:grid-cols-12 lg:items-center print:grid-cols-12 print:items-center print:gap-4 print:p-3">
          {/* Left: Clean Circumplex Wheel */}
          <div className="flex flex-col items-center lg:col-span-5 print:col-span-4">
            <DiscCircumplexChart
              mode="personal"
              naturalPoint={circumplex.naturalPoint}
              adaptivePoint={circumplex.adaptivePoint}
              showAdaptiveDot={!isLegacyLikert}
              highlightedPriorityKeys={circumplex.topPriorities.map((p) => p.key)}
              sizeClassName="w-full max-w-[300px] print:max-w-[195px]"
            />
            <div className="mt-3 flex flex-wrap items-center justify-center gap-x-5 gap-y-1 text-xs text-slate-600 print:mt-1.5 print:gap-x-3 print:text-[9px]">
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block h-3 w-3 rounded-full border-2 border-white bg-slate-900 ring-1 ring-slate-900 print:h-2.5 print:w-2.5" />
                <span>Aktual / Mirror (G3)</span>
              </span>
              {!isLegacyLikert && (
                <span className="inline-flex items-center gap-1.5">
                  <span className="inline-block h-3 w-3 rounded-full border-2 border-slate-900 bg-white print:h-2.5 print:w-2.5" />
                  <span>Adaptif / Mask (G1)</span>
                </span>
              )}
            </div>
          </div>

          {/* Right: Top 3 Priorities + People & Leadership Summary */}
          <div className="space-y-5 lg:col-span-7 print:col-span-8 print:space-y-2">
            <div>
              <p className="text-xs font-semibold text-slate-500 print:text-[9.5px]">
                3 Prioritas Perilaku Utama pada Roda DISC
              </p>
              <ol className="mt-2.5 divide-y divide-slate-100 print:mt-1">
                {circumplex.topPriorities.map((priority, idx) => (
                  <li
                    key={priority.key}
                    className="flex items-baseline gap-3 py-2 first:pt-0 last:pb-0 print:gap-2 print:py-1"
                  >
                    <span className="font-mono text-xs font-bold text-slate-400 tabular-nums print:text-[9.5px]">
                      0{idx + 1}
                    </span>
                    <div className="min-w-0">
                      <span className="text-xs font-bold text-slate-900 print:text-[10px]">
                        {priority.label}
                      </span>
                      <span className="mx-1.5 text-slate-300">·</span>
                      <span className="text-xs font-medium text-slate-600 print:text-[9.5px]">
                        {priority.indonesianLabel}
                      </span>
                      <p className="mt-0.5 text-xs leading-relaxed text-slate-600 print:mt-0 print:text-[9.5px] print:leading-tight">
                        {priority.description}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
              <p className="mt-3 text-xs leading-relaxed text-slate-500 print:mt-1.5 print:text-[9.5px] print:leading-tight">
                {circumplex.shiftSummary}
              </p>
            </div>

            <div className="border-t border-slate-100 pt-4 print:pt-2">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 print:grid-cols-2 print:gap-3">
                <div>
                  <p className="text-xs text-slate-500 print:text-[9px]">Peran Tim Optimal</p>
                  <p className="mt-0.5 text-sm font-semibold text-slate-900 print:text-[10.5px]">
                    {peopleProfile.teamRole}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 print:text-[9px]">
                    Gaya Memimpin &amp; Kolaborasi
                  </p>
                  <p className="mt-0.5 text-sm font-semibold text-slate-900 print:text-[10.5px]">
                    {peopleProfile.leadershipStyle}
                  </p>
                </div>
              </div>

              <div className="mt-3.5 print:mt-1.5">
                <p className="text-xs font-semibold text-slate-500 print:text-[9px]">
                  Kelebihan Utama terhadap People
                </p>
                <ul className="mt-1.5 space-y-1.5 text-xs leading-relaxed text-slate-700 print:mt-0.5 print:space-y-0.5 print:text-[9.5px] print:leading-tight">
                  {peopleProfile.peopleStrengths.slice(0, 3).map((point, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-slate-400 print:mt-1" />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3B. KEPEMIMPINAN: FAKTOR MANUSIA, TEKNIS & PROSES (HALAMAN 2) */}
      <section className="print-break-inside-avoid rounded-xl border border-slate-200 bg-white">
        <div className="flex flex-col gap-1 border-b border-slate-100 px-6 py-4 sm:flex-row sm:items-baseline sm:justify-between print:flex-row print:items-baseline print:justify-between print:px-4 print:py-2">
          <div>
            <h2 className="text-base font-bold tracking-tight text-slate-900 print:text-[13px]">
              Kepemimpinan · Faktor Manusia, Teknis &amp; Proses
            </h2>
            <p className="text-xs text-slate-500 print:text-[9.5px]">
              Keseimbangan kapasitas kepemimpinan pada 3 faktor utama: 1. Manusia (I+S), 2. Teknis
              (C+D), dan 3. Proses (S+C).
            </p>
          </div>
          <span className="font-mono text-xs font-semibold text-indigo-700 print:text-[10px]">
            {leadershipFactors.leadershipStyle}
          </span>
        </div>

        <div className="grid grid-cols-1 divide-y divide-slate-100 lg:grid-cols-3 lg:divide-x lg:divide-y-0 print:grid-cols-3 print:divide-x print:divide-y-0">
          {leadershipFactors.factors.map((factor) => {
            const isDominant = factor.key === leadershipFactors.dominantFactor.key;
            return (
              <div
                key={factor.key}
                className={`p-5 print:p-2.5 ${isDominant ? 'bg-slate-50/70' : 'bg-white'}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-medium text-slate-500 print:text-[9px]">
                      {factor.order}. Faktor {factor.label} · Basis {factor.basisDimensions}
                    </p>
                    <div className="mt-1 flex items-baseline gap-2 print:mt-0.5">
                      <span
                        className="font-mono text-2xl font-bold tabular-nums print:text-base"
                        style={{ color: factor.colorHex }}
                      >
                        {factor.score}%
                      </span>
                      <span className="text-xs font-semibold text-slate-700 print:text-[9.5px]">
                        {factor.level}
                      </span>
                    </div>
                  </div>
                  {isDominant && (
                    <span
                      className="font-mono text-[10px] font-bold uppercase tracking-wider print:text-[8.5px]"
                      style={{ color: factor.colorHex }}
                    >
                      Terkuat
                    </span>
                  )}
                </div>

                {/* Print-safe proportional horizontal bar */}
                <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 print:mt-1.5 print:h-1">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${factor.score}%`,
                      backgroundColor: factor.colorHex,
                    }}
                  />
                </div>

                <p className="mt-3 text-xs leading-relaxed text-slate-600 print:mt-1.5 print:text-[9.5px] print:leading-tight">
                  {factor.summary}
                </p>
              </div>
            );
          })}
        </div>

        <div className="grid grid-cols-1 gap-3 border-t border-slate-100 px-6 py-3.5 text-xs leading-relaxed text-slate-700 sm:grid-cols-2 sm:gap-6 print:grid-cols-2 print:gap-4 print:px-4 print:py-2 print:text-[9.5px] print:leading-tight">
          <p>
            <strong className="text-slate-900">Kesimpulan Kepemimpinan:</strong>{' '}
            {leadershipFactors.synthesis}
          </p>
          <p>
            <strong className="text-slate-900">Arahan Penyeimbangan:</strong>{' '}
            {leadershipFactors.developmentNote}
          </p>
        </div>
      </section>

      {/* 4. KEKUATAN, KOMUNIKASI & AREA PENGEMBANGAN (HALAMAN 2) */}
      <section className="print-break-inside-avoid rounded-xl border border-slate-200 bg-white">
        <div className="grid grid-cols-1 divide-y divide-slate-100 lg:grid-cols-3 lg:divide-x lg:divide-y-0 print:grid-cols-3 print:divide-x print:divide-y-0">
          <div className="p-6 print:p-3">
            <h2 className="text-sm font-bold text-slate-900 print:text-[11px]">01. Kekuatan Utama</h2>
            <ul className="mt-3 space-y-2 text-xs leading-relaxed text-slate-700 sm:text-[13px] print:mt-1.5 print:space-y-1 print:text-[9.5px] print:leading-tight">
              {insight.strengths.map((point, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-emerald-600 print:mt-1" />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="p-6 print:p-3">
            <h2 className="text-sm font-bold text-slate-900 print:text-[11px]">
              02. Gaya Komunikasi Efektif
            </h2>
            <ul className="mt-3 space-y-2 text-xs leading-relaxed text-slate-700 sm:text-[13px] print:mt-1.5 print:space-y-1 print:text-[9.5px] print:leading-tight">
              {insight.communication.map((point, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-indigo-600 print:mt-1" />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="p-6 print:p-3">
            <h2 className="text-sm font-bold text-slate-900 print:text-[11px]">
              03. Area Pengembangan (Blind Spots)
            </h2>
            <ul className="mt-3 space-y-2 text-xs leading-relaxed text-slate-700 sm:text-[13px] print:mt-1.5 print:space-y-1 print:text-[9.5px] print:leading-tight">
              {insight.blindSpots.map((point, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-amber-600 print:mt-1" />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* 5. KESESUAIAN JABATAN SAAT INI & PRIORITAS REKOMENDASI KARIER (HALAMAN 3) */}
      <section className="print-page-break-before print-break-inside-avoid rounded-xl border border-slate-200 bg-white">
        <div className="flex flex-col gap-1 border-b border-slate-100 px-6 py-4 sm:flex-row sm:items-baseline sm:justify-between print:flex-row print:items-baseline print:justify-between print:px-4 print:py-2.5">
          <div>
            <h2 className="text-base font-bold tracking-tight text-slate-900 print:text-sm">
              Kesesuaian Jabatan &amp; Prioritas Rekomendasi Karier
            </h2>
            <p className="text-xs text-slate-500 print:text-[10px]">
              Evaluasi posisi jabatan saat ini dan urutan jabatan paling direkomendasikan sesuai
              profil DISC.
            </p>
          </div>
          <span className="text-xs text-slate-500 print:text-[10.5px] shrink-0">
            Fungsi Utama:{' '}
            <strong className="font-semibold text-slate-900">
              {jobEvaluation.topFunctionPriority}
            </strong>
          </span>
        </div>

        {/* A. Evaluasi Posisi Saat Ini (Editable khusus Administrator) */}
        <div className="border-b border-slate-100 px-6 py-5 print:px-4 print:py-3">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between print:flex-row print:items-start print:justify-between">
            <div className="flex flex-1 items-start gap-2.5 min-w-0">
              <div className="mt-0.5">{roleStatusVisual.icon}</div>
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                  <p className="text-xs text-slate-500">Posisi Jabatan Saat Ini</p>
                  {isAdmin && !isEditingRole && (
                    <button
                      type="button"
                      onClick={handleStartEditRole}
                      className="no-print inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50 whitespace-nowrap shrink-0"
                    >
                      <Pencil className="h-3 w-3 text-slate-500" />
                      <span>Ubah Jabatan (Admin)</span>
                    </button>
                  )}
                </div>

                {isAdmin && isEditingRole ? (
                  <div className="no-print mt-2 space-y-2.5">
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                      <input
                        type="text"
                        value={roleDraft}
                        onChange={(e) => setRoleDraft(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            void handleSaveRole();
                          } else if (e.key === 'Escape') {
                            handleCancelEditRole();
                          }
                        }}
                        maxLength={160}
                        autoFocus
                        placeholder="Masukkan jabatan / divisi peserta (maks. 160 karakter)"
                        className="w-full max-w-md rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
                      />
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => void handleSaveRole()}
                          disabled={isSavingRole}
                          className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-slate-800 disabled:opacity-50 whitespace-nowrap shrink-0"
                        >
                          <Check className="h-3.5 w-3.5" />
                          <span>{isSavingRole ? 'Menyimpan...' : 'Simpan'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={handleCancelEditRole}
                          disabled={isSavingRole}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-50 disabled:opacity-50 whitespace-nowrap shrink-0"
                        >
                          <X className="h-3.5 w-3.5" />
                          <span>Batal</span>
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500">
                      <span>Pilih cepat dari prioritas:</span>
                      {jobEvaluation.prioritizedRoles.map((item) => (
                        <button
                          key={item.rank}
                          type="button"
                          onClick={() => setRoleDraft(item.title)}
                          className="rounded border border-amber-200 bg-amber-50/70 px-2 py-0.5 text-[11px] font-medium text-amber-900 transition-colors hover:bg-amber-100 whitespace-nowrap shrink-0"
                        >
                          #{item.rank} {item.title}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <p className="mt-0.5 text-sm font-bold text-slate-900">
                    {jobEvaluation.currentRoleText || 'Belum diisi'}
                    {jobEvaluation.currentRoleText && (
                      <span className="ml-2 text-xs font-normal text-slate-500">
                        · {jobEvaluation.detectedRoleCategory}
                      </span>
                    )}
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-baseline gap-3 shrink-0">
              <span className={`text-xs font-bold ${roleStatusVisual.text}`}>
                {jobEvaluation.currentRoleStatus}
              </span>
              {jobEvaluation.currentRoleFitScore !== null && (
                <span className={`font-mono text-lg font-bold tabular-nums ${roleStatusVisual.text}`}>
                  {jobEvaluation.currentRoleFitScore}%
                </span>
              )}
            </div>
          </div>

          {jobEvaluation.currentRoleFitScore !== null && (
            <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className={`h-full rounded-full ${roleStatusVisual.bar}`}
                style={{ width: `${jobEvaluation.currentRoleFitScore}%` }}
              />
            </div>
          )}

          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 print:mt-2.5 print:grid-cols-2 print:gap-4">
            <div>
              <p className="text-xs font-semibold text-slate-500 print:text-[10px]">
                Evaluasi Kesesuaian
              </p>
              <p className="mt-1 text-xs leading-relaxed text-slate-700 sm:text-[13px] print:mt-0.5 print:text-[10.5px] print:leading-snug">
                {jobEvaluation.currentRoleVerdict}
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-500 print:text-[10px]">
                Rekomendasi Tindak Lanjut
              </p>
              <p className="mt-1 text-xs leading-relaxed text-slate-700 sm:text-[13px] print:mt-0.5 print:text-[10.5px] print:leading-snug">
                {jobEvaluation.currentRoleActionRecommendation}
              </p>
            </div>
          </div>
        </div>

        {/* B. Prioritas Rekomendasi Jabatan 1, 2, 3 (Diberi Highlight Jelas) */}
        <div className="border-b border-slate-100 p-6 print:p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Award className="h-4 w-4 text-amber-600 print:h-3.5 print:w-3.5" />
              <p className="text-xs font-bold uppercase tracking-wider text-slate-800 print:text-[10.5px]">
                Rekomendasi Jabatan Prioritas
              </p>
            </div>
            <span className="text-xs text-slate-500 print:text-[10px]">
              Diurutkan otomatis berdasarkan kecocokan profil DISC
            </span>
          </div>

          <div className="mt-3.5 grid grid-cols-1 gap-3.5 md:grid-cols-3 print:mt-2.5 print:grid-cols-3 print:gap-2.5">
            {jobEvaluation.prioritizedRoles.map((item) => {
              const cardTheme =
                item.rank === 1
                  ? {
                      surface: 'border-amber-300 bg-amber-50/90 ring-1 ring-amber-200/80',
                      rankLabel: 'bg-amber-600 text-white',
                      score: 'text-amber-900',
                      title: 'text-amber-950',
                      bar: 'bg-amber-500',
                    }
                  : item.rank === 2
                  ? {
                      surface: 'border-sky-200 bg-sky-50/60',
                      rankLabel: 'bg-sky-700 text-white',
                      score: 'text-sky-900',
                      title: 'text-slate-900',
                      bar: 'bg-sky-600',
                    }
                  : {
                      surface: 'border-emerald-200 bg-emerald-50/50',
                      rankLabel: 'bg-emerald-700 text-white',
                      score: 'text-emerald-900',
                      title: 'text-slate-900',
                      bar: 'bg-emerald-600',
                    };

              return (
                <div
                  key={`${item.rank}-${item.title}`}
                  className={`flex flex-col justify-between rounded-xl border p-4 sm:p-5 print:p-3 ${cardTheme.surface}`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`rounded px-2 py-0.5 text-[10px] font-bold tracking-wide print:px-1.5 print:text-[9px] ${cardTheme.rankLabel}`}
                      >
                        {item.rank === 1
                          ? 'Prioritas 1 · Paling Direkomendasikan'
                          : `Prioritas ${item.rank}`}
                      </span>
                      <span
                        className={`font-mono text-sm font-extrabold tabular-nums print:text-xs ${cardTheme.score}`}
                      >
                        {item.matchScore}%
                      </span>
                    </div>

                    <p className={`mt-2.5 text-sm font-bold leading-snug print:mt-1.5 print:text-xs ${cardTheme.title}`}>
                      {item.title}
                    </p>
                    <p className="mt-0.5 text-xs font-medium text-slate-600 print:text-[10px]">
                      {item.level}
                    </p>

                    <div className="mt-2.5 h-1 w-full overflow-hidden rounded-full bg-white/80 print:mt-1.5">
                      <div
                        className={`h-full rounded-full ${cardTheme.bar}`}
                        style={{ width: `${item.matchScore}%` }}
                      />
                    </div>

                    <p className="mt-2.5 text-xs leading-relaxed text-slate-700 print:mt-1.5 print:text-[10px] print:leading-snug">
                      {item.rationale}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* C. Bidang Profesi Relevan & Daftar Level Jabatan dengan Highlight Prioritas */}
        <div className="px-6 py-5 print:px-4 print:py-3">
          <p className="text-xs text-slate-500 print:text-[10px]">
            <span className="font-semibold text-slate-700">Bidang Relevan: </span>
            {displayedProfessions.join(' · ')}
          </p>

          <div className="mt-4 grid grid-cols-1 gap-5 border-t border-slate-100 pt-4 md:grid-cols-3 print:mt-2.5 print:grid-cols-3 print:gap-3 print:pt-2.5">
            {effectiveJobLevels.map((tier) => (
              <div key={tier.level}>
                <p className="text-xs font-bold text-slate-900 print:text-[10.5px]">{tier.level}</p>
                <ul className="mt-2 space-y-1.5 text-xs text-slate-600 print:mt-1.5 print:space-y-1 print:text-[10px]">
                  {tier.titles.map((title) => {
                    const priorityMatch = priorityRankByTitle.get(title);
                    const rowHighlightClass =
                      priorityMatch?.rank === 1
                        ? 'rounded-md bg-amber-100/90 px-2.5 py-1.5 font-bold text-amber-950 ring-1 ring-amber-300'
                        : priorityMatch?.rank === 2
                        ? 'rounded-md bg-sky-50 px-2.5 py-1.5 font-semibold text-sky-950 ring-1 ring-sky-200'
                        : priorityMatch?.rank === 3
                        ? 'rounded-md bg-emerald-50 px-2.5 py-1.5 font-semibold text-emerald-950 ring-1 ring-emerald-200'
                        : 'px-1 py-0.5';

                    const badgeClass =
                      priorityMatch?.rank === 1
                        ? 'bg-amber-600 text-white'
                        : priorityMatch?.rank === 2
                        ? 'bg-sky-700 text-white'
                        : 'bg-emerald-700 text-white';

                    return (
                      <li
                        key={title}
                        className={`flex items-center justify-between gap-2 ${rowHighlightClass}`}
                      >
                        <span className="flex items-start gap-2">
                          <span
                            className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${
                              priorityMatch?.rank === 1
                                ? 'bg-amber-600'
                                : priorityMatch?.rank === 2
                                ? 'bg-sky-600'
                                : priorityMatch?.rank === 3
                                ? 'bg-emerald-600'
                                : 'bg-slate-300'
                            }`}
                          />
                          <span>{title}</span>
                        </span>
                        {priorityMatch && (
                          <span
                            className={`shrink-0 rounded px-1.5 py-0.5 font-mono text-[10px] font-bold tabular-nums ${badgeClass}`}
                          >
                            Prioritas #{priorityMatch.rank}
                          </span>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 6. DETAIL DATA SKOR & GRAFIK PENDUKUNG (COLLAPSIBLE — HANYA DICETAK BILA DIBUKA) */}
      <section
        className={`rounded-xl border border-slate-200 bg-white ${
          showTechnicalDetails ? 'print-page-break-before' : 'print:hidden'
        }`}
      >
        <button
          type="button"
          onClick={() => setShowTechnicalDetails((prev) => !prev)}
          className="no-print flex w-full items-center justify-between gap-4 px-6 py-4 text-left transition-colors hover:bg-slate-50/70"
        >
          <div>
            <p className="text-sm font-semibold text-slate-900">
              Detail Data Skor MMI, Audit Validitas &amp; Grafik Tambahan
            </p>
            <p className="mt-0.5 text-xs text-slate-500">
              Tabel tally MOST/LEAST/CHANGE, catatan validitas psikometrik, grafik batang CHANGE,
              dan radar Mask vs Core.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 whitespace-nowrap shrink-0">
            <span>{showTechnicalDetails ? 'Sembunyikan' : 'Tampilkan Detail'}</span>
            {showTechnicalDetails ? (
              <ChevronUp className="h-4 w-4 text-slate-500" />
            ) : (
              <ChevronDown className="h-4 w-4 text-slate-500" />
            )}
          </span>
        </button>

        {showTechnicalDetails && (
          <div className="space-y-6 border-t border-slate-100 p-6 print:space-y-4 print:border-t-0 print:p-4">
            {/* Compact MMI Tally Table */}
            <div className="print-break-inside-avoid">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 print:text-[10.5px]">
                Tabel Skor MMI FORM A (MOST · LEAST · CHANGE)
              </h3>
              <div className="print-overflow-visible mt-2.5 overflow-x-auto rounded-lg border border-slate-200">
                <table className="print-table-fit w-full min-w-[540px] border-collapse text-left text-xs print:text-[10.5px]">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                      <th className="px-4 py-2.5 font-semibold">Kategori</th>
                      {DIMENSION_ORDER.map((dim) => (
                        <th key={dim} className="px-3 py-2.5 text-center font-semibold">
                          <span className="font-mono font-bold" style={{ color: DIMENSION_META[dim].hex }}>
                            {dim}
                          </span>{' '}
                          <span className="font-normal text-slate-500">
                            ({DIMENSION_META[dim].name})
                          </span>
                        </th>
                      ))}
                      <th className="px-4 py-2.5 text-right font-mono font-semibold">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
                    <tr>
                      <td className="px-4 py-2.5 font-sans font-semibold text-emerald-800">
                        MOST (M) · Grafik 1
                      </td>
                      {DIMENSION_ORDER.map((dim) => (
                        <td key={dim} className="px-3 py-2.5 text-center text-slate-800">
                          {isLegacyLikert ? (
                            '—'
                          ) : (
                            <>
                              <strong>{metrics.most[dim]}</strong>{' '}
                              <span className="text-slate-400">
                                ({formatSignedNumber(metrics.graph1[dim])})
                              </span>
                            </>
                          )}
                        </td>
                      ))}
                      <td className="px-4 py-2.5 text-right text-slate-600">
                        {isLegacyLikert ? '—' : mostSum}
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2.5 font-sans font-semibold text-rose-800">
                        LEAST (L) · Grafik 2
                      </td>
                      {DIMENSION_ORDER.map((dim) => (
                        <td key={dim} className="px-3 py-2.5 text-center text-slate-800">
                          {isLegacyLikert ? (
                            '—'
                          ) : (
                            <>
                              <strong>{metrics.least[dim]}</strong>{' '}
                              <span className="text-slate-400">
                                ({formatSignedNumber(metrics.graph2[dim])})
                              </span>
                            </>
                          )}
                        </td>
                      ))}
                      <td className="px-4 py-2.5 text-right text-slate-600">
                        {isLegacyLikert ? '—' : leastSum}
                      </td>
                    </tr>
                    <tr className="bg-slate-50/70">
                      <td className="px-4 py-2.5 font-sans font-bold text-slate-900">
                        CHANGE (M − L) · Grafik 3
                      </td>
                      {DIMENSION_ORDER.map((dim) => {
                        const val = metrics.change[dim];
                        return (
                          <td
                            key={dim}
                            className={`px-3 py-2.5 text-center font-bold ${
                              val > 0
                                ? 'text-emerald-700'
                                : val < 0
                                ? 'text-rose-700'
                                : 'text-slate-600'
                            }`}
                          >
                            {formatSignedNumber(val)}{' '}
                            <span className="font-normal text-slate-400">
                              ({formatSignedNumber(metrics.graph3[dim])})
                            </span>
                          </td>
                        );
                      })}
                      <td className="px-4 py-2.5 text-right font-semibold text-slate-600">
                        {isLegacyLikert ? '—' : formatSignedNumber(changeSum)}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            {/* Psychometric Validity & Dynamic Highlights */}
            <div className="print-break-inside-avoid grid grid-cols-1 gap-6 border-t border-slate-100 pt-5 md:grid-cols-2 print:grid-cols-2 print:gap-4 print:pt-3.5">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 print:text-[10.5px]">
                  Catatan Audit Validitas ({validity.status} · {validity.confidenceScore}%)
                </h3>
                <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-slate-600 print:text-[10.5px] print:leading-snug">
                  {validity.notes.map((note, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-slate-400" />
                      <span>{note}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 print:text-[10.5px]">
                  Sorotan Skor &amp; Motivator Kerja Tim
                </h3>
                <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-slate-600 print:text-[10.5px] print:leading-snug">
                  {peopleOrientation.dynamicPeopleHighlights.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-slate-400" />
                      <span>{item}</span>
                    </li>
                  ))}
                  {peopleProfile.motivationDrivers.slice(0, 2).map((driver, idx) => (
                    <li key={`m-${idx}`} className="flex items-start gap-2">
                      <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-amber-500" />
                      <span>{driver}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Complementary Comparative Charts */}
            <div className="print-break-inside-avoid grid grid-cols-1 gap-6 border-t border-slate-100 pt-5 lg:grid-cols-2 print:grid-cols-2 print:gap-4 print:pt-3.5">
              <div>
                <div className="mb-3 flex items-baseline justify-between print:mb-1.5">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 print:text-[10.5px]">
                    Skor Selisih (CHANGE = M − L)
                  </h3>
                  <span className="font-mono text-[11px] text-slate-400">Garis Tengah = 0</span>
                </div>
                <div className="h-56 w-full print:h-44">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={changeBarData}
                      margin={{ top: 10, right: 12, left: -16, bottom: 2 }}
                      barCategoryGap="30%"
                    >
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                      <XAxis
                        dataKey="dimension"
                        tick={{ fill: '#334155', fontSize: 12, fontWeight: 600 }}
                        axisLine={{ stroke: '#E2E8F0' }}
                        tickLine={false}
                      />
                      <YAxis
                        domain={[-24, 24]}
                        ticks={[-24, -12, 0, 12, 24]}
                        tick={{ fill: '#94A3B8', fontSize: 11, fontFamily: 'IBM Plex Mono' }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip
                        cursor={{ fill: '#F8FAFC' }}
                        content={({ active, payload }) => {
                          if (!active || !payload || !payload.length) return null;
                          const item = payload[0].payload as (typeof changeBarData)[number];
                          return (
                            <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 shadow-sm">
                              <p className="text-xs font-semibold text-slate-900">{item.fullName}</p>
                              <p className="mt-0.5 font-mono text-xs font-bold tabular-nums text-slate-900">
                                CHANGE: {formatSignedNumber(item.change)}
                              </p>
                              <p className="text-[11px] text-slate-500">
                                Grafik 3: {formatSignedNumber(item.point)} ({item.category})
                              </p>
                            </div>
                          );
                        }}
                      />
                      <ReferenceLine y={0} stroke="#334155" strokeWidth={1.25} />
                      <Bar
                        dataKey="change"
                        radius={[4, 4, 4, 4]}
                        maxBarSize={44}
                        isAnimationActive={false}
                      >
                        {changeBarData.map((entry) => (
                          <Cell key={entry.dimension} fill={entry.fill} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div>
                <div className="mb-3 flex items-baseline justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Radar Mask (G1) vs Core (G2)
                  </h3>
                  <div className="flex items-center gap-3 text-[11px] font-medium">
                    <span className="inline-flex items-center gap-1 text-emerald-700">
                      <span className="h-2 w-2 rounded-full bg-emerald-600" />
                      Mask
                    </span>
                    <span className="inline-flex items-center gap-1 text-rose-700">
                      <span className="h-2 w-2 rounded-full bg-rose-600" />
                      Core
                    </span>
                  </div>
                </div>
                <div className="h-56 w-full print:h-44">
                  <ResponsiveContainer width="100%" height="100%">
                    <RadarChart cx="50%" cy="50%" outerRadius="72%" data={radarData}>
                      <PolarGrid stroke="#E2E8F0" />
                      <PolarAngleAxis
                        dataKey="subject"
                        tick={{ fill: '#334155', fontSize: 11, fontWeight: 600 }}
                      />
                      <PolarRadiusAxis
                        angle={45}
                        domain={[0, 100]}
                        tickCount={4}
                        tick={{ fill: '#94A3B8', fontSize: 10, fontFamily: 'IBM Plex Mono' }}
                      />
                      <Tooltip
                        content={({ active, payload }) => {
                          if (!active || !payload || !payload.length) return null;
                          const item = payload[0].payload as (typeof radarData)[number];
                          return (
                            <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 shadow-sm">
                              <p className="text-xs font-semibold text-slate-900">{item.subject}</p>
                              <p className="mt-0.5 font-mono text-xs font-semibold text-emerald-700">
                                Mask: {item.mask}%
                              </p>
                              <p className="font-mono text-xs font-semibold text-rose-700">
                                Core: {item.core}%
                              </p>
                            </div>
                          );
                        }}
                      />
                      <Radar
                        name="Core (G2)"
                        dataKey="core"
                        stroke="#E11D48"
                        fill="#E11D48"
                        fillOpacity={0.12}
                        strokeWidth={1.75}
                        isAnimationActive={false}
                      />
                      <Radar
                        name="Mask (G1)"
                        dataKey="mask"
                        stroke="#059669"
                        fill="#059669"
                        fillOpacity={0.14}
                        strokeWidth={2}
                        isAnimationActive={false}
                      />
                    </RadarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Quiet Footer Metadata */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-slate-500 print:pt-1 print:text-[10px]">
        <span>
          MMI FORM A (24 Kotak M/L) · Tercatat {formatTimestamp(record.timestamp)}
        </span>
        <span>DISC Behavioral Assessment &amp; Analytics Dashboard · Pembuat: Renny Antikawati</span>
      </div>
    </div>
  );
}
