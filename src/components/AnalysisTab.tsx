import { Copy, Printer, ArrowLeft, ClipboardList, Check } from 'lucide-react';
import { useState } from 'react';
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
import type { AssessmentRecord } from '../types/disc';
import {
  buildTextSummary,
  formatIndonesianDate,
  formatTimestamp,
  getScoreCategory,
  getScorePercentage,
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
          Selesaikan pengisian kuesioner 32 pernyataan terlebih dahulu atau pilih peserta dari
          daftar laporan untuk melihat profil perilaku DISC secara lengkap.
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

  const insight = DISC_PROFILES[record.profileType];

  const barData = DIMENSION_ORDER.map((dim) => {
    const score = record.scores[dim];
    const meta = DIMENSION_META[dim];
    return {
      dimension: dim,
      fullName: `${dim} · ${meta.name}`,
      score,
      percentage: getScorePercentage(score),
      category: getScoreCategory(score),
      fill: meta.hex,
    };
  });

  const radarData = DIMENSION_ORDER.map((dim) => ({
    subject: `${dim} (${DIMENSION_META[dim].name})`,
    score: record.scores[dim],
    midline: 20,
    fullMark: 32,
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
                    {item.participantName} ({item.profileType} · {formatIndonesianDate(item.assessmentDate)})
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
              <span>Laporan Analisis Perilaku DISC</span>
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
            <p className="text-xs font-medium text-slate-500">Tipe Profil Dominan</p>
            <div className="mt-1 flex items-baseline gap-2.5 md:justify-end">
              <span
                className="font-mono text-3xl font-bold tracking-tight"
                style={{ color: DIMENSION_META[insight.primary].hex }}
              >
                {insight.code}
              </span>
              <span className="text-lg font-semibold text-slate-900">{insight.archetype}</span>
            </div>
          </div>
        </div>
      </div>

      {/* 4 Dimension Score Summary Cards */}
      <div className="print-break-inside-avoid grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {DIMENSION_ORDER.map((dim) => {
          const meta = DIMENSION_META[dim];
          const score = record.scores[dim];
          const pct = getScorePercentage(score);
          const category = getScoreCategory(score);

          const categoryTextColor =
            category === 'Tinggi'
              ? 'text-emerald-700'
              : category === 'Sedang'
              ? 'text-amber-700'
              : 'text-slate-500';

          // Position of midline (20 out of 32 = 62.5%)
          const fillPercent = Math.min(100, Math.max(0, (score / 32) * 100));

          return (
            <div key={dim} className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="flex items-baseline justify-between gap-2">
                <div className="flex items-baseline gap-2">
                  <span className="font-mono text-lg font-bold" style={{ color: meta.hex }}>
                    {dim}
                  </span>
                  <span className="text-sm font-semibold text-slate-900">{meta.name}</span>
                </div>
                <span className={`text-xs font-semibold ${categoryTextColor}`}>
                  Kategori {category}
                </span>
              </div>

              <div className="mt-4 flex items-baseline justify-between">
                <div className="flex items-baseline gap-1">
                  <span className="font-mono text-3xl font-bold tabular-nums text-slate-900">
                    {score}
                  </span>
                  <span className="font-mono text-xs text-slate-400">/ 32</span>
                </div>
                <span className="font-mono text-sm font-semibold tabular-nums text-slate-600">
                  {pct}%
                </span>
              </div>

              {/* Score Bar with Midline Indicator at 20 */}
              <div className="relative mt-3.5 h-2 w-full rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{ width: `${fillPercent}%`, backgroundColor: meta.hex }}
                />
                <div
                  title="Batas Tengah (Skor 20)"
                  className="absolute -top-1 h-4 w-0.5 bg-slate-900/50"
                  style={{ left: '62.5%' }}
                />
              </div>

              <div className="mt-2 flex items-center justify-between font-mono text-[11px] tabular-nums text-slate-400">
                <span>Min 8</span>
                <span>Tengah 20</span>
                <span>Maks 32</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* 2 Interactive Charts: Bar Chart + Radar Chart */}
      <div className="print-break-inside-avoid grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Bar Chart */}
        <div className="rounded-xl border border-slate-200 bg-white p-6">
          <div className="mb-5 flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Komparasi Skor Dimensi DISC
              </h2>
              <p className="text-xs text-slate-500">
                Skor mentah (rentang 8–32) dibandingkan dengan garis batas tengah di angka 20.
              </p>
            </div>
            <span className="font-mono text-xs tabular-nums text-slate-500">Batas Tengah = 20</span>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={barData}
                margin={{ top: 18, right: 16, left: -12, bottom: 4 }}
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
                  domain={[0, 32]}
                  ticks={[0, 8, 16, 20, 24, 32]}
                  tick={{ fill: '#64748B', fontSize: 12, fontFamily: 'IBM Plex Mono' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: '#F8FAFC' }}
                  content={({ active, payload }) => {
                    if (!active || !payload || !payload.length) return null;
                    const item = payload[0].payload as (typeof barData)[number];
                    return (
                      <div className="rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 shadow-md">
                        <p className="text-xs font-semibold text-slate-900">{item.fullName}</p>
                        <p className="mt-1 font-mono text-sm font-bold tabular-nums text-slate-900">
                          {item.score} / 32 ({item.percentage}%)
                        </p>
                        <p className="mt-0.5 text-xs text-slate-500">Kategori: {item.category}</p>
                      </div>
                    );
                  }}
                />
                <ReferenceLine
                  y={20}
                  stroke="#0F172A"
                  strokeDasharray="5 4"
                  strokeWidth={1.5}
                  label={{
                    value: 'Batas Tengah (20)',
                    position: 'insideTopRight',
                    fill: '#0F172A',
                    fontSize: 11,
                    fontWeight: 600,
                  }}
                />
                <Bar dataKey="score" radius={[6, 6, 0, 0]} maxBarSize={56}>
                  {barData.map((entry) => (
                    <Cell key={entry.dimension} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Radar Chart */}
        <div className="rounded-xl border border-slate-200 bg-white p-6">
          <div className="mb-5 flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Peta Profil Perilaku DISC</h2>
              <p className="text-xs text-slate-500">
                Visualisasi keseimbangan dan dominansi kecenderungan perilaku antar dimensi.
              </p>
            </div>
            <span className="font-mono text-xs tabular-nums text-slate-500">Skala 0–32</span>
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
                  domain={[0, 32]}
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
                        <p className="mt-0.5 font-mono text-sm font-bold tabular-nums text-slate-900">
                          Skor {item.score} / 32
                        </p>
                      </div>
                    );
                  }}
                />
                <Radar
                  name="Batas Tengah (20)"
                  dataKey="midline"
                  stroke="#94A3B8"
                  strokeDasharray="4 4"
                  fill="none"
                  strokeWidth={1.25}
                />
                <Radar
                  name={record.participantName}
                  dataKey="score"
                  stroke="#0F172A"
                  fill="#0F172A"
                  fillOpacity={0.16}
                  strokeWidth={2.25}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Automatic 16-Profile Deep Interpretation */}
      <div className="print-break-inside-avoid rounded-xl border border-slate-200 bg-white">
        {/* Profile Overview Header */}
        <div className="border-b border-slate-100 p-6 sm:p-8">
          <p className="text-xs font-medium text-slate-500">
            Interpretasi Otomatis 16 Tipe Profil DISC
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
        </div>

        {/* 3 Structured Analysis Columns separated by hairline dividers */}
        <div className="grid grid-cols-1 divide-y divide-slate-100 lg:grid-cols-3 lg:divide-x lg:divide-y-0">
          {/* Kekuatan Utama */}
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

          {/* Gaya Komunikasi Efektif */}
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

          {/* Area Pengembangan (Blind Spots) */}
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
          Keterangan Kategori Skor Dimensi: Tinggi (≥ 24) · Sedang (17–23) · Rendah (≤ 16) · Batas
          Tengah = 20
        </span>
        <span>DISC Behavioral Assessment &amp; Analytics Dashboard · Pembuat: Renny Antikawati</span>
      </div>
    </div>
  );
}
