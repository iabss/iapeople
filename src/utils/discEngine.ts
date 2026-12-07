import { DIMENSION_ORDER, DISC_BLOCKS, DISC_PROFILES } from '../data/discData';
import type {
  AssessmentRecord,
  DiscAnswerMap,
  DiscDimension,
  DiscGraphMetrics,
  DiscScores,
  EntrepreneurAssessment,
  GenderOption,
  ProfileCode,
  ScoreCategory,
} from '../types/disc';

export const STORAGE_KEYS = {
  RECORDS: 'disc_assessment_records_v2_mmi',
  LEGACY_RECORDS: 'disc_assessment_records_v1',
  INITIALIZED: 'disc_assessment_initialized_v2',
  WEBHOOK_URL: 'disc_assessment_webhook_url_v1',
} as const;

export function getTodayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function generateRecordId(): string {
  const now = new Date();
  const datePart = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(
    now.getDate()
  ).padStart(2, '0')}`;
  const randomPart = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `DISC-${datePart}-${randomPart}`;
}

// Kurva konversi standar DISC 24-soal ke skala grafik bipolar (-8 s.d. +8, garis tengah 0)
const MOST_TO_GRAPH1: number[] = [
  -7.5, // 0
  -6.2, // 1
  -4.8, // 2
  -3.5, // 3
  -2.3, // 4
  -1.1, // 5
  0.0,  // 6 (rata-rata 24/4)
  1.2,  // 7
  2.3,  // 8
  3.4,  // 9
  4.4,  // 10
  5.3,  // 11
  6.0,  // 12
  6.6,  // 13
  7.1,  // 14
  7.5,  // 15
  7.8,  // 16
  8.0,  // 17+
];

// Grafik 2 (LEAST / Core Private Self) berskala TERBALIK: semakin kecil Least = semakin kuat sifat asli
const LEAST_TO_GRAPH2: number[] = [
  8.0,  // 0
  6.8,  // 1
  5.4,  // 2
  4.0,  // 3
  2.6,  // 4
  1.3,  // 5
  0.0,  // 6 (rata-rata 24/4)
  -1.2, // 7
  -2.4, // 8
  -3.5, // 9
  -4.6, // 10
  -5.5, // 11
  -6.3, // 12
  -6.9, // 13
  -7.4, // 14
  -7.8, // 15
  -8.0, // 16+
];

// Grafik 3 (CHANGE = MOST - LEAST) simetris terhadap garis tengah 0
const ABS_CHANGE_TO_GRAPH3: number[] = [
  0.0, // 0
  0.8, // 1
  1.5, // 2
  2.2, // 3
  2.9, // 4
  3.5, // 5
  4.1, // 6
  4.7, // 7
  5.2, // 8
  5.7, // 9
  6.2, // 10
  6.6, // 11
  7.0, // 12
  7.3, // 13
  7.5, // 14
  7.7, // 15
  8.0, // 16+
];

export function mapMostToGraph1(rawMost: number): number {
  const idx = Math.max(0, Math.min(MOST_TO_GRAPH1.length - 1, Math.round(rawMost)));
  return MOST_TO_GRAPH1[idx];
}

export function mapLeastToGraph2(rawLeast: number): number {
  const idx = Math.max(0, Math.min(LEAST_TO_GRAPH2.length - 1, Math.round(rawLeast)));
  return LEAST_TO_GRAPH2[idx];
}

export function mapChangeToGraph3(rawChange: number): number {
  const sign = rawChange < 0 ? -1 : 1;
  const absVal = Math.abs(Math.round(rawChange));
  const idx = Math.max(0, Math.min(ABS_CHANGE_TO_GRAPH3.length - 1, absVal));
  const mapped = ABS_CHANGE_TO_GRAPH3[idx] * sign;
  return mapped === 0 ? 0 : mapped;
}

export function graphPointToIntensity(point: number): number {
  const clamped = Math.max(-8, Math.min(8, point));
  return Math.round(((clamped + 8) / 16) * 100);
}

export function computeGraphMetricsFromTotals(
  most: DiscScores,
  least: DiscScores
): DiscGraphMetrics {
  const change: DiscScores = {
    D: most.D - least.D,
    I: most.I - least.I,
    S: most.S - least.S,
    C: most.C - least.C,
  };

  const graph1: DiscScores = {
    D: mapMostToGraph1(most.D),
    I: mapMostToGraph1(most.I),
    S: mapMostToGraph1(most.S),
    C: mapMostToGraph1(most.C),
  };

  const graph2: DiscScores = {
    D: mapLeastToGraph2(least.D),
    I: mapLeastToGraph2(least.I),
    S: mapLeastToGraph2(least.S),
    C: mapLeastToGraph2(least.C),
  };

  const graph3: DiscScores = {
    D: mapChangeToGraph3(change.D),
    I: mapChangeToGraph3(change.I),
    S: mapChangeToGraph3(change.S),
    C: mapChangeToGraph3(change.C),
  };

  const intensity: DiscScores = {
    D: graphPointToIntensity(graph3.D),
    I: graphPointToIntensity(graph3.I),
    S: graphPointToIntensity(graph3.S),
    C: graphPointToIntensity(graph3.C),
  };

  return { most, least, change, graph1, graph2, graph3, intensity };
}

export function calculateMmiScores(answers: DiscAnswerMap): DiscGraphMetrics {
  const most: DiscScores = { D: 0, I: 0, S: 0, C: 0 };
  const least: DiscScores = { D: 0, I: 0, S: 0, C: 0 };

  for (const block of DISC_BLOCKS) {
    const entry = answers[block.id];
    if (!entry) continue;
    if (entry.most !== null && entry.most >= 0 && entry.most <= 3) {
      const opt = block.options[entry.most];
      if (opt) most[opt.dimension] += 1;
    }
    if (entry.least !== null && entry.least >= 0 && entry.least <= 3) {
      const opt = block.options[entry.least];
      if (opt) least[opt.dimension] += 1;
    }
  }

  return computeGraphMetricsFromTotals(most, least);
}

export function getRecordMetrics(record: AssessmentRecord): DiscGraphMetrics {
  if (record.testFormat === 'LEGACY_LIKERT') {
    // Graceful adaptation for older Likert records (8..32) so charts still render cleanly
    const mapLegacyPoint = (val: number) =>
      Number(Math.max(-8, Math.min(8, ((val - 20) / 12) * 8)).toFixed(1));
    const g: DiscScores = {
      D: mapLegacyPoint(record.scores.D),
      I: mapLegacyPoint(record.scores.I),
      S: mapLegacyPoint(record.scores.S),
      C: mapLegacyPoint(record.scores.C),
    };
    const intensity: DiscScores = {
      D: graphPointToIntensity(g.D),
      I: graphPointToIntensity(g.I),
      S: graphPointToIntensity(g.S),
      C: graphPointToIntensity(g.C),
    };
    return {
      most: record.mostScores,
      least: record.leastScores,
      change: record.changeScores,
      graph1: g,
      graph2: g,
      graph3: g,
      intensity,
    };
  }
  return computeGraphMetricsFromTotals(record.mostScores, record.leastScores);
}

export function getGraphPointCategory(point: number): ScoreCategory {
  if (point >= 2.0) return 'Tinggi';
  if (point >= -1.9) return 'Sedang';
  return 'Rendah';
}

export function getScoreCategory(intensityOrChange: number): ScoreCategory {
  if (intensityOrChange >= 63) return 'Tinggi';
  if (intensityOrChange >= 38) return 'Sedang';
  return 'Rendah';
}

export function determineProfileFromGraph(graph: DiscScores): ProfileCode {
  const ranked: Array<{ dim: DiscDimension; value: number }> = DIMENSION_ORDER.map((dim) => ({
    dim,
    value: graph[dim],
  })).sort((a, b) => {
    if (b.value !== a.value) return b.value - a.value;
    return DIMENSION_ORDER.indexOf(a.dim) - DIMENSION_ORDER.indexOf(b.dim);
  });

  const first = ranked[0];
  const second = ranked[1];

  // Jika dimensi kedua berada di bawah garis tengah (<= 0) atau terpaut jauh (>= 2.5 poin) -> profil tunggal
  if (second.value <= 0 || first.value - second.value >= 2.5) {
    return first.dim;
  }

  return `${first.dim}${second.dim}` as ProfileCode;
}

export function evaluateEntrepreneurPotential(record: AssessmentRecord): EntrepreneurAssessment {
  const metrics = getRecordMetrics(record);
  const dEff = metrics.graph3.D * 0.65 + metrics.graph2.D * 0.35;
  const iEff = metrics.graph3.I * 0.65 + metrics.graph2.I * 0.35;
  const sEff = metrics.graph3.S * 0.65 + metrics.graph2.S * 0.35;
  const cEff = metrics.graph3.C * 0.65 + metrics.graph2.C * 0.35;

  const dPct = ((Math.max(-8, Math.min(8, dEff)) + 8) / 16) * 100;
  const iPct = ((Math.max(-8, Math.min(8, iEff)) + 8) / 16) * 100;
  const balanceBonus = Math.max(0, 100 - Math.abs(cEff) * 5);
  const indexScore = Math.max(
    0,
    Math.min(100, Math.round(dPct * 0.58 + iPct * 0.32 + balanceBonus * 0.1))
  );

  const isVeryHigh =
    (dEff >= 2.5 && iEff >= 1.0) ||
    dEff >= 4.0 ||
    ((record.profileType === 'DI' || record.profileType === 'ID' || record.profileType === 'D') &&
      dEff >= 1.5);

  const isPotential =
    isVeryHigh ||
    dEff >= 1.5 ||
    (iEff >= 3.0 && dEff >= 0) ||
    ((record.profileType === 'DC' ||
      record.profileType === 'DS' ||
      record.profileType === 'IC' ||
      record.profileType === 'CD') &&
      (dEff >= 0.8 || iEff >= 2.0));

  if (!isPotential) {
    return {
      hasPotential: false,
      tier: 'Berkembang',
      indexScore,
      styleLabel: 'Profesional Spesialis / Korporasi',
      suggestedTrack: 'Peran Profesional & Ahli Fungsional',
      rationale:
        'Profil saat ini lebih optimal bertumbuh pada peran fungsional/korporasi terstruktur dibanding pengambilan risiko wirausaha mandiri.',
    };
  }

  let styleLabel = 'Independent Results-Driven Entrepreneur';
  let suggestedTrack = 'Founder / Business Owner / Intrapreneur Unit Bisnis';
  let rationale =
    'Skor Dominansi (D) yang menonjol menunjukkan kemandirian kuat, keberanian mengambil risiko terukur, serta fokus tinggi pada pencapaian hasil dan profit.';

  if (dEff >= 2.0 && iEff >= 1.5) {
    styleLabel = 'Visionary & Growth Entrepreneur';
    suggestedTrack = 'Founder / Business Owner / Intrapreneur Ekspansi Bisnis';
    rationale =
      'Kombinasi Dominansi (D) dan Pengaruh (I) yang kuat mencerminkan keberanian mengambil keputusan cepat sekaligus kemampuan menjual visi, membangun jejaring, dan menggerakkan pasar.';
  } else if (dEff >= 1.5 && cEff >= 0.5) {
    styleLabel = 'Strategic & System Entrepreneur';
    suggestedTrack = 'Founder Berbasis Solusi / Business Owner / Head of New Venture';
    rationale =
      'Perpaduan ketegasan hasil (D) dan ketajaman analitis (C) sangat ideal untuk merintis bisnis berbasis sistem, perhitungan risiko matang, dan efisiensi biaya.';
  } else if (dEff >= 1.5 && sEff >= 0.5) {
    styleLabel = 'Operational & Execution Entrepreneur';
    suggestedTrack = 'Business Owner Operasional / Pemilik Bisnis Distribusi & Franchise';
    rationale =
      'Kombinasi dorongan target (D) dan ketekunan eksekusi (S) mendukung pembangunan usaha yang tangguh, terkelola konsisten, dan bertahan jangka panjang.';
  } else if (iEff >= 2.0) {
    styleLabel = 'Commercial & Creative Entrepreneur';
    suggestedTrack = 'Agency / Brand Founder / Business Partner / Konsultan Independen';
    rationale =
      'Kekuatan persuasi dan jejaring sosial (I) yang tinggi disertai inisiatif bisnis memberikan modal besar untuk membangun usaha berbasis layanan, brand, dan kemitraan.';
  }

  return {
    hasPotential: true,
    tier: isVeryHigh ? 'Sangat Potensial' : 'Potensial',
    indexScore,
    styleLabel,
    suggestedTrack,
    rationale,
  };
}

export function countCompletedBlocks(answers: DiscAnswerMap): number {
  let count = 0;
  for (const block of DISC_BLOCKS) {
    const ans = answers[block.id];
    if (
      ans &&
      ans.most !== null &&
      ans.least !== null &&
      ans.most !== ans.least
    ) {
      count += 1;
    }
  }
  return count;
}

export function formatSignedNumber(val: number): string {
  if (val > 0) return `+${val}`;
  return String(val);
}

// Bangun 24 jawaban M/L realistis untuk simulasi uji coba cepat
function buildWeightedMmiAnswers(
  weights: Record<DiscDimension, number>,
  randomness = 0.55
): DiscAnswerMap {
  const answers: DiscAnswerMap = {};

  for (const block of DISC_BLOCKS) {
    const scored = block.options.map((opt) => ({
      index: opt.index,
      val: weights[opt.dimension] + (Math.random() - 0.5) * randomness,
    }));
    scored.sort((a, b) => b.val - a.val);
    answers[block.id] = {
      most: scored[0].index,
      least: scored[scored.length - 1].index,
    };
  }

  return answers;
}

export function generateSimulatedAnswers(): DiscAnswerMap {
  const presets: Array<Record<DiscDimension, number>> = [
    { D: 1.0, I: 0.72, S: 0.25, C: 0.35 }, // DI
    { D: 0.35, I: 1.0, S: 0.65, C: 0.2 }, // IS
    { D: 0.2, I: 0.3, S: 0.95, C: 0.8 }, // SC
    { D: 0.85, I: 0.18, S: 0.3, C: 0.95 }, // CD
    { D: 1.0, I: 0.35, S: 0.25, C: 0.4 }, // D
    { D: 0.25, I: 0.8, S: 0.95, C: 0.35 }, // SI
    { D: 0.3, I: 0.9, S: 0.22, C: 0.82 }, // IC
    { D: 0.9, I: 0.25, S: 0.78, C: 0.32 }, // DS
  ];
  const chosen = presets[Math.floor(Math.random() * presets.length)];
  return buildWeightedMmiAnswers(chosen, 0.5);
}

export function createSampleRecords(): AssessmentRecord[] {
  const sampleSpecs: Array<{
    id: string;
    daysAgo: number;
    hour: number;
    name: string;
    gender: GenderOption;
    role: string;
    weights: Record<DiscDimension, number>;
  }> = [
    {
      id: 'DISC-20261201-A104',
      daysAgo: 5,
      hour: 9,
      name: 'Aditya Pratama',
      gender: 'Pria',
      role: 'VP Operasional & Strategi',
      weights: { D: 1.0, I: 0.78, S: 0.2, C: 0.35 },
    },
    {
      id: 'DISC-20261202-B219',
      daysAgo: 4,
      hour: 11,
      name: 'Nadia Kusumawardhani',
      gender: 'Wanita',
      role: 'Manajer Pengembangan Bisnis',
      weights: { D: 0.4, I: 1.0, S: 0.72, C: 0.2 },
    },
    {
      id: 'DISC-20261203-C342',
      daysAgo: 3,
      hour: 14,
      name: 'Rendra Wijaya',
      gender: 'Pria',
      role: 'Lead Quality Assurance & Audit',
      weights: { D: 0.35, I: 0.18, S: 0.65, C: 1.0 },
    },
    {
      id: 'DISC-20261204-D488',
      daysAgo: 2,
      hour: 10,
      name: 'Siti Rahmawati',
      gender: 'Wanita',
      role: 'People Partner / HRD',
      weights: { D: 0.2, I: 0.7, S: 1.0, C: 0.45 },
    },
    {
      id: 'DISC-20261205-E591',
      daysAgo: 1,
      hour: 15,
      name: 'Budi Santoso',
      gender: 'Pria',
      role: 'Kepala Keuangan & Risiko',
      weights: { D: 0.9, I: 0.18, S: 0.32, C: 0.95 },
    },
  ];

  return sampleSpecs.map((spec) => {
    const dt = new Date();
    dt.setDate(dt.getDate() - spec.daysAgo);
    dt.setHours(spec.hour, 25, 0, 0);
    const y = dt.getFullYear();
    const m = String(dt.getMonth() + 1).padStart(2, '0');
    const d = String(dt.getDate()).padStart(2, '0');

    const answers = buildWeightedMmiAnswers(spec.weights, 0.35);
    const metrics = calculateMmiScores(answers);

    return {
      id: spec.id,
      timestamp: dt.toISOString(),
      participantName: spec.name,
      gender: spec.gender,
      roleDepartment: spec.role,
      assessmentDate: `${y}-${m}-${d}`,
      testFormat: 'MMI_FORM_A',
      mostScores: metrics.most,
      leastScores: metrics.least,
      changeScores: metrics.change,
      scores: metrics.intensity,
      profileType: determineProfileFromGraph(metrics.graph3),
      publicProfileType: determineProfileFromGraph(metrics.graph1),
      coreProfileType: determineProfileFromGraph(metrics.graph2),
      answers,
    };
  });
}

export const SAMPLE_RECORD_IDS = new Set([
  'DISC-20261201-A104',
  'DISC-20261202-B219',
  'DISC-20261203-C342',
  'DISC-20261204-D488',
  'DISC-20261205-E591',
]);

export function loadStoredRecords(): AssessmentRecord[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.RECORDS);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return (parsed as AssessmentRecord[]).filter(
          (r) => !SAMPLE_RECORD_IDS.has(r.id) && r.testFormat === 'MMI_FORM_A'
        );
      }
    }
    return [];
  } catch {
    return [];
  }
}

export function saveStoredRecords(records: AssessmentRecord[]): void {
  localStorage.setItem(STORAGE_KEYS.RECORDS, JSON.stringify(records));
  localStorage.setItem(STORAGE_KEYS.INITIALIZED, 'true');
}

export function formatIndonesianDate(isoDate: string): string {
  if (!isoDate) return '-';
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  const [year, month, day] = parts.map(Number);
  const date = new Date(year, month - 1, day);
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function formatTimestamp(isoTimestamp: string): string {
  try {
    const date = new Date(isoTimestamp);
    return new Intl.DateTimeFormat('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  } catch {
    return isoTimestamp;
  }
}

export function buildTextSummary(record: AssessmentRecord): string {
  const insight = DISC_PROFILES[record.profileType];
  const publicInsight = DISC_PROFILES[record.publicProfileType];
  const coreInsight = DISC_PROFILES[record.coreProfileType];
  const metrics = getRecordMetrics(record);

  const lines = [
    '====================================================',
    'LAPORAN ANALISIS PERILAKU DISC (MMI FORM A · 24 SOAL)',
    '====================================================',
    `ID Laporan      : ${record.id}`,
    `Nama Peserta    : ${record.participantName}`,
    `Jenis Kelamin   : ${record.gender || '-'}`,
    `Jabatan/Divisi  : ${record.roleDepartment || '-'}`,
    `Tanggal Asesmen : ${formatIndonesianDate(record.assessmentDate)}`,
    '',
    'TABEL TALLY SKOR (MOST / LEAST / CHANGE):',
    `  MOST (M)     : D=${metrics.most.D}, I=${metrics.most.I}, S=${metrics.most.S}, C=${metrics.most.C} (Total 24)`,
    `  LEAST (L)    : D=${metrics.least.D}, I=${metrics.least.I}, S=${metrics.least.S}, C=${metrics.least.C} (Total 24)`,
    `  CHANGE (M-L) : D=${formatSignedNumber(metrics.change.D)}, I=${formatSignedNumber(metrics.change.I)}, S=${formatSignedNumber(metrics.change.S)}, C=${formatSignedNumber(metrics.change.C)}`,
    '',
    'RINGKASAN 3 GRAFIK KLASIK DISC (Garis Tengah = 0, Skala -8 s.d. +8):',
    `  Grafik 1 · Mask / Public Self (MOST)       : ${publicInsight.code} — ${publicInsight.classicalPattern} (${publicInsight.archetype})`,
    `  Grafik 2 · Core / Private Self (LEAST)     : ${coreInsight.code} — ${coreInsight.classicalPattern} (${coreInsight.archetype})`,
    `  Grafik 3 · Mirror / Perceived Self (CHANGE): ${insight.code} — ${insight.classicalPattern} (${insight.archetype})`,
    '',
    'GAMBARAN KEPRIBADIAN:',
    `  1. Kepribadian yang biasa ditunjukan (${publicInsight.classicalPattern} · G1):`,
    ...publicInsight.traits.map((t) => `     - ${t}`),
    `  2. Kepribadian ketika dibawah tekanan (${coreInsight.classicalPattern} · G2):`,
    ...coreInsight.underPressureTraits.map((t) => `     - ${t}`),
    `  3. Kepribadian asli yang tersembunyi (${insight.classicalPattern} · G3):`,
    ...insight.traits.map((t) => `     - ${t}`),
    '',
    `DESKRIPSI KEPRIBADIAN (${insight.classicalPattern} · ${insight.code}):`,
    insight.personalityDescription,
    '',
    'PROFESI YANG COCOK:',
    `  ${[
      ...insight.suitableProfessions,
      ...(evaluateEntrepreneurPotential(record).hasPotential
        ? [`Entrepreneur / Business Owner (${evaluateEntrepreneurPotential(record).styleLabel})`]
        : []),
    ].join(', ')}.`,
    '',
    ...(evaluateEntrepreneurPotential(record).hasPotential
      ? [
          `POTENSI ENTREPRENEUR / WIRAUSAHA: ${evaluateEntrepreneurPotential(record).tier} (${evaluateEntrepreneurPotential(record).styleLabel})`,
          `  Jalur: ${evaluateEntrepreneurPotential(record).suggestedTrack}`,
          `  Catatan: ${evaluateEntrepreneurPotential(record).rationale}`,
          '',
        ]
      : []),
    'REKOMENDASI LEVEL & JOB TITLE:',
    ...insight.recommendedJobLevels.map(
      (tier) => `  • ${tier.level}: ${tier.titles.join(', ')}`
    ),
    '',
    'KEKUATAN UTAMA:',
    ...insight.strengths.map((s) => `  • ${s}`),
    '',
    'GAYA KOMUNIKASI EFEKTIF:',
    ...insight.communication.map((c) => `  • ${c}`),
    '',
    'AREA PENGEMBANGAN (BLIND SPOTS):',
    ...insight.blindSpots.map((b) => `  • ${b}`),
    '',
    'CATATAN:',
    '  • Kepribadian Alami: Adalah kepribadian asli seseorang sesuai jati dirinya. Kepribadian ini juga yang biasanya muncul ketika stres atau di bawah tekanan. Berperilaku sesuai kepribadian ini bisa membuat lebih rileks dan bisa memunculkan potensi maksimal.',
    '  • Kepribadian Adaptif: Adalah kepribadian yang diperlihatkan ketika merasa diamati atau ketika Anda merasa bahwa Anda perlu bersikap tertentu sesuai kondisi. Kepribadian ini tidak alami. Seseorang yang terus menerus menunjukkan kepribadian ini dalam waktu lama cenderung gampang stres dan tidak bekerja maksimal.',
    '',
    '----------------------------------------------------',
    'DISC Behavioral Assessment & Analytics Dashboard',
    'Pembuat: Renny Antikawati',
  ];
  return lines.join('\n');
}

function escapeCsvCell(value: string | number): string {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildCsvContent(records: AssessmentRecord[]): string {
  const blockHeaders: string[] = [];
  for (let b = 1; b <= 24; b++) {
    blockHeaders.push(`No${b}_M`, `No${b}_L`);
  }

  const headers = [
    'No',
    'ID',
    'Timestamp',
    'Nama Lengkap',
    'Jenis Kelamin',
    'Jabatan/Divisi/Instansi',
    'Tanggal Asesmen',
    'Format Tes',
    'MOST D',
    'MOST I',
    'MOST S',
    'MOST C',
    'LEAST D',
    'LEAST I',
    'LEAST S',
    'LEAST C',
    'CHANGE D',
    'CHANGE I',
    'CHANGE S',
    'CHANGE C',
    'Profil Mask (G1)',
    'Profil Core (G2)',
    'Profil Mirror (G3)',
    'Pola Klasik',
    'Arketipe Profil',
    'Rekomendasi Profesi',
    'Rekomendasi Level Jabatan',
    'Potensi Entrepreneur',
    ...blockHeaders,
  ];

  const rows = records.map((rec, index) => {
    const insight = DISC_PROFILES[rec.profileType];
    const entrepreneur = evaluateEntrepreneurPotential(rec);
    const professionsList = entrepreneur.hasPotential
      ? [...insight.suitableProfessions, 'Entrepreneur / Business Owner']
      : insight.suitableProfessions;
    const jobLevelsText = insight.recommendedJobLevels
      .map((tier) => `${tier.level}: ${tier.titles.join(', ')}`)
      .join(' | ');
    const entrepreneurText = entrepreneur.hasPotential
      ? `${entrepreneur.tier} (${entrepreneur.styleLabel})`
      : '-';
    const blockValues: Array<string | number> = [];
    for (let b = 1; b <= 24; b++) {
      const ans = rec.answers[b];
      if (ans && ans.most !== null && ans.least !== null) {
        const block = DISC_BLOCKS[b - 1];
        const mDim = block?.options[ans.most]?.dimension ?? '';
        const lDim = block?.options[ans.least]?.dimension ?? '';
        blockValues.push(`${ans.most + 1}(${mDim})`, `${ans.least + 1}(${lDim})`);
      } else {
        blockValues.push('', '');
      }
    }

    return [
      index + 1,
      rec.id,
      rec.timestamp,
      rec.participantName,
      rec.gender || '',
      rec.roleDepartment || '',
      rec.assessmentDate,
      rec.testFormat === 'MMI_FORM_A' ? 'MMI Form A (24 M/L)' : 'Legacy Likert',
      rec.mostScores.D,
      rec.mostScores.I,
      rec.mostScores.S,
      rec.mostScores.C,
      rec.leastScores.D,
      rec.leastScores.I,
      rec.leastScores.S,
      rec.leastScores.C,
      rec.changeScores.D,
      rec.changeScores.I,
      rec.changeScores.S,
      rec.changeScores.C,
      rec.publicProfileType,
      rec.coreProfileType,
      rec.profileType,
      insight.classicalPattern,
      insight.archetype,
      professionsList.join(', '),
      jobLevelsText,
      entrepreneurText,
      ...blockValues,
    ]
      .map(escapeCsvCell)
      .join(',');
  });

  return '\uFEFF' + [headers.map(escapeCsvCell).join(','), ...rows].join('\r\n');
}

export function exportRecordsToCSV(records: AssessmentRecord[]): void {
  const csvContent = buildCsvContent(records);
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `Rekap_Asesmen_DISC_MMI_${getTodayIsoDate()}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function isValidWebhookUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export async function sendRecordToWebhook(
  webhookUrl: string,
  record: AssessmentRecord
): Promise<{ ok: boolean; message: string }> {
  if (!isValidWebhookUrl(webhookUrl)) {
    return { ok: false, message: 'URL Webhook tidak valid.' };
  }

  const insight = DISC_PROFILES[record.profileType];
  const entrepreneur = evaluateEntrepreneurPotential(record);
  const professionsList = entrepreneur.hasPotential
    ? [...insight.suitableProfessions, 'Entrepreneur / Business Owner']
    : insight.suitableProfessions;
  const payload = {
    type: 'ASSESSMENT_SUBMISSION',
    id: record.id,
    timestamp: record.timestamp,
    participantName: record.participantName,
    gender: record.gender,
    roleDepartment: record.roleDepartment,
    assessmentDate: record.assessmentDate,
    testFormat: record.testFormat,
    mostScores: record.mostScores,
    leastScores: record.leastScores,
    changeScores: record.changeScores,
    scores: record.scores,
    publicProfileType: record.publicProfileType,
    coreProfileType: record.coreProfileType,
    profileType: record.profileType,
    classicalPattern: insight.classicalPattern,
    archetype: insight.archetype,
    suitableProfessions: professionsList.join(', '),
    recommendedJobLevels: insight.recommendedJobLevels
      .map((tier) => `${tier.level}: ${tier.titles.join(', ')}`)
      .join(' | '),
    entrepreneurPotential: entrepreneur.hasPotential
      ? `${entrepreneur.tier} (${entrepreneur.styleLabel})`
      : '-',
    answers: record.answers,
  };

  try {
    await fetch(webhookUrl.trim(), {
      method: 'POST',
      mode: 'no-cors',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: JSON.stringify(payload),
    });
    return {
      ok: true,
      message: 'Permintaan kirim data telah diteruskan ke Google Apps Script.',
    };
  } catch {
    return {
      ok: false,
      message: 'Gagal menghubungi endpoint Webhook. Periksa koneksi atau URL Web App Anda.',
    };
  }
}

export async function testWebhookConnection(
  webhookUrl: string
): Promise<{ ok: boolean; message: string }> {
  if (!isValidWebhookUrl(webhookUrl)) {
    return {
      ok: false,
      message: 'Masukkan URL Web App Google Apps Script yang valid (diawali https://).',
    };
  }

  try {
    await fetch(webhookUrl.trim(), {
      method: 'POST',
      mode: 'no-cors',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: JSON.stringify({
        type: 'TEST_CONNECTION',
        timestamp: new Date().toISOString(),
      }),
    });
    return {
      ok: true,
      message:
        'Permintaan uji berhasil dikirim ke endpoint Webhook. Pastikan deployment Web App disetel ke "Anyone" agar data tercatat di Google Sheets.',
    };
  } catch {
    return {
      ok: false,
      message: 'Koneksi ke URL Webhook gagal. Periksa kembali alamat URL dan akses jaringan.',
    };
  }
}
