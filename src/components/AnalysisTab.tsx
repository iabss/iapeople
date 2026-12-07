import { ArrowLeft, Check, ClipboardList, Copy, Printer } from 'lucide-react';
import { useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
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
import type { AssessmentRecord, DiscScores, ProfileCode } from '../types/disc';
import {
  buildTextSummary,
  evaluateEntrepreneurPotential,
  formatIndonesianDate,
  formatSignedNumber,
  formatTimestamp,
  getGraphPointCategory,
  getRecordMetrics,
  graphPointToIntensity,
} from '../utils/discEngine';

interface AnalysisTabProps {
  record: AssessmentRecord | null;
  allRecords: AssessmentRecord[];
  onSelectRecord: (id: string) => void;
  onStartNewAssessment: () => void;
  onGoToDatabase: () => void;
  onCopySuccess: () => void;
  onCopyError: () => void;
}

interface DiscLineGraphCardProps {
  title: string;
  subtitle: string;
  sourceLabel: string;
  profileCode: ProfileCode;
  graphScores: DiscScores;
  rawScores: DiscScores;
  rawPrefix: string;
  strokeColor: string;
}

function DiscLineGraphCard({
  title,
  subtitle,
  sourceLabel,
  profileCode,
  graphScores,
  rawScores,
  rawPrefix,
  strokeColor,
}: DiscLineGraphCardProps) {
  const insight = DISC_PROFILES[profileCode];
  const chartData = DIMENSION_ORDER.map((dim) => ({
    dimension: dim,
    fullName: `${dim} · ${DIMENSION_META[dim].name}`,
    value: graphScores[dim],
    raw: rawScores[dim],
    hex: DIMENSION_META[dim].hex,
  }));

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5">
      <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
            {sourceLabel}
          </p>
          <h3 className="mt-0.5 text-sm font-bold text-slate-900">{title}</h3>
          <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>
        </div>
        <div className="text-right shrink-0">
          <span
            className="font-mono text-lg font-bold"
            style={{ color: DIMENSION_META[insight.primary].hex }}
          >
            {profileCode}
          </span>
          <p className="text-[11px] font-bold tracking-wide text-slate-700">
            {insight.classicalPattern}
          </p>
          <p className="text-[11px] text-slate-500">{insight.archetype}</p>
        </div>
      </div>

      <div className="mt-3 h-60 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={chartData} margin={{ top: 14, right: 16, left: -18, bottom: 4 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
            <XAxis
              dataKey="dimension"
              tick={{ fill: '#0F172A', fontSize: 13, fontWeight: 700, fontFamily: 'IBM Plex Mono' }}
              axisLine={{ stroke: '#CBD5E1' }}
              tickLine={false}
            />
            <YAxis
              domain={[-8, 8]}
              ticks={[-8, -6, -4, -2, 0, 2, 4, 6, 8]}
              tick={{ fill: '#64748B', fontSize: 11, fontFamily: 'IBM Plex Mono' }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip
              content={({ active, payload }) => {
                if (!active || !payload || !payload.length) return null;
                const item = payload[0].payload as (typeof chartData)[number];
                return (
                  <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 shadow-md">
                    <p className="text-xs font-semibold text-slate-900">{item.fullName}</p>
                    <p className="mt-0.5 font-mono text-xs font-bold tabular-nums text-slate-900">
                      Posisi Grafik: {formatSignedNumber(item.value)}
                    </p>
                    <p className="font-mono text-[11px] tabular-nums text-slate-500">
                      {rawPrefix}: {rawPrefix === 'CHANGE' ? formatSignedNumber(item.raw) : item.raw}
                    </p>
                  </div>
                );
              }}
            />
            <ReferenceLine y={0} stroke="#0F172A" strokeWidth={1.5} strokeDasharray="4 3" />
            <Line
              type="linear"
              dataKey="value"
              stroke={strokeColor}
              strokeWidth={2.5}
              dot={(props) => {
                const { cx, cy, payload } = props as {
                  cx?: number;
                  cy?: number;
                  payload?: (typeof chartData)[number];
                };
                if (cx === undefined || cy === undefined || !payload) return <g />;
                return (
                  <circle
                    key={payload.dimension}
                    cx={cx}
                    cy={cy}
                    r={5}
                    fill={payload.hex}
                    stroke="#FFFFFF"
                    strokeWidth={2}
                  />
                );
              }}
              activeDot={{ r: 7, strokeWidth: 2, stroke: '#0F172A' }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Compact Numeric Strip */}
      <div className="mt-2 grid grid-cols-4 divide-x divide-slate-100 rounded-lg border border-slate-100 bg-slate-50/70 py-2 text-center font-mono text-xs tabular-nums">
        {DIMENSION_ORDER.map((dim) => (
          <div key={dim}>
            <span className="font-semibold" style={{ color: DIMENSION_META[dim].hex }}>
              {dim}
            </span>
            <p className="mt-0.5 font-bold text-slate-800">
              {formatSignedNumber(graphScores[dim])}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AnalysisTab({
  record,
  allRecords,
  onSelectRecord,
  onStartNewAssessment,
  onGoToDatabase,
  onCopySuccess,
  onCopyError,
}: AnalysisTabProps) {
  const [copied, setCopied] = useState(false);

  if (!record) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white px-6 py-16 text-center">
        <ClipboardList className="mx-auto h-10 w-10 text-slate-400" />
        <h2 className="mt-4 text-lg font-semibold text-slate-900">
          Belum Ada Data Analisis Individu
        </h2>
        <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-500">
          Selesaikan pengisian 24 kotak kuesioner MMI Form A (M &amp; L) terlebih dahulu atau pilih
          peserta dari daftar laporan untuk melihat 3 grafik profil perilaku DISC secara lengkap.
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
  const entrepreneur = evaluateEntrepreneurPotential(record);
  const displayedProfessions = entrepreneur.hasPotential
    ? [...insight.suitableProfessions, 'Entrepreneur / Business Owner']
    : insight.suitableProfessions;

  const isConsistentMaskCore = record.publicProfileType === record.coreProfileType;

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

  const mostSum = metrics.most.D + metrics.most.I + metrics.most.S + metrics.most.C;
  const leastSum = metrics.least.D + metrics.least.I + metrics.least.S + metrics.least.C;
  const changeSum = metrics.change.D + metrics.change.I + metrics.change.S + metrics.change.C;

  return (
    <div className="space-y-6">
      {/* Top Toolbar (Hidden in Print) */}
      <div className="no-print flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onGoToDatabase}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 transition-colors hover:text-slate-900 whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Kembali ke Rekap Laporan</span>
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

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleCopySummary}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            {copied ? (
              <Check className="h-3.5 w-3.5 text-emerald-600" />
            ) : (
              <Copy className="h-3.5 w-3.5 text-slate-500" />
            )}
            <span>{copied ? 'Ringkasan Disalin' : 'Salin Ringkasan Teks'}</span>
          </button>

          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-slate-800 whitespace-nowrap shrink-0"
          >
            <Printer className="h-3.5 w-3.5" />
            <span>Cetak / Simpan PDF</span>
          </button>
        </div>
      </div>

      {/* Report Header Banner */}
      <div className="print-break-inside-avoid rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
              <span>
                {record.testFormat === 'MMI_FORM_A'
                  ? 'Laporan Analisis DISC · MMI FORM A (24 Kotak M/L)'
                  : 'Laporan Analisis DISC (Format Arsip Lama)'}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{record.id}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                {formatIndonesianDate(record.assessmentDate)}
              </span>
            </div>
            <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              {record.participantName}
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              {record.gender && (
                <>
                  <span>{record.gender}</span>
                  <span className="mx-2 text-slate-300" aria-hidden="true">
                    ·
                  </span>
                </>
              )}
              {record.roleDepartment || 'Jabatan / Instansi tidak dicantumkan'}
              <span className="mx-2 text-slate-300" aria-hidden="true">
                ·
              </span>
              <span className="text-xs text-slate-500">
                Tercatat {formatTimestamp(record.timestamp)}
              </span>
            </p>
          </div>

          <div className="border-t border-slate-100 pt-4 md:border-t-0 md:border-l md:pl-6 md:pt-0 md:text-right">
            <p className="text-xs font-medium text-slate-500">
              Profil Utama · Grafik 3 (Mirror / Overall)
            </p>
            <div className="mt-1 flex items-baseline gap-2.5 md:justify-end">
              <span
                className="font-mono text-3xl font-bold tracking-tight"
                style={{ color: DIMENSION_META[insight.primary].hex }}
              >
                {insight.code}
              </span>
              <span className="text-lg font-semibold text-slate-900">{insight.archetype}</span>
            </div>
            <p className="mt-1 font-mono text-xs text-slate-500">
              Mask (G1): <strong className="text-slate-800">{record.publicProfileType}</strong> ·
              Core (G2): <strong className="text-slate-800">{record.coreProfileType}</strong>
            </p>
          </div>
        </div>
      </div>

      {/* Official MMI Form A Tally Table (MOST / LEAST / CHANGE) */}
      <div className="print-break-inside-avoid overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="border-b border-slate-100 px-6 py-4">
          <h2 className="text-base font-semibold text-slate-900">
            Tabel Rekapitulasi Skor MMI FORM A (MOST · LEAST · CHANGE)
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Jumlah pilihan M (Most) = 24, jumlah pilihan L (Least) = 24, dan selisih CHANGE (M − L)
            digunakan untuk memetakan ketiga grafik perilaku DISC.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[600px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-600">
                <th className="px-6 py-3">Kategori Skor</th>
                {DIMENSION_ORDER.map((dim) => (
                  <th key={dim} className="px-4 py-3 text-center">
                    <span className="font-mono font-bold" style={{ color: DIMENSION_META[dim].hex }}>
                      {dim}
                    </span>{' '}
                    <span className="font-normal text-slate-500">({DIMENSION_META[dim].name})</span>
                  </th>
                ))}
                <th className="px-6 py-3 text-right font-mono">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
              <tr>
                <td className="px-6 py-3 font-sans text-xs font-semibold text-emerald-800">
                  MOST (M) · Grafik 1 (Mask / Public)
                </td>
                {DIMENSION_ORDER.map((dim) => (
                  <td key={dim} className="px-4 py-3 text-center font-bold text-slate-900">
                    {metrics.most[dim]}
                  </td>
                ))}
                <td className="px-6 py-3 text-right font-semibold text-slate-600">{mostSum}</td>
              </tr>
              <tr>
                <td className="px-6 py-3 font-sans text-xs font-semibold text-rose-800">
                  LEAST (L) · Grafik 2 (Core / Private)
                </td>
                {DIMENSION_ORDER.map((dim) => (
                  <td key={dim} className="px-4 py-3 text-center font-bold text-slate-900">
                    {metrics.least[dim]}
                  </td>
                ))}
                <td className="px-6 py-3 text-right font-semibold text-slate-600">{leastSum}</td>
              </tr>
              <tr className="bg-slate-50/70">
                <td className="px-6 py-3 font-sans text-xs font-bold text-slate-900">
                  CHANGE (M − L) · Grafik 3 (Mirror)
                </td>
                {DIMENSION_ORDER.map((dim) => {
                  const val = metrics.change[dim];
                  return (
                    <td
                      key={dim}
                      className={`px-4 py-3 text-center text-base font-bold ${
                        val > 0
                          ? 'text-emerald-700'
                          : val < 0
                          ? 'text-rose-700'
                          : 'text-slate-600'
                      }`}
                    >
                      {formatSignedNumber(val)}
                    </td>
                  );
                })}
                <td className="px-6 py-3 text-right font-semibold text-slate-600">
                  {formatSignedNumber(changeSum)}
                </td>
              </tr>
              <tr>
                <td className="px-6 py-3 font-sans text-xs font-medium text-slate-600">
                  Kategori Grafik 3 (Garis Tengah = 0)
                </td>
                {DIMENSION_ORDER.map((dim) => {
                  const cat = getGraphPointCategory(metrics.graph3[dim]);
                  const color =
                    cat === 'Tinggi'
                      ? 'text-emerald-700'
                      : cat === 'Sedang'
                      ? 'text-amber-700'
                      : 'text-slate-500';
                  return (
                    <td key={dim} className={`px-4 py-3 text-center font-sans text-xs font-semibold ${color}`}>
                      {cat} ({formatSignedNumber(metrics.graph3[dim])})
                    </td>
                  );
                })}
                <td className="px-6 py-3 text-right font-sans text-xs text-slate-400">
                  Skala -8..+8
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* 3 Classic MMI Form A Line Graphs (Graph 1: Mask, Graph 2: Core, Graph 3: Mirror) */}
      <div className="print-break-inside-avoid grid grid-cols-1 gap-5 lg:grid-cols-3">
        <DiscLineGraphCard
          sourceLabel="Grafik 1 · MOST (M)"
          title="Mask / Public Self"
          subtitle="Perilaku adaptif yang ditunjukkan di lingkungan kerja"
          profileCode={record.publicProfileType}
          graphScores={metrics.graph1}
          rawScores={metrics.most}
          rawPrefix="MOST"
          strokeColor="#059669"
        />

        <DiscLineGraphCard
          sourceLabel="Grafik 2 · LEAST (L · Terbalik)"
          title="Core / Private Self"
          subtitle="Sifat asli & respons alami saat di bawah tekanan"
          profileCode={record.coreProfileType}
          graphScores={metrics.graph2}
          rawScores={metrics.least}
          rawPrefix="LEAST"
          strokeColor="#E11D48"
        />

        <DiscLineGraphCard
          sourceLabel="Grafik 3 · CHANGE (M − L)"
          title="Mirror / Perceived Self"
          subtitle="Gambaran diri keseluruhan & profil acuan utama"
          profileCode={record.profileType}
          graphScores={metrics.graph3}
          rawScores={metrics.change}
          rawPrefix="CHANGE"
          strokeColor="#0F172A"
        />
      </div>

      {/* Gambaran Kepribadian (3-Perspective Classical MMI Breakdown) */}
      <div className="print-break-inside-avoid overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="border-b border-slate-200 bg-slate-50/80 px-6 py-4 text-center">
          <h2 className="text-base font-bold tracking-tight text-slate-900">
            Gambaran Kepribadian
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Pemetaan sifat perilaku berdasarkan Grafik 1 (Adaptif), Grafik 2 (Di Bawah Tekanan /
            Alami), dan Grafik 3 (Asli / Mirror).
          </p>
        </div>

        <div className="grid grid-cols-1 divide-y divide-slate-200 md:grid-cols-3 md:divide-x md:divide-y-0">
          {/* Column 1: Kepribadian yang biasa ditunjukan (Grafik 1 · Mask / Adaptif) */}
          <div className="p-6">
            <h3 className="border-b-2 border-slate-900 pb-1.5 text-sm font-bold text-slate-900">
              Kepribadian yang biasa ditunjukan
            </h3>
            <p className="mt-2 flex items-baseline justify-between gap-2">
              <span
                className="text-xs font-extrabold uppercase tracking-wider"
                style={{ color: DIMENSION_META[publicInsight.primary].hex }}
              >
                {publicInsight.classicalPattern}
              </span>
              <span className="font-mono text-xs font-semibold text-slate-500">
                G1 · {publicInsight.code}
              </span>
            </p>
            <ul className="mt-3 space-y-1.5 text-sm text-slate-700">
              {publicInsight.traits.map((trait, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-600" />
                  <span>{trait}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 2: Kepribadian ketika dibawah tekanan (Grafik 2 · Core / Alami) */}
          <div className="p-6">
            <h3 className="border-b-2 border-slate-900 pb-1.5 text-sm font-bold text-slate-900">
              Kepribadian ketika dibawah tekanan
            </h3>
            <p className="mt-2 flex items-baseline justify-between gap-2">
              <span
                className="text-xs font-extrabold uppercase tracking-wider"
                style={{ color: DIMENSION_META[coreInsight.primary].hex }}
              >
                {coreInsight.classicalPattern}
              </span>
              <span className="font-mono text-xs font-semibold text-slate-500">
                G2 · {coreInsight.code}
              </span>
            </p>
            <ul className="mt-3 space-y-1.5 text-sm text-slate-700">
              {coreInsight.underPressureTraits.map((trait, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-rose-600" />
                  <span>{trait}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 3: Kepribadian asli yang tersembunyi (Grafik 3 · Mirror) */}
          <div className="p-6">
            <h3 className="border-b-2 border-slate-900 pb-1.5 text-sm font-bold text-slate-900">
              Kepribadian asli yang tersembunyi
            </h3>
            <p className="mt-2 flex items-baseline justify-between gap-2">
              <span
                className="text-xs font-extrabold uppercase tracking-wider"
                style={{ color: DIMENSION_META[insight.primary].hex }}
              >
                {insight.classicalPattern}
              </span>
              <span className="font-mono text-xs font-semibold text-slate-500">
                G3 · {insight.code}
              </span>
            </p>
            <ul className="mt-3 space-y-1.5 text-sm text-slate-700">
              {insight.traits.map((trait, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-slate-800" />
                  <span>{trait}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* Deskripsi Kepribadian & Profesi yang Cocok */}
      <div className="print-break-inside-avoid overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="bg-sky-600 px-6 py-3 text-center">
          <h2 className="text-sm font-bold tracking-wide text-white sm:text-base">
            Deskripsi Kepribadian
          </h2>
        </div>
        <div className="px-6 py-5 sm:px-8 sm:py-6">
          <p className="text-center text-xs font-semibold uppercase tracking-wider text-slate-500">
            Pola Klasik: {insight.classicalPattern} ({insight.code} · {insight.archetype})
          </p>
          <p className="mx-auto mt-3 max-w-4xl text-center text-sm leading-relaxed text-slate-800 sm:text-[15px]">
            {insight.personalityDescription}
          </p>
        </div>

        <div className="border-y border-amber-300 bg-amber-300/90 px-6 py-2.5 text-center">
          <h3 className="text-sm font-bold text-slate-950">
            Profesi yang Cocok &amp; Rekomendasi Level Jabatan (Job Title) :
          </h3>
        </div>
        <div className="px-6 py-5 sm:px-8">
          <p className="text-center text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Bidang / Fungsi Profesi Relevan
          </p>
          <p className="mx-auto mt-1.5 max-w-4xl text-center text-sm font-semibold leading-relaxed text-slate-900">
            {displayedProfessions.join(' · ')}
          </p>

          {entrepreneur.hasPotential && (
            <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50/70 px-4 py-3.5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="text-xs font-bold uppercase tracking-wide text-amber-950">
                  Potensi Entrepreneur / Wirausaha: {entrepreneur.tier} · {entrepreneur.styleLabel}
                </p>
                <span className="font-mono text-xs font-semibold tabular-nums text-amber-800">
                  Indeks Kewirausahaan: {entrepreneur.indexScore}/100
                </span>
              </div>
              <p className="mt-1 text-xs font-semibold text-slate-800">
                Jalur Relevan: {entrepreneur.suggestedTrack}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-slate-700">
                {entrepreneur.rationale}
              </p>
            </div>
          )}

          <div className="mt-5 overflow-hidden rounded-lg border border-slate-200 bg-slate-50/60">
            <div className="grid grid-cols-1 divide-y divide-slate-200 md:grid-cols-3 md:divide-x md:divide-y-0">
              {insight.recommendedJobLevels.map((tier) => (
                <div key={tier.level} className="p-4">
                  <p className="border-b border-slate-200 pb-1.5 text-xs font-bold uppercase tracking-wide text-slate-800">
                    {tier.level}
                  </p>
                  <ul className="mt-2.5 space-y-1.5 text-xs leading-snug text-slate-700">
                    {tier.titles.map((title) => (
                      <li key={title} className="flex items-start gap-2">
                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500" />
                        <span>{title}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* CATATAN: Kepribadian Alami vs Kepribadian Adaptif */}
      <div className="print-break-inside-avoid overflow-hidden rounded-xl border border-slate-300 bg-white">
        <div className="border-b border-amber-300 bg-amber-200/90 px-6 py-2.5 text-center">
          <h2 className="text-sm font-extrabold tracking-wider text-rose-700 sm:text-base">
            CATATAN
          </h2>
        </div>
        <div className="grid grid-cols-1 divide-y divide-slate-200 sm:grid-cols-2 sm:divide-x sm:divide-y-0">
          <div className="flex flex-col">
            <div className="border-b border-amber-400/70 bg-amber-400/90 px-5 py-2 text-center">
              <h3 className="text-xs font-bold tracking-wide text-slate-950 sm:text-sm">
                Kepribadian Alami
              </h3>
            </div>
            <div className="flex-1 bg-slate-100/80 px-6 py-4 text-center text-xs leading-relaxed text-slate-800 sm:text-sm">
              Adalah kepribadian asli seseorang sesuai jati dirinya. Kepribadian ini juga yang
              biasanya muncul ketika stres atau di bawah tekanan. Berperilaku sesuai kepribadian ini
              bisa membuat lebih rileks dan bisa memunculkan potensi maksimal.
            </div>
          </div>

          <div className="flex flex-col">
            <div className="border-b border-sky-600/30 bg-sky-500 px-5 py-2 text-center">
              <h3 className="text-xs font-bold tracking-wide text-white sm:text-sm">
                Kepribadian Adaptif
              </h3>
            </div>
            <div className="flex-1 bg-orange-50/80 px-6 py-4 text-center text-xs leading-relaxed text-slate-800 sm:text-sm">
              Adalah kepribadian yang diperlihatkan ketika merasa diamati atau ketika Anda merasa
              bahwa Anda perlu bersikap tertentu sesuai kondisi. Kepribadian ini tidak alami.
              Seseorang yang terus menerus menunjukkan kepribadian ini dalam waktu lama cenderung
              gampang stres dan tidak bekerja maksimal.
            </div>
          </div>
        </div>
      </div>

      {/* 2 Complementary Comparative Charts: Bar Chart CHANGE & Radar Mask vs Core */}
      <div className="print-break-inside-avoid grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* CHANGE Bar Chart */}
        <div className="rounded-xl border border-slate-200 bg-white p-6">
          <div className="mb-5 flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Komparasi Skor Selisih (CHANGE = M − L)
              </h2>
              <p className="text-xs text-slate-500">
                Nilai positif di atas garis tengah 0 menunjukkan kecenderungan dimensi yang kuat.
              </p>
            </div>
            <span className="font-mono text-xs tabular-nums text-slate-500">Garis Tengah = 0</span>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={changeBarData}
                margin={{ top: 16, right: 16, left: -12, bottom: 4 }}
                barCategoryGap="28%"
              >
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                <XAxis
                  dataKey="dimension"
                  tick={{ fill: '#334155', fontSize: 13, fontWeight: 600 }}
                  axisLine={{ stroke: '#CBD5E1' }}
                  tickLine={false}
                />
                <YAxis
                  domain={[-24, 24]}
                  ticks={[-24, -16, -8, 0, 8, 16, 24]}
                  tick={{ fill: '#64748B', fontSize: 12, fontFamily: 'IBM Plex Mono' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: '#F8FAFC' }}
                  content={({ active, payload }) => {
                    if (!active || !payload || !payload.length) return null;
                    const item = payload[0].payload as (typeof changeBarData)[number];
                    return (
                      <div className="rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 shadow-md">
                        <p className="text-xs font-semibold text-slate-900">{item.fullName}</p>
                        <p className="mt-1 font-mono text-sm font-bold tabular-nums text-slate-900">
                          CHANGE: {formatSignedNumber(item.change)}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-500">
                          Grafik 3: {formatSignedNumber(item.point)} ({item.category})
                        </p>
                      </div>
                    );
                  }}
                />
                <ReferenceLine y={0} stroke="#0F172A" strokeWidth={1.5} />
                <Bar dataKey="change" radius={[5, 5, 5, 5]} maxBarSize={54}>
                  {changeBarData.map((entry) => (
                    <Cell key={entry.dimension} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Radar Chart Comparing Mask (Public) vs Core (Private) */}
        <div className="rounded-xl border border-slate-200 bg-white p-6">
          <div className="mb-5 flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Peta Perbandingan Mask (Public) vs Core (Private)
              </h2>
              <p className="text-xs text-slate-500">
                Membandingkan perilaku kerja yang ditampilkan (G1) dengan sifat asli alami (G2).
              </p>
            </div>
            <div className="flex items-center gap-3 text-[11px] font-medium">
              <span className="inline-flex items-center gap-1 text-emerald-700">
                <span className="h-2 w-2 rounded-full bg-emerald-600" />
                Mask (G1)
              </span>
              <span className="inline-flex items-center gap-1 text-rose-700">
                <span className="h-2 w-2 rounded-full bg-rose-600" />
                Core (G2)
              </span>
            </div>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart cx="50%" cy="50%" outerRadius="74%" data={radarData}>
                <PolarGrid stroke="#CBD5E1" />
                <PolarAngleAxis
                  dataKey="subject"
                  tick={{ fill: '#1E293B', fontSize: 12, fontWeight: 600 }}
                />
                <PolarRadiusAxis
                  angle={45}
                  domain={[0, 100]}
                  tickCount={5}
                  tick={{ fill: '#94A3B8', fontSize: 10, fontFamily: 'IBM Plex Mono' }}
                />
                <Tooltip
                  content={({ active, payload }) => {
                    if (!active || !payload || !payload.length) return null;
                    const item = payload[0].payload as (typeof radarData)[number];
                    return (
                      <div className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 shadow-md">
                        <p className="text-xs font-semibold text-slate-900">{item.subject}</p>
                        <p className="mt-1 font-mono text-xs font-semibold text-emerald-700">
                          Mask (Public): {item.mask}%
                        </p>
                        <p className="font-mono text-xs font-semibold text-rose-700">
                          Core (Private): {item.core}%
                        </p>
                      </div>
                    );
                  }}
                />
                <Radar
                  name="Core / Private Self (G2)"
                  dataKey="core"
                  stroke="#E11D48"
                  fill="#E11D48"
                  fillOpacity={0.14}
                  strokeWidth={2}
                />
                <Radar
                  name="Mask / Public Self (G1)"
                  dataKey="mask"
                  stroke="#059669"
                  fill="#059669"
                  fillOpacity={0.16}
                  strokeWidth={2.25}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Automatic 16-Profile Deep Interpretation + Mask vs Core Dynamics */}
      <div className="print-break-inside-avoid rounded-xl border border-slate-200 bg-white">
        <div className="border-b border-slate-100 p-6 sm:p-8">
          <p className="text-xs font-medium text-slate-500">
            Interpretasi Otomatis 16 Tipe Profil DISC (Berdasarkan Grafik 3 · Mirror)
          </p>
          <div className="mt-1.5 flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <h2 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
              Profil {insight.code}: {insight.archetype}
            </h2>
          </div>
          <p className="mt-1 text-sm font-medium text-slate-600">{insight.tagline}</p>
          <p className="mt-4 max-w-4xl text-sm leading-relaxed text-slate-700 sm:text-[15px]">
            {insight.overview}
          </p>

          {/* Mask vs Core Shift Observation */}
          <div className="mt-5 rounded-lg border border-slate-200 bg-slate-50/80 p-4 text-xs leading-relaxed text-slate-700">
            <strong className="font-semibold text-slate-900">
              Dinamika Mask (G1: {publicInsight.code}) vs Core (G2: {coreInsight.code}):{' '}
            </strong>
            {isConsistentMaskCore ? (
              <span>
                Profil publik dan profil alami peserta selaras (<strong>{insight.code}</strong>).
                Peserta menampilkan perilaku kerja yang autentik tanpa memerlukan energi adaptasi
                berlebih terhadap lingkungan saat ini.
              </span>
            ) : (
              <span>
                Terdapat penyesuaian perilaku dari sifat alami{' '}
                <strong>
                  {coreInsight.code} ({coreInsight.archetype})
                </strong>{' '}
                menuju peran kerja yang ditampilkan{' '}
                <strong>
                  {publicInsight.code} ({publicInsight.archetype})
                </strong>
                . Hal ini menunjukkan peserta sedang aktif beradaptasi dengan tuntutan jabatan atau
                lingkungan kerja saat ini.
              </span>
            )}
          </div>
        </div>

        {/* 3 Structured Analysis Columns */}
        <div className="grid grid-cols-1 divide-y divide-slate-100 lg:grid-cols-3 lg:divide-x lg:divide-y-0">
          <div className="p-6 sm:p-7">
            <h3 className="text-sm font-semibold text-slate-900">01. Kekuatan Utama</h3>
            <p className="mt-1 text-xs text-slate-500">
              Nilai tambah alami yang menonjol dalam peran kerja sehari-hari.
            </p>
            <ul className="mt-4 space-y-3 text-sm leading-relaxed text-slate-700">
              {insight.strengths.map((point, idx) => (
                <li key={idx} className="flex gap-2.5">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-600" />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="p-6 sm:p-7">
            <h3 className="text-sm font-semibold text-slate-900">02. Gaya Komunikasi Efektif</h3>
            <p className="mt-1 text-xs text-slate-500">
              Pendekatan interaksi paling optimal saat bekerja sama dengan profil ini.
            </p>
            <ul className="mt-4 space-y-3 text-sm leading-relaxed text-slate-700">
              {insight.communication.map((point, idx) => (
                <li key={idx} className="flex gap-2.5">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-600" />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="p-6 sm:p-7">
            <h3 className="text-sm font-semibold text-slate-900">
              03. Area Pengembangan (Blind Spots)
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              Hal yang perlu diwaspadai untuk meningkatkan efektivitas kolaborasi.
            </p>
            <ul className="mt-4 space-y-3 text-sm leading-relaxed text-slate-700">
              {insight.blindSpots.map((point, idx) => (
                <li key={idx} className="flex gap-2.5">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-600" />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* Scoring Reference Legend (Helpful in Print & Screen) */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-slate-500">
        <span>
          Metode MMI FORM A (24 Kotak M/L): Grafik 1 (Mask/MOST) · Grafik 2 (Core/LEAST) · Grafik 3
          (Mirror/CHANGE) · Garis Tengah = 0
        </span>
        <span>DISC Behavioral Assessment &amp; Analytics Dashboard · Pembuat: Renny Antikawati</span>
      </div>
    </div>
  );
}
