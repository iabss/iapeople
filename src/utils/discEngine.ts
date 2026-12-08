import { DIMENSION_ORDER, DISC_BLOCKS, DISC_PROFILES } from '../data/discData';
import { PEOPLE_STRENGTH_PROFILES } from '../data/peopleInsights';
import type {
  AssessmentRecord,
  BehavioralIndicators,
  CircumplexPoint,
  CircumplexPriorityKey,
  CircumplexPriorityMeta,
  CurrentRoleFitStatus,
  DiscAnswerMap,
  DiscDimension,
  DiscGraphMetrics,
  DiscScores,
  EntrepreneurAssessment,
  GenderOption,
  IndividualLeadershipProfile,
  JobPriorityItem,
  JobRecommendationEvaluation,
  LeadershipFactorLevel,
  LeadershipFactorScore,
  PeopleOrientationMetrics,
  PersonalCircumplexReport,
  ProfileCode,
  ProfileValidityAssessment,
  RecommendedJobLevel,
  RoleScopeType,
  ScoreCategory,
  SocialEnergyType,
  TeamCircumplexEntry,
  TeamCircumplexSummary,
  ThreeGraphReadingConclusion,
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

// Tabel konversi norma MMI FORM A (24 soal) spesifik per dimensi ke skala grafik bipolar (-8 s.d. +8, garis tengah = 0).
// Setiap dimensi (D, I, S, C) memiliki garis tengah (0.0) dan kemiringan kurva tersendiri sesuai karakteristik item MMI Form A
// (total garis tengah 4 dimensi: MOST = 24.0, LEAST = 24.0, CHANGE = 0.0 agar bebas bias populasi).
const MOST_NORM_TABLE: Record<DiscDimension, number[]> = {
  // Garis tengah 0 berada di sekitar raw MOST 5.5
  D: [-8.0, -6.5, -5.0, -3.5, -2.1, -0.7, 0.7, 2.0, 3.2, 4.3, 5.2, 6.0, 6.6, 7.1, 7.5, 7.8, 8.0],
  // Garis tengah 0 berada di sekitar raw MOST 5.5
  I: [-8.0, -6.4, -4.8, -3.3, -1.9, -0.6, 0.8, 2.1, 3.3, 4.4, 5.3, 6.1, 6.7, 7.2, 7.6, 7.9, 8.0],
  // Garis tengah 0 berada di sekitar raw MOST 6.5
  S: [-8.0, -6.9, -5.7, -4.4, -3.1, -1.8, -0.6, 0.6, 1.8, 3.0, 4.1, 5.0, 5.8, 6.5, 7.1, 7.6, 7.9, 8.0],
  // Garis tengah 0 berada di sekitar raw MOST 6.5
  C: [-8.0, -6.8, -5.6, -4.3, -3.0, -1.7, -0.5, 0.7, 1.9, 3.1, 4.2, 5.1, 5.9, 6.6, 7.2, 7.6, 7.9, 8.0],
};

// Grafik 2 (LEAST / Core Private Self) berskala TERBALIK: semakin kecil Least = semakin kuat sifat asli
const LEAST_NORM_TABLE: Record<DiscDimension, number[]> = {
  // Garis tengah 0 berada di sekitar raw LEAST 6.5
  D: [8.0, 7.0, 5.8, 4.5, 3.2, 1.9, 0.6, -0.6, -1.8, -3.0, -4.1, -5.1, -6.0, -6.7, -7.3, -7.7, -8.0],
  // Garis tengah 0 berada di sekitar raw LEAST 6.5
  I: [8.0, 6.9, 5.7, 4.4, 3.1, 1.8, 0.5, -0.7, -1.9, -3.1, -4.2, -5.2, -6.1, -6.8, -7.4, -7.8, -8.0],
  // Garis tengah 0 berada di sekitar raw LEAST 5.5
  S: [8.0, 6.5, 5.0, 3.5, 2.0, 0.6, -0.8, -2.1, -3.3, -4.4, -5.4, -6.2, -6.9, -7.4, -7.8, -8.0],
  // Garis tengah 0 berada di sekitar raw LEAST 5.5
  C: [8.0, 6.6, 5.1, 3.6, 2.1, 0.7, -0.7, -2.0, -3.2, -4.3, -5.3, -6.1, -6.8, -7.3, -7.7, -8.0],
};

// Grafik 3 (CHANGE = MOST - LEAST / Mirror Perceived Self) berbasis selisih terkalibrasi per dimensi
// Offset garis tengah: D=-1, I=-1, S=+1, C=+1 (jumlah offset = 0)
const CHANGE_MIDLINE_OFFSET: Record<DiscDimension, number> = {
  D: -1,
  I: -1,
  S: 1,
  C: 1,
};

const ABS_CHANGE_NORM_CURVE: number[] = [
  0.0, // 0
  0.7, // 1
  1.4, // 2
  2.1, // 3
  2.8, // 4
  3.5, // 5
  4.1, // 6
  4.7, // 7
  5.3, // 8
  5.8, // 9
  6.3, // 10
  6.7, // 11
  7.1, // 12
  7.4, // 13
  7.7, // 14
  7.9, // 15
  8.0, // 16+
];

export function mapMostToGraph1(rawMost: number, dimension: DiscDimension = 'D'): number {
  const table = MOST_NORM_TABLE[dimension];
  const idx = Math.max(0, Math.min(table.length - 1, Math.round(rawMost)));
  return table[idx];
}

export function mapLeastToGraph2(rawLeast: number, dimension: DiscDimension = 'D'): number {
  const table = LEAST_NORM_TABLE[dimension];
  const idx = Math.max(0, Math.min(table.length - 1, Math.round(rawLeast)));
  return table[idx];
}

export function mapChangeToGraph3(rawChange: number, dimension: DiscDimension = 'D'): number {
  const adjusted = Math.round(rawChange) - CHANGE_MIDLINE_OFFSET[dimension];
  const sign = adjusted < 0 ? -1 : 1;
  const absVal = Math.abs(adjusted);
  const idx = Math.max(0, Math.min(ABS_CHANGE_NORM_CURVE.length - 1, absVal));
  const mapped = ABS_CHANGE_NORM_CURVE[idx] * sign;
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
    D: mapMostToGraph1(most.D, 'D'),
    I: mapMostToGraph1(most.I, 'I'),
    S: mapMostToGraph1(most.S, 'S'),
    C: mapMostToGraph1(most.C, 'C'),
  };

  const graph2: DiscScores = {
    D: mapLeastToGraph2(least.D, 'D'),
    I: mapLeastToGraph2(least.I, 'I'),
    S: mapLeastToGraph2(least.S, 'S'),
    C: mapLeastToGraph2(least.C, 'C'),
  };

  const graph3: DiscScores = {
    D: mapChangeToGraph3(change.D, 'D'),
    I: mapChangeToGraph3(change.I, 'I'),
    S: mapChangeToGraph3(change.S, 'S'),
    C: mapChangeToGraph3(change.C, 'C'),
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

export function determineProfileFromGraph(
  graph: DiscScores,
  tieBreaker?: DiscScores
): ProfileCode {
  const ranked: Array<{ dim: DiscDimension; value: number }> = DIMENSION_ORDER.map((dim) => ({
    dim,
    value: graph[dim],
  })).sort((a, b) => {
    if (b.value !== a.value) return b.value - a.value;
    if (tieBreaker && tieBreaker[b.dim] !== tieBreaker[a.dim]) {
      return tieBreaker[b.dim] - tieBreaker[a.dim];
    }
    return DIMENSION_ORDER.indexOf(a.dim) - DIMENSION_ORDER.indexOf(b.dim);
  });

  const first = ranked[0];
  const second = ranked[1];

  // Aturan klasik DISC MMI Form A (berbasis garis tengah = 0):
  // 1. Jika hanya 1 dimensi di atas garis tengah (dimensi ke-2 <= 0) -> profil tunggal (1 huruf)
  if (second.value <= 0) {
    return first.dim;
  }

  // 2. Jika dimensi ke-2 hanya tipis di atas garis tengah (< 1.0) dan terpaut >= 2.0 poin -> profil tunggal
  if (second.value < 1.0 && first.value - second.value >= 2.0) {
    return first.dim;
  }

  // 3. Jika dimensi utama ekstrem (>= 6.5) sementara dimensi ke-2 relatif kecil (< 1.5) -> profil tunggal
  if (first.value >= 6.5 && second.value < 1.5) {
    return first.dim;
  }

  // Kedua dimensi jelas berada di atas garis tengah -> profil kombinasi 2 huruf
  return `${first.dim}${second.dim}` as ProfileCode;
}

export function resolveThreeGraphProfiles(metrics: DiscGraphMetrics): {
  publicProfileType: ProfileCode;
  coreProfileType: ProfileCode;
  profileType: ProfileCode;
} {
  return {
    publicProfileType: determineProfileFromGraph(metrics.graph1, metrics.most),
    coreProfileType: determineProfileFromGraph(metrics.graph2, {
      D: -metrics.least.D,
      I: -metrics.least.I,
      S: -metrics.least.S,
      C: -metrics.least.C,
    }),
    profileType: determineProfileFromGraph(metrics.graph3, metrics.graph2),
  };
}

export function evaluateProfileValidity(record: AssessmentRecord): ProfileValidityAssessment {
  const metrics = getRecordMetrics(record);

  if (record.testFormat === 'LEGACY_LIKERT') {
    const vals = DIMENSION_ORDER.map((d) => metrics.graph3[d]);
    const spread = Number((Math.max(...vals) - Math.min(...vals)).toFixed(1));
    return {
      status: 'Arsip Format Lama',
      confidenceScore: 55,
      adaptationIndex: 0,
      adaptationLevel: 'Rendah (Autentik)',
      profileSpread: spread,
      ambivalentDimensions: [],
      notes: [
        'Data berasal dari format kuesioner lama (Skala 1–4) sebelum MMI Form A sehingga belum memiliki data MOST (M) dan LEAST (L) terpisah.',
        'Disarankan mengisi ulang 24 kotak MMI Form A untuk memperoleh pemisahan Mask (G1), Core (G2), dan Mirror (G3) yang valid penuh.',
      ],
    };
  }

  const g3Vals = DIMENSION_ORDER.map((d) => metrics.graph3[d]);
  const profileSpread = Number((Math.max(...g3Vals) - Math.min(...g3Vals)).toFixed(1));

  // Rata-rata pergeseran absolut antara Mask (G1) dan Core (G2) across D/I/S/C
  const totalShift = DIMENSION_ORDER.reduce(
    (acc, dim) => acc + Math.abs(metrics.graph1[dim] - metrics.graph2[dim]),
    0
  );
  const adaptationIndex = Number((totalShift / 4).toFixed(1));

  const adaptationLevel: ProfileValidityAssessment['adaptationLevel'] =
    adaptationIndex < 1.8
      ? 'Rendah (Autentik)'
      : adaptationIndex <= 3.4
      ? 'Sedang (Adaptasi Sehat)'
      : 'Tinggi (Tekanan Peran)';

  // Cek ambivalensi: memilih dimensi yang sama tinggi pada MOST (>=7) DAN LEAST (>=7) sekaligus
  const ambivalentDimensions = DIMENSION_ORDER.filter(
    (dim) => metrics.most[dim] >= 7 && metrics.least[dim] >= 7
  );

  // Cek pembalikan tanda ekstrem (G1 vs G2 berlawanan arah tajam di >= 3 dimensi)
  const flippedCount = DIMENSION_ORDER.filter(
    (dim) =>
      Math.sign(metrics.graph1[dim]) !== 0 &&
      Math.sign(metrics.graph2[dim]) !== 0 &&
      Math.sign(metrics.graph1[dim]) !== Math.sign(metrics.graph2[dim]) &&
      Math.abs(metrics.graph1[dim] - metrics.graph2[dim]) >= 3.0
  ).length;

  const notes: string[] = [];
  let confidenceScore = 96;

  if (profileSpread < 3.0) {
    confidenceScore -= 24;
    notes.push(
      `Profil tergolong datar/terkompresi (rentang ${profileSpread} poin). Peserta cenderung memilih jawaban sangat netral atau sedang berada pada fase transisi peran; disarankan verifikasi lewat wawancara perilaku.`
    );
  } else if (profileSpread < 4.5) {
    confidenceScore -= 8;
    notes.push(
      `Diferensiasi skor berada di tingkat moderat (rentang ${profileSpread} poin), menunjukkan gaya perilaku yang cukup fleksibel.`
    );
  } else {
    notes.push(
      `Diferensiasi 3 grafik sangat jelas (rentang ${profileSpread} poin) sehingga pola perilaku dominan terbaca tajam dan reliabel.`
    );
  }

  if (ambivalentDimensions.length > 0) {
    confidenceScore -= ambivalentDimensions.length * 9;
    notes.push(
      `Terdeteksi tarik-menarik internal (ambivalensi) pada dimensi ${ambivalentDimensions.join(
        ', '
      )} karena dipilih cukup sering di MOST sekaligus LEAST. Dapat mencerminkan tuntutan peran yang bertolak belakang dengan kenyamanan pribadi.`
    );
  }

  if (flippedCount >= 3 || adaptationIndex > 4.6) {
    confidenceScore -= 18;
    notes.push(
      `Pergeseran Mask (G1) terhadap Core (G2) sangat besar (indeks ${adaptationIndex}). Perlu didalami apakah peserta sedang mengalami tekanan adaptasi peran atau berusaha menampilkan citra ideal tertentu.`
    );
  } else if (adaptationIndex > 3.4) {
    confidenceScore -= 7;
    notes.push(
      `Energi adaptasi tergolong tinggi (indeks ${adaptationIndex}): peserta aktif menyesuaikan gaya kerjanya dari karakter alami (${record.coreProfileType}) menuju tuntutan lingkungan (${record.publicProfileType}).`
    );
  } else if (adaptationIndex >= 1.8) {
    notes.push(
      `Tingkat adaptasi sehat (indeks ${adaptationIndex}): peserta mampu menyesuaikan diri dengan peran kerja tanpa kehilangan jati diri alaminya.`
    );
  } else {
    notes.push(
      `Konsistensi tinggi antara perilaku publik (G1) dan karakter alami (G2) (indeks ${adaptationIndex}), menandakan pengisian autentik dan minim beban adaptasi.`
    );
  }

  confidenceScore = Math.max(40, Math.min(98, Math.round(confidenceScore)));

  let status: ProfileValidityAssessment['status'] = 'Valid & Konsisten';
  if (profileSpread < 3.0 || flippedCount >= 3 || adaptationIndex > 4.6 || ambivalentDimensions.length >= 2) {
    status = 'Perlu Verifikasi Wawancara';
  } else if (adaptationIndex > 3.4 || ambivalentDimensions.length === 1) {
    status = 'Valid · Adaptasi Tinggi';
  }

  return {
    status,
    confidenceScore,
    adaptationIndex,
    adaptationLevel,
    profileSpread,
    ambivalentDimensions,
    notes,
  };
}

export function evaluatePeopleOrientation(record: AssessmentRecord): PeopleOrientationMetrics {
  const metrics = getRecordMetrics(record);

  // Kombinasi bobot 65% Grafik 3 (Mirror / Keseluruhan) + 35% Grafik 2 (Core / Alami)
  const dEff = metrics.graph3.D * 0.65 + metrics.graph2.D * 0.35;
  const iEff = metrics.graph3.I * 0.65 + metrics.graph2.I * 0.35;
  const sEff = metrics.graph3.S * 0.65 + metrics.graph2.S * 0.35;
  const cEff = metrics.graph3.C * 0.65 + metrics.graph2.C * 0.35;

  // Normalisasi tiap dimensi ke skala 0..100
  const norm = (v: number) => ((Math.max(-8, Math.min(8, v)) + 8) / 16) * 100;
  const dN = norm(dEff);
  const iN = norm(iEff);
  const sN = norm(sEff);
  const cN = norm(cEff);

  // Sumbu People (I + S) vs Task (D + C)
  const peopleRaw = iN + sN;
  const taskRaw = dN + cN;
  const peoplePercent = Math.max(
    15,
    Math.min(85, Math.round((peopleRaw / Math.max(1, peopleRaw + taskRaw)) * 100))
  );
  const taskPercent = 100 - peoplePercent;

  // Sumbu Ritme Cepat/Proaktif (D + I) vs Terukur/Stabil (S + C)
  const activeRaw = dN + iN;
  const measuredRaw = sN + cN;
  const activePacePercent = Math.max(
    15,
    Math.min(85, Math.round((activeRaw / Math.max(1, activeRaw + measuredRaw)) * 100))
  );
  const measuredPacePercent = 100 - activePacePercent;

  const dominantOrientation: PeopleOrientationMetrics['dominantOrientation'] =
    peoplePercent >= 56
      ? 'Berorientasi People (Relasi & Tim)'
      : peoplePercent <= 44
      ? 'Berorientasi Tugas & Sistem'
      : 'Seimbang (People & Tugas)';

  const paceLabel: PeopleOrientationMetrics['paceLabel'] =
    activePacePercent >= 56
      ? 'Ritme Cepat & Proaktif'
      : activePacePercent <= 44
      ? 'Ritme Terukur & Stabil'
      : 'Ritme Adaptif';

  // Sorotan dinamis berbasis skor aktual D/I/S/C peserta (termasuk dinamika Mask G1 vs Core G2)
  const dynamicPeopleHighlights: string[] = [];

  if (iEff >= 1.5 && sEff >= 1.0) {
    dynamicPeopleHighlights.push(
      'Kombinasi Pengaruh (I) dan Kestabilan (S) yang kuat memberi keunggulan alami dalam membangun empati, kepercayaan jangka panjang, dan suasana tim yang hangat.'
    );
  } else if (iEff >= 1.8) {
    dynamicPeopleHighlights.push(
      'Skor Pengaruh (I) yang menonjol menjadi modal besar untuk mempersuasi pemangku kepentingan, mencairkan suasana rapat, dan memotivasi tim.'
    );
  } else if (sEff >= 1.8) {
    dynamicPeopleHighlights.push(
      'Skor Kestabilan (S) yang kuat menjadikannya pendengar sabar, penengah konflik yang tenang, dan tumpuan loyalitas bagi anggota tim.'
    );
  }

  if (dEff >= 1.8) {
    dynamicPeopleHighlights.push(
      'Dorongan Dominansi (D) yang tegas membantu tim memiliki arah jelas, keputusan cepat di saat genting, serta standar akuntabilitas yang nyata.'
    );
  }

  if (cEff >= 1.8) {
    dynamicPeopleHighlights.push(
      'Ketajaman Kepatuhan/Analitis (C) menghadirkan sikap objektif, adil berbasis fakta, dan kejelasan SOP yang melindungi tim dari risiko kesalahan.'
    );
  }

  if (record.testFormat === 'MMI_FORM_A') {
    if (metrics.graph1.I - metrics.graph2.I >= 2.2) {
      dynamicPeopleHighlights.push(
        'Di lingkungan kerja (Mask G1), peserta aktif menampilkan sisi komunikatif & ramah lebih tinggi dibanding kecenderungan alaminya demi mendukung koordinasi tim.'
      );
    } else if (metrics.graph1.D - metrics.graph2.D >= 2.2) {
      dynamicPeopleHighlights.push(
        'Di lingkungan kerja (Mask G1), peserta tampil lebih tegas dan mengambil peran kepemimpinan aktif sesuai tuntutan tanggung jawab saat ini.'
      );
    }
  }

  if (dynamicPeopleHighlights.length === 0) {
    dynamicPeopleHighlights.push(
      'Keseimbangan skor antardimensi membuat peserta fleksibel menyesuaikan gaya interaksi—mampu berkomunikasi hangat maupun berfokus objektif pada target sesuai kebutuhan lawan bicara.'
    );
  }

  return {
    peoplePercent,
    taskPercent,
    activePacePercent,
    measuredPacePercent,
    dominantOrientation,
    paceLabel,
    dynamicPeopleHighlights: dynamicPeopleHighlights.slice(0, 3),
  };
}

function resolveLeadershipFactorLevel(score: number): LeadershipFactorLevel {
  if (score >= 75) return 'Sangat Kuat';
  if (score >= 60) return 'Kuat';
  if (score >= 42) return 'Moderat';
  return 'Perlu Penguatan';
}

export function evaluateLeadershipFactors(
  record: AssessmentRecord
): IndividualLeadershipProfile {
  const metrics = getRecordMetrics(record);
  const peopleProfile = PEOPLE_STRENGTH_PROFILES[record.profileType];

  // Kombinasi bobot 65% Grafik 3 (Mirror / Aktual) + 35% Grafik 2 (Core / Alami)
  const norm = (v: number) => ((Math.max(-8, Math.min(8, v)) + 8) / 16) * 100;
  const dN = norm(metrics.graph3.D * 0.65 + metrics.graph2.D * 0.35);
  const iN = norm(metrics.graph3.I * 0.65 + metrics.graph2.I * 0.35);
  const sN = norm(metrics.graph3.S * 0.65 + metrics.graph2.S * 0.35);
  const cN = norm(metrics.graph3.C * 0.65 + metrics.graph2.C * 0.35);

  const calibrate = (weighted: number, primaryHigh: number) => {
    const boost = primaryHigh >= 68 ? 4 : primaryHigh >= 58 ? 2 : 0;
    return Math.max(18, Math.min(96, Math.round(50 + (weighted - 50) * 1.32 + boost)));
  };

  // 1. Faktor Manusia (I + S): empati, komunikasi persuasif, motivasi & pemberdayaan tim
  const manusiaScore = calibrate(iN * 0.56 + sN * 0.44, Math.max(iN, sN));
  // 2. Faktor Teknis (C + D): ketajaman analisis, standar mutu, pemecahan masalah & eksekusi target
  const teknisScore = calibrate(cN * 0.54 + dN * 0.46, Math.max(cN, dN));
  // 3. Faktor Proses (S + C): keteraturan alur kerja, kepatuhan SOP, konsistensi ritme & perencanaan
  const prosesScore = calibrate(sN * 0.52 + cN * 0.48, Math.max(sN, cN));

  const manusiaLevel = resolveLeadershipFactorLevel(manusiaScore);
  const teknisLevel = resolveLeadershipFactorLevel(teknisScore);
  const prosesLevel = resolveLeadershipFactorLevel(prosesScore);

  const manusiaFactor: LeadershipFactorScore = {
    key: 'manusia',
    order: 1,
    label: 'Manusia',
    fullLabel: '1. Faktor Manusia',
    basisDimensions: 'I + S',
    colorHex: '#059669',
    score: manusiaScore,
    level: manusiaLevel,
    summary:
      manusiaScore >= 75
        ? 'Sangat kuat membangun kepercayaan, empati, motivasi, serta menyatukan kolaborasi lintas anggota tim.'
        : manusiaScore >= 60
        ? 'Mampu membina relasi kerja yang hangat, mendengarkan tim, dan menjaga keterlibatan anggota secara konsisten.'
        : manusiaScore >= 42
        ? 'Cukup adaptif berinteraksi dengan tim, namun cenderung lebih mengutamakan objektivitas tugas dibanding kedekatan relasi.'
        : 'Berorientasi tinggi pada hasil dan fakta; perlu upaya sadar untuk memberi apresiasi personal serta mendengarkan perspektif tim.',
  };

  const teknisFactor: LeadershipFactorScore = {
    key: 'teknis',
    order: 2,
    label: 'Teknis',
    fullLabel: '2. Faktor Teknis',
    basisDimensions: 'C + D',
    colorHex: '#4F46E5',
    score: teknisScore,
    level: teknisLevel,
    summary:
      teknisScore >= 75
        ? 'Sangat tajam dalam pemecahan masalah kompleks, menjaga standar mutu, dan mengambil keputusan tegas berbasis fakta.'
        : teknisScore >= 60
        ? 'Andal menetapkan target kinerja, menguji kelayakan teknis, serta mengarahkan tim berdasarkan standar objektif.'
        : teknisScore >= 42
        ? 'Memiliki kapasitas teknis memadai, dan tampil lebih optimal bila didampingi data atau mitra analitis saat keputusan rumit.'
        : 'Kekuatan utama lebih pada relasi atau kestabilan; perlu dukungan rekan teknis/analitis untuk audit detail dan keputusan berisiko tinggi.',
  };

  const prosesFactor: LeadershipFactorScore = {
    key: 'proses',
    order: 3,
    label: 'Proses',
    fullLabel: '3. Faktor Proses',
    basisDimensions: 'S + C',
    colorHex: '#0284C7',
    score: prosesScore,
    level: prosesLevel,
    summary:
      prosesScore >= 75
        ? 'Sangat disiplin merancang SOP, menjaga ketertiban alur kerja, dan memastikan eksekusi rutin berjalan stabil tanpa celah.'
        : prosesScore >= 60
        ? 'Konsisten merawat keteraturan jadwal, tindak lanjut harian, dan kepatuhan prosedur kerja di dalam tim.'
        : prosesScore >= 42
        ? 'Cukup mampu mengikuti kerangka kerja utama, meski cenderung lebih nyaman bergerak dinamis dibanding rutinitas detail.'
        : 'Bergerak cepat dan responsif pada perubahan, namun rentan melewati dokumentasi atau konsistensi SOP bila tidak dibantu sistem kontrol.',
  };

  const factors: [LeadershipFactorScore, LeadershipFactorScore, LeadershipFactorScore] = [
    manusiaFactor,
    teknisFactor,
    prosesFactor,
  ];

  const ranked = [...factors].sort((a, b) => b.score - a.score);
  const dominantFactor = ranked[0];
  const secondFactor = ranked[1];
  const lowestFactor = ranked[2];

  const synthesis = `Kepemimpinan peserta bertumpu paling kuat pada Faktor ${dominantFactor.label} (${dominantFactor.score}% · ${dominantFactor.level}), ditopang oleh Faktor ${secondFactor.label} (${secondFactor.score}%), yang mencerminkan ${peopleProfile.leadershipStyle.toLowerCase()}.`;

  const devTips: Record<'manusia' | 'teknis' | 'proses', string> = {
    manusia:
      'Tingkatkan porsi komunikasi empatik, sesi umpan balik personal, dan apresiasi atas kontribusi tim agar arahan kerja lebih mudah diterima.',
    teknis:
      'Perkuat ketajaman pengambilan keputusan berbasis data serta keberanian menetapkan tolok ukur kinerja yang tegas dan terukur.',
    proses:
      'Bangun kebiasaan dokumentasi, daftar periksa (checklist) berkala, dan jadwal evaluasi rutin agar eksekusi tim tetap terjaga konsistensinya.',
  };

  return {
    factors,
    dominantFactor,
    lowestFactor,
    leadershipStyle: peopleProfile.leadershipStyle,
    synthesis,
    developmentNote: `Fokus penyeimbangan pada Faktor ${lowestFactor.label} (${lowestFactor.score}%): ${devTips[lowestFactor.key]}`,
  };
}

const DIM_ROLE_LABEL: Record<DiscDimension, string> = {
  D: 'Dominance (ketegasan & hasil)',
  I: 'Influence (komunikasi & persuasi)',
  S: 'Steadiness (kestabilan & kerja sama)',
  C: 'Compliance (ketelitian & sistem)',
};

function formatAboveMidlineDimensions(graph: DiscScores): string {
  const ranked = DIMENSION_ORDER.map((dim) => ({ dim, value: graph[dim] }))
    .filter((entry) => entry.value > 0)
    .sort((a, b) => b.value - a.value);

  if (ranked.length === 0) {
    const highest = DIMENSION_ORDER.map((dim) => ({ dim, value: graph[dim] })).sort(
      (a, b) => b.value - a.value
    )[0];
    return `${highest.dim} (${formatSignedNumber(highest.value)}) — mendekati garis tengah`;
  }

  return ranked.map((entry) => `${entry.dim} (${formatSignedNumber(entry.value)})`).join(' · ');
}

export function evaluateThreeGraphConclusion(
  record: AssessmentRecord
): ThreeGraphReadingConclusion {
  const metrics = getRecordMetrics(record);
  const validity = evaluateProfileValidity(record);
  const publicInsight = DISC_PROFILES[record.publicProfileType];
  const coreInsight = DISC_PROFILES[record.coreProfileType];
  const mirrorInsight = DISC_PROFILES[record.profileType];

  const isLegacy = record.testFormat === 'LEGACY_LIKERT';

  // Identify meaningful directional shifts from Core (G2) -> Mask (G1)
  const shiftHighlights: string[] = [];
  if (!isLegacy) {
    const dShift = Number((metrics.graph1.D - metrics.graph2.D).toFixed(1));
    const iShift = Number((metrics.graph1.I - metrics.graph2.I).toFixed(1));
    const sShift = Number((metrics.graph1.S - metrics.graph2.S).toFixed(1));
    const cShift = Number((metrics.graph1.C - metrics.graph2.C).toFixed(1));

    if (dShift >= 2.0) {
      shiftHighlights.push(
        `Peningkatan D (${formatSignedNumber(dShift)}): di lingkungan kerja peserta berusaha tampil lebih tegas, cepat mengambil keputusan, dan berani memegang kendali dibanding sifat alaminya.`
      );
    } else if (dShift <= -2.0) {
      shiftHighlights.push(
        `Penurunan D (${formatSignedNumber(dShift)}): peserta cenderung menahan sisi dominan/ketegasannya agar tampil lebih akomodatif dan tidak terkesan memaksakan kehendak.`
      );
    }

    if (iShift >= 2.0) {
      shiftHighlights.push(
        `Peningkatan I (${formatSignedNumber(iShift)}): peserta secara sadar berupaya tampil lebih ekspresif, komunikatif, dan persuasif dalam berinteraksi dengan rekan maupun pemangku kepentingan.`
      );
    } else if (iShift <= -2.0) {
      shiftHighlights.push(
        `Penurunan I (${formatSignedNumber(iShift)}): peserta mengurangi gaya ekspresif alaminya agar terlihat lebih formal, objektif, dan terukur saat bekerja.`
      );
    }

    if (sShift >= 2.0) {
      shiftHighlights.push(
        `Peningkatan S (${formatSignedNumber(sShift)}): peserta sedang menyesuaikan diri untuk tampil lebih sabar, suportif, dan menjaga kestabilan ritme tim.`
      );
    } else if (sShift <= -2.0) {
      shiftHighlights.push(
        `Penurunan S (${formatSignedNumber(sShift)}): peserta merasa tuntutan peran saat ini mendorongnya bergerak lebih cepat, dinamis, dan siap menghadapi perubahan dibanding zona nyaman alaminya.`
      );
    }

    if (cShift >= 2.0) {
      shiftHighlights.push(
        `Peningkatan C (${formatSignedNumber(cShift)}): peserta sedang menaikkan standar ketelitian, kepatuhan prosedur, serta kehati-hatian analitis untuk memenuhi ekspektasi pekerjaan.`
      );
    } else if (cShift <= -2.0) {
      shiftHighlights.push(
        `Penurunan C (${formatSignedNumber(cShift)}): peserta berupaya tampil lebih luwes dan cepat mengeksekusi dibanding kecenderungan perfeksionis/detail alaminya.`
      );
    }
  }

  const maskTopTraits = publicInsight.traits.slice(0, 3).join(', ').toLowerCase();
  const corePressureTraits = coreInsight.underPressureTraits.slice(0, 3).join(', ').toLowerCase();
  const mirrorTopTraits = mirrorInsight.traits.slice(0, 3).join(', ').toLowerCase();

  const sameMaskCore = record.publicProfileType === record.coreProfileType;
  const sameMaskMirror = record.publicProfileType === record.profileType;

  // 1. MASK (Grafik 1 · MOST)
  const maskSummary = isLegacy
    ? `Pada data arsip format lama, gaya tampilan publik peserta terbaca pada pola ${publicInsight.classicalPattern} (${publicInsight.code} · ${publicInsight.archetype}), yang menonjolkan karakter ${maskTopTraits}. Untuk membaca dinamika adaptasi Mask secara presisi, disarankan pengisian ulang 24 kotak MMI Form A.`
    : sameMaskCore
    ? `Di lingkungan kerja maupun saat merasa diamati, peserta menampilkan profil ${publicInsight.classicalPattern} (${publicInsight.code} · ${publicInsight.archetype}) dengan dimensi utama ${DIM_ROLE_LABEL[publicInsight.primary]}. Gaya yang ditampilkan sehari-hari (${maskTopTraits}) selaras dengan sifat alaminya, sehingga peserta tidak perlu banyak "memakai topeng" saat menjalankan peran.`
    : `Di lingkungan kerja maupun saat merasa diamati, peserta menyesuaikan tampilan perilakunya ke pola ${publicInsight.classicalPattern} (${publicInsight.code} · ${publicInsight.archetype}) yang menonjolkan sisi ${maskTopTraits}. Pergeseran dari sifat asli Core (${coreInsight.code}) ke Mask (${publicInsight.code}) menunjukkan adanya upaya adaptasi sadar terhadap ekspektasi peran, atasan, atau lingkungan kerja saat ini.`;

  const maskTakeaway = isLegacy
    ? `Menampilkan gaya ${publicInsight.archetype} (${publicInsight.code}) dalam interaksi profesional.`
    : shiftHighlights[0]
    ? shiftHighlights[0]
    : `Tampilan publik ${publicInsight.code} (${publicInsight.classicalPattern}) berjalan selaras dan stabil dengan karakter dasar tanpa ketegangan peran berarti.`;

  // 2. CORE (Grafik 2 · LEAST)
  const coreSummary = isLegacy
    ? `Sifat dasar pada arsip format lama mengarah pada pola ${coreInsight.classicalPattern} (${coreInsight.code} · ${coreInsight.archetype}). Saat menghadapi tekanan tinggi, peserta perlu mewaspadai kecenderungan ${corePressureTraits}.`
    : `Di balik adaptasi peran sehari-hari, jati diri alami dan dorongan instingtif peserta berada pada pola ${coreInsight.classicalPattern} (${coreInsight.code} · ${coreInsight.archetype}) dengan poros ${DIM_ROLE_LABEL[coreInsight.primary]}. Ketika berada dalam situasi nyaman peserta bekerja paling optimal sesuai ritme ${coreInsight.archetype.toLowerCase()}, namun saat stres atau tertekan berat respons spontan yang rentan muncul adalah ${corePressureTraits}.`;

  const coreTakeaway = `Zona nyaman alami berada pada peran berbasis ${DIM_ROLE_LABEL[coreInsight.primary]}; kelola pemicu stres agar tidak muncul pola ${coreInsight.underPressureTraits.slice(0, 2).join(' & ').toLowerCase()}.`;

  // 3. MIRROR (Grafik 3 · CHANGE)
  const mirrorSummary = `Sebagai hasil integrasi antara dorongan adaptif (MOST) dan sifat alami (LEAST), gambaran diri utuh peserta terbaca pada pola ${mirrorInsight.classicalPattern} (${mirrorInsight.code} · ${mirrorInsight.archetype}). Dalam keseharian kerja nyata, peserta konsisten memproyeksikan kekuatan ${mirrorTopTraits}, sehingga profil ${mirrorInsight.code} menjadi acuan utama yang paling akurat untuk pemetaan jabatan, komposisi tim, dan pengembangan karier.`;

  const mirrorTakeaway = sameMaskMirror && sameMaskCore
    ? `Profil utama ${mirrorInsight.code} (${mirrorInsight.classicalPattern}) sangat konsisten di ketiga grafik—menunjukkan kestabilan perilaku tinggi antara tuntutan peran dan jati diri asli.`
    : `Profil acuan utama ${mirrorInsight.code} (${mirrorInsight.classicalPattern}) memadukan adaptasi publik (${publicInsight.code}) dengan naluri dasar (${coreInsight.code}) menjadi gaya kerja aktual sehari-hari.`;

  // Overall Synthesis (1. Mask -> 2. Core -> 3. Mirror)
  let alignmentLabel = 'Selaras & Natural';
  let synthesisSummary = '';

  if (isLegacy) {
    alignmentLabel = 'Arsip Format Lama';
    synthesisSummary =
      'Laporan ini berasal dari format kuesioner lama sehingga ketiga grafik menampilkan profil yang sama. Untuk memperoleh pembacaan terpisah antara Mask (G1), Core (G2), dan Mirror (G3), peserta dapat mengisi ulang instrumen 24 kotak MMI Form A.';
  } else if (validity.adaptationLevel === 'Rendah (Autentik)') {
    alignmentLabel = 'Selaras & Autentik (Energi Adaptasi Rendah)';
    synthesisSummary = `Keseluruhan hasil baca 1. Mask (${publicInsight.code}), 2. Core (${coreInsight.code}), dan 3. Mirror (${mirrorInsight.code}) menunjukkan keselarasan tinggi (indeks adaptasi ${validity.adaptationIndex}). Peserta dapat menjadi dirinya sendiri di lingkungan kerja dengan risiko kelelahan emosional yang rendah, sehingga potensi utamanya sebagai ${mirrorInsight.archetype} dapat berkembang secara maksimal dan berkelanjutan.`;
  } else if (validity.adaptationLevel === 'Sedang (Adaptasi Sehat)') {
    alignmentLabel = 'Adaptasi Sehat & Fleksibel';
    synthesisSummary = `Hasil baca memperlihatkan dinamika adaptasi yang sehat antara 1. Mask (${publicInsight.code}) dan 2. Core (${coreInsight.code}) dengan profil aktual 3. Mirror (${mirrorInsight.code}) (indeks adaptasi ${validity.adaptationIndex}). Peserta cukup luwes menyesuaikan gaya kerja sesuai tuntutan situasi tanpa kehilangan jati diri alaminya, selama tetap diberi ruang kerja yang menghargai kebutuhan dasar ${coreInsight.archetype}.`;
  } else {
    alignmentLabel = 'Adaptasi Tinggi (Perlu Pengelolaan Energi)';
    synthesisSummary = `Terdapat pergeseran perilaku yang cukup besar antara tuntutan peran pada 1. Mask (${publicInsight.code}) dengan sifat alami pada 2. Core (${coreInsight.code}) (indeks adaptasi ${validity.adaptationIndex}), yang bermuara pada 3. Mirror (${mirrorInsight.code}). Bila penyesuaian ini berlangsung terus-menerus dalam jangka panjang, peserta rentan mengalami kelelahan psikologis; disarankan menyelaraskan porsi tugas agar lebih dekat dengan kekuatan alami ${coreInsight.archetype} atau menyediakan dukungan pendampingan peran.`;
  }

  return {
    mask: {
      number: '1',
      key: 'mask',
      label: 'Mask / Public Self',
      sourceLabel: 'Grafik 1 · MOST',
      profileCode: record.publicProfileType,
      classicalPattern: publicInsight.classicalPattern,
      archetype: publicInsight.archetype,
      aboveMidlineText: formatAboveMidlineDimensions(metrics.graph1),
      summary: maskSummary,
      takeawayLabel: 'Fokus Adaptasi Publik',
      takeawayText: maskTakeaway,
    },
    core: {
      number: '2',
      key: 'core',
      label: 'Core / Private Self',
      sourceLabel: 'Grafik 2 · LEAST',
      profileCode: record.coreProfileType,
      classicalPattern: coreInsight.classicalPattern,
      archetype: coreInsight.archetype,
      aboveMidlineText: formatAboveMidlineDimensions(metrics.graph2),
      summary: coreSummary,
      takeawayLabel: 'Respons Alami & Tekanan',
      takeawayText: coreTakeaway,
    },
    mirror: {
      number: '3',
      key: 'mirror',
      label: 'Mirror / Perceived Self',
      sourceLabel: 'Grafik 3 · CHANGE',
      profileCode: record.profileType,
      classicalPattern: mirrorInsight.classicalPattern,
      archetype: mirrorInsight.archetype,
      aboveMidlineText: formatAboveMidlineDimensions(metrics.graph3),
      summary: mirrorSummary,
      takeawayLabel: 'Acuan Profil Utama',
      takeawayText: mirrorTakeaway,
    },
    alignmentLabel,
    shiftHighlights: shiftHighlights.slice(0, 3),
    synthesisSummary,
  };
}

export function evaluateBehavioralIndicators(record: AssessmentRecord): BehavioralIndicators {
  const metrics = getRecordMetrics(record);
  const dEff = metrics.graph3.D * 0.65 + metrics.graph2.D * 0.35;
  const iEff = metrics.graph3.I * 0.65 + metrics.graph2.I * 0.35;
  const sEff = metrics.graph3.S * 0.65 + metrics.graph2.S * 0.35;
  const cEff = metrics.graph3.C * 0.65 + metrics.graph2.C * 0.35;

  // 1. Orientasi Energi Sosial: Introvert / Extrovert / Ambivert
  // Sumbu aktif-ekspresif (I dominan + D) terhadap sumbu reflektif-tenang (C dominan + S)
  const extroRaw = iEff * 0.62 + dEff * 0.38 - (cEff * 0.56 + sEff * 0.44);
  const extrovertPercent = Math.max(10, Math.min(90, Math.round(50 + extroRaw * 4.5)));
  const introvertPercent = 100 - extrovertPercent;

  let socialEnergy: SocialEnergyType = 'Ambivert';
  let socialEnergyHeadline = 'Fleksibel antara interaksi sosial aktif dan fokus reflektif';
  let socialEnergyDescription =
    'Keseimbangan sumbu aktif (D/I) dan reflektif (S/C) membuat peserta nyaman bekerja baik dalam kolaborasi tim intensif maupun pekerjaan analitis mandiri. Ia dapat menyesuaikan tingkat keterbukaan sosial sesuai tuntutan situasi dan audiens.';

  if (extrovertPercent >= 58) {
    socialEnergy = 'Extrovert';
    socialEnergyHeadline = 'Mendapat energi dari interaksi aktif, diskusi, dan dinamika tim';
    socialEnergyDescription =
      'Dominasi sumbu aktif dan ekspresif (I/D) menunjukkan peserta cepat beradaptasi dalam forum terbuka, percaya diri membangun relasi baru, dan antusias menggerakkan komunikasi lintas pihak. Ia cenderung lebih produktif saat terhubung aktif dengan tim daripada bekerja terisolasi terlalu lama.';
  } else if (extrovertPercent <= 42) {
    socialEnergy = 'Introvert';
    socialEnergyHeadline = 'Mendapat energi dari fokus mendalam, observasi tenang, dan refleksi';
    socialEnergyDescription =
      'Dominasi sumbu reflektif dan terukur (C/S) menunjukkan peserta berpikir matang sebelum berbicara, unggul dalam kerja mendalam (deep work), serta menyukai diskusi terstruktur dalam kelompok kecil. Ia tampil paling optimal saat diberi ruang konsentrasi tanpa interupsi sosial berlebihan.';
  }

  // 2. Kecenderungan Peran Kerja: Spesialis vs Generalis
  // Spesialis kuat pada kedalaman C/S + konsentrasi puncak profil;
  // Generalis kuat pada jangkauan D/I + keluasan keseimbangan multi-dimensi.
  const effValues = [dEff, iEff, sEff, cEff];
  const spread = Math.max(...effValues) - Math.min(...effValues);
  const topDim = DIMENSION_ORDER.map((dim) => ({
    dim,
    val: dim === 'D' ? dEff : dim === 'I' ? iEff : dim === 'S' ? sEff : cEff,
  })).sort((a, b) => b.val - a.val)[0].dim;

  let concentrationAdjustment = 0;
  if ((topDim === 'C' || topDim === 'S') && spread >= 5.5) {
    concentrationAdjustment += 1.2;
  } else if (topDim === 'D' || topDim === 'I') {
    concentrationAdjustment -= 1.0;
  }
  if (spread <= 4.5) {
    concentrationAdjustment -= 1.4;
  }

  const specialistAxis = cEff * 0.58 + sEff * 0.42 - (dEff * 0.52 + iEff * 0.48);
  const spesialisPercent = Math.max(
    12,
    Math.min(88, Math.round(50 + (specialistAxis + concentrationAdjustment) * 4.2))
  );
  const generalisPercent = 100 - spesialisPercent;

  const roleScope: RoleScopeType = spesialisPercent >= 50 ? 'Spesialis' : 'Generalis';
  const isBorderline = Math.abs(spesialisPercent - 50) <= 6;

  let roleScopeHeadline = '';
  let roleScopeDescription = '';

  if (roleScope === 'Spesialis') {
    roleScopeHeadline = isBorderline
      ? 'Spesialis Fungsional dengan fleksibilitas koordinasi lintas unit'
      : 'Spesialis Mendalam yang unggul pada presisi, standar, dan keahlian teknis';
    roleScopeDescription = isBorderline
      ? 'Peserta memiliki fondasi kuat untuk mendalami bidang keahlian spesifik secara teliti, sekaligus tetap cukup luwes menjembatani komunikasi dengan unit lain saat dibutuhkan dalam proyek kolaboratif.'
      : 'Kombinasi ketelitian, ketekunan, dan fokus mendalam menjadikan peserta sangat kuat sebagai ahli fungsional (subject-matter expert) pada bidang teknis, audit, sistem, keuangan, atau kualitas yang menuntut akurasi tinggi dan konsistensi jangka panjang.';
  } else {
    roleScopeHeadline = isBorderline
      ? 'Generalis Adaptif dengan fondasi teknis/prosedural yang solid'
      : 'Generalis Strategis yang luwes memimpin lintas fungsi dan gambaran besar';
    roleScopeDescription = isBorderline
      ? 'Peserta nyaman melihat gambaran besar dan menghubungkan berbagai fungsi kerja, sambil tetap menjaga ketertiban analisis serta kejelasan target operasional pada bidang yang ditanganinya.'
      : 'Orientasi gambaran besar, kecepatan adaptasi, dan keluwesan komunikasi menjadikan peserta ideal pada peran lintas fungsi, manajemen umum, pengembangan bisnis, perencanaan strategis, maupun koordinasi tim multidisiplin.';
  }

  return {
    socialEnergy,
    introvertPercent,
    extrovertPercent,
    socialEnergyHeadline,
    socialEnergyDescription,
    roleScope,
    spesialisPercent,
    generalisPercent,
    roleScopeHeadline,
    roleScopeDescription,
  };
}

export const CIRCUMPLEX_PRIORITIES: CircumplexPriorityMeta[] = [
  {
    key: 'ACTION',
    label: 'ACTION',
    indonesianLabel: 'Aksi & Inisiatif Cepat',
    angleDeg: 90,
    quadrant: 'D',
    description: 'Cepat mengambil inisiatif, mendorong momentum gerak tim, dan mengeksekusi gagasan tanpa menunda.',
  },
  {
    key: 'ENTHUSIASM',
    label: 'ENTHUSIASM',
    indonesianLabel: 'Antusiasme & Energi Positif',
    angleDeg: 45,
    quadrant: 'I',
    description: 'Membangkitkan semangat, optimisme, dan keterlibatan aktif orang lain melalui komunikasi persuasif.',
  },
  {
    key: 'COLLABORATION',
    label: 'COLLABORATION',
    indonesianLabel: 'Kolaborasi & Sinergi Tim',
    angleDeg: 0,
    quadrant: 'I',
    description: 'Mengutamakan kerja sama hangat, membangun kepercayaan lintas pihak, dan menyelaraskan kepentingan bersama.',
  },
  {
    key: 'SUPPORT',
    label: 'SUPPORT',
    indonesianLabel: 'Dukungan & Empati',
    angleDeg: 315,
    quadrant: 'S',
    description: 'Sabar mendampingi rekan, responsif terhadap kebutuhan tim, dan menjaga suasana kerja tetap nyaman.',
  },
  {
    key: 'STABILITY',
    label: 'STABILITY',
    indonesianLabel: 'Stabilitas & Konsistensi',
    angleDeg: 270,
    quadrant: 'S',
    description: 'Menjaga keteraturan alur kerja, kepastian prosedur, dan keandalan hasil jangka panjang.',
  },
  {
    key: 'ACCURACY',
    label: 'ACCURACY',
    indonesianLabel: 'Akurasi & Presisi Data',
    angleDeg: 225,
    quadrant: 'C',
    description: 'Menjunjung tinggi ketelitian, verifikasi data, standar kualitas, dan keputusan berbasis logika objektif.',
  },
  {
    key: 'CHALLENGE',
    label: 'CHALLENGE',
    indonesianLabel: 'Tantangan & Evaluasi Kritis',
    angleDeg: 180,
    quadrant: 'C',
    description: 'Berani menguji asumsi, mempertanyakan inefisiensi, serta mendorong peningkatan standar mutu secara rasional.',
  },
  {
    key: 'RESULTS',
    label: 'RESULTS',
    indonesianLabel: 'Orientasi Hasil & Target',
    angleDeg: 135,
    quadrant: 'D',
    description: 'Fokus tajam pada pencapaian target nyata, pengambilan keputusan tegas, dan dampak kinerja terukur.',
  },
];

const CIRCUMPLEX_QUADRANT_INFO: Record<
  DiscDimension,
  { label: string; indonesianLabel: string; colorHex: string; fallbackAngleDeg: number }
> = {
  D: {
    label: 'D · Dominance',
    indonesianLabel: 'Dominansi (Results & Action)',
    colorHex: '#63B57B',
    fallbackAngleDeg: 135,
  },
  I: {
    label: 'i · Influence',
    indonesianLabel: 'Pengaruh (Enthusiasm & Collaboration)',
    colorHex: '#E98574',
    fallbackAngleDeg: 45,
  },
  S: {
    label: 'S · Steadiness',
    indonesianLabel: 'Kestabilan (Support & Stability)',
    colorHex: '#5CAAD8',
    fallbackAngleDeg: 315,
  },
  C: {
    label: 'C · Conscientiousness',
    indonesianLabel: 'Ketelitian (Accuracy & Challenge)',
    colorHex: '#E5B43B',
    fallbackAngleDeg: 225,
  },
};

function angularDiffDeg(a: number, b: number): number {
  const diff = Math.abs((((a - b) % 360) + 540) % 360 - 180);
  return diff;
}

export function computeCircumplexPoint(
  graphScores: DiscScores,
  fallbackProfile: ProfileCode
): CircumplexPoint {
  // Cartesian circumplex axes matching the 4-quadrant DISC wheel:
  // +X (East / 0°)   = People (i + S) vs -X (West / 180°)  = Task (D + C)
  // +Y (North / 90°) = Active (D + i) vs -Y (South / 270°) = Measured (S + C)
  const rawX = graphScores.I + graphScores.S - (graphScores.D + graphScores.C);
  const rawY = graphScores.D + graphScores.I - (graphScores.S + graphScores.C);
  const magnitude = Math.hypot(rawX, rawY);

  const fallbackPrimary = DISC_PROFILES[fallbackProfile].primary;
  let angleDeg: number;
  let radius: number;

  if (magnitude < 0.05) {
    angleDeg = CIRCUMPLEX_QUADRANT_INFO[fallbackPrimary].fallbackAngleDeg;
    radius = 0.22;
  } else {
    angleDeg = ((Math.atan2(rawY, rawX) * 180) / Math.PI + 360) % 360;
    radius = Math.min(0.9, Math.max(0.18, (magnitude / 19) * 0.86));
  }

  const rad = (angleDeg * Math.PI) / 180;
  const x = Number((Math.cos(rad) * radius).toFixed(4));
  const y = Number((Math.sin(rad) * radius).toFixed(4));

  let quadrant: DiscDimension;
  if (x < 0 && y >= 0) {
    quadrant = 'D';
  } else if (x >= 0 && y >= 0) {
    quadrant = 'I';
  } else if (x >= 0 && y < 0) {
    quadrant = 'S';
  } else {
    quadrant = 'C';
  }

  const sortedPriorities = [...CIRCUMPLEX_PRIORITIES].sort(
    (a, b) => angularDiffDeg(angleDeg, a.angleDeg) - angularDiffDeg(angleDeg, b.angleDeg)
  );

  return {
    x,
    y,
    radius: Number(radius.toFixed(3)),
    angleDeg: Math.round(angleDeg),
    quadrant,
    quadrantLabel: CIRCUMPLEX_QUADRANT_INFO[quadrant].label,
    primaryPriority: sortedPriorities[0],
    nearbyPriorities: sortedPriorities.slice(0, 3),
  };
}

export function evaluatePersonalCircumplex(record: AssessmentRecord): PersonalCircumplexReport {
  const metrics = getRecordMetrics(record);
  const naturalPoint = computeCircumplexPoint(metrics.graph3, record.profileType);
  const adaptivePoint = computeCircumplexPoint(metrics.graph1, record.publicProfileType);

  const shiftDistance = Number(
    Math.hypot(adaptivePoint.x - naturalPoint.x, adaptivePoint.y - naturalPoint.y).toFixed(2)
  );

  const isLegacy = record.testFormat === 'LEGACY_LIKERT';
  let shiftSummary = '';
  if (isLegacy) {
    shiftSummary = `Posisi utama peserta berada di kuadran ${naturalPoint.quadrantLabel} dengan prioritas dominan ${naturalPoint.primaryPriority.label} (${naturalPoint.primaryPriority.indonesianLabel}).`;
  } else if (shiftDistance < 0.2) {
    shiftSummary = `Titik Aktual (● ${naturalPoint.quadrantLabel} · ${naturalPoint.primaryPriority.label}) dan Titik Adaptif (○ ${adaptivePoint.quadrantLabel} · ${adaptivePoint.primaryPriority.label}) berada sangat berdekatan. Peserta tampil konsisten dan natural tanpa banyak pergeseran gaya di lingkungan kerja.`;
  } else if (naturalPoint.quadrant === adaptivePoint.quadrant) {
    shiftSummary = `Kedua titik berada di kuadran yang sama (${naturalPoint.quadrantLabel}), dengan penyesuaian halus dari prioritas aktual ${naturalPoint.primaryPriority.label} ke prioritas adaptif ${adaptivePoint.primaryPriority.label} saat berinteraksi di tempat kerja.`;
  } else {
    shiftSummary = `Terlihat pergeseran kuadran yang bermakna: secara aktual (●) peserta berada di ${naturalPoint.quadrantLabel} (${naturalPoint.primaryPriority.label}), namun saat menyesuaikan tuntutan peran publik (○) ia bergeser menuju ${adaptivePoint.quadrantLabel} (${adaptivePoint.primaryPriority.label}).`;
  }

  return {
    naturalPoint,
    adaptivePoint,
    shiftDistance,
    shiftSummary,
    topPriorities: naturalPoint.nearbyPriorities,
  };
}

function getParticipantInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function evaluateTeamCircumplex(records: AssessmentRecord[]): TeamCircumplexSummary {
  const total = records.length;

  const rawEntries = records.map((record, idx) => {
    const metrics = getRecordMetrics(record);
    const point = computeCircumplexPoint(metrics.graph3, record.profileType);
    return {
      record,
      point,
      displayX: point.x,
      displayY: point.y,
      initials: getParticipantInitials(record.participantName),
      index: idx + 1,
    };
  });

  // Apply gentle deterministic anti-overlap offset when dots land too close together
  const entries: TeamCircumplexEntry[] = [];
  for (const item of rawEntries) {
    let dx = item.displayX;
    let dy = item.displayY;
    let attempts = 0;
    while (
      attempts < 12 &&
      entries.some((other) => Math.hypot(other.displayX - dx, other.displayY - dy) < 0.085)
    ) {
      attempts += 1;
      const spiralAngle = attempts * 1.15;
      const spiralRadius = 0.045 + attempts * 0.014;
      dx = item.point.x + Math.cos(spiralAngle) * spiralRadius;
      dy = item.point.y + Math.sin(spiralAngle) * spiralRadius;
      const dist = Math.hypot(dx, dy);
      if (dist > 0.91) {
        dx = (dx / dist) * 0.91;
        dy = (dy / dist) * 0.91;
      }
    }
    entries.push({
      ...item,
      displayX: Number(dx.toFixed(4)),
      displayY: Number(dy.toFixed(4)),
    });
  }

  const quadrantStats = DIMENSION_ORDER.map((quadrant) => {
    const info = CIRCUMPLEX_QUADRANT_INFO[quadrant];
    const matched = entries.filter((e) => e.point.quadrant === quadrant);
    return {
      quadrant,
      label: info.label,
      indonesianLabel: info.indonesianLabel,
      colorHex: info.colorHex,
      count: matched.length,
      percent: total > 0 ? Math.round((matched.length / total) * 100) : 0,
      participants: matched.map((e) => ({
        id: e.record.id,
        name: e.record.participantName,
        profileCode: e.record.profileType,
      })),
    };
  });

  const priorityStats = CIRCUMPLEX_PRIORITIES.map((meta) => {
    const count = entries.filter((e) => e.point.primaryPriority.key === meta.key).length;
    return {
      meta,
      count,
      percent: total > 0 ? Math.round((count / total) * 100) : 0,
    };
  });

  const sortedByCount = [...quadrantStats].sort((a, b) => b.count - a.count);
  const dominantQuadrant = total > 0 && sortedByCount[0].count > 0 ? sortedByCount[0].quadrant : null;
  const gapQuadrants = quadrantStats.filter((q) => q.count === 0).map((q) => q.quadrant);

  let balanceSummary = 'Belum ada data peserta untuk dipetakan pada Peta Sebaran Circumplex DISC.';
  if (total > 0 && dominantQuadrant) {
    const topQ = sortedByCount[0];
    if (gapQuadrants.length === 0) {
      balanceSummary = `Sebaran tim mencakup seluruh 4 kuadran DISC dengan konsentrasi terbesar pada kuadran ${topQ.label} (${topQ.count} peserta · ${topQ.percent}%). Komposisi ini memberikan keragaman gaya kerja yang saling melengkapi.`;
    } else {
      const gapNames = gapQuadrants.map((q) => CIRCUMPLEX_QUADRANT_INFO[q].label).join(', ');
      balanceSummary = `Konsentrasi peserta saat ini paling tinggi pada kuadran ${topQ.label} (${topQ.count} peserta · ${topQ.percent}%), sementara kuadran ${gapNames} belum terisi (0%). Pertimbangkan penguatan komposisi peran pada area tersebut untuk menjaga keseimbangan tim.`;
    }
  }

  return {
    total,
    entries,
    quadrantStats,
    priorityStats,
    dominantQuadrant,
    gapQuadrants,
    balanceSummary,
  };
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

export function getEffectiveRecommendedJobLevels(
  record: AssessmentRecord
): RecommendedJobLevel[] {
  const insight = DISC_PROFILES[record.profileType];
  const entrepreneur = evaluateEntrepreneurPotential(record);
  const tiers: RecommendedJobLevel[] = insight.recommendedJobLevels.map((tier) => ({
    level: tier.level,
    titles: [...tier.titles],
  }));

  if (!entrepreneur.hasPotential || tiers.length === 0) {
    return tiers;
  }

  let midTierTitles: string[] = ['Intrapreneur Unit Bisnis'];
  let topTierTitles: string[] = ['Founder / Business Owner', 'Entrepreneur'];

  switch (entrepreneur.styleLabel) {
    case 'Visionary & Growth Entrepreneur':
      midTierTitles = ['Intrapreneur Ekspansi Bisnis'];
      topTierTitles = ['Founder / Co-Founder', 'Business Owner'];
      break;
    case 'Strategic & System Entrepreneur':
      midTierTitles = ['New Venture & Business Builder'];
      topTierTitles = ['Founder / Business Owner', 'Head of New Venture'];
      break;
    case 'Operational & Execution Entrepreneur':
      midTierTitles = ['Intrapreneur Operasional / Unit Usaha'];
      topTierTitles = ['Business Owner (Operasional / Distribusi)', 'Franchise Owner'];
      break;
    case 'Commercial & Creative Entrepreneur':
      midTierTitles = ['Konsultan Independen / Business Partner'];
      topTierTitles = ['Agency / Brand Founder', 'Managing Partner / Business Owner'];
      break;
    default:
      break;
  }

  const appendUnique = (target: RecommendedJobLevel, additions: string[]) => {
    for (const title of additions) {
      if (!target.titles.includes(title)) {
        target.titles.push(title);
      }
    }
  };

  if (tiers.length >= 2) {
    appendUnique(tiers[tiers.length - 2], midTierTitles);
  }
  appendUnique(tiers[tiers.length - 1], topTierTitles);

  return tiers;
}

interface RoleDemandProfile {
  label: string;
  keywords: string[];
  weights: Record<DiscDimension, number>;
}

const ROLE_DEMAND_PROFILES: RoleDemandProfile[] = [
  {
    label: 'Audit Investigatif & Pengendalian Risiko Strategis',
    keywords: [
      'investigatif',
      'investigasi',
      'forensik',
      'fraud',
      'anti fraud',
      'pengawasan khusus',
    ],
    weights: { D: 0.35, I: 0.05, S: 0.1, C: 0.5 },
  },
  {
    label: 'IT Audit, Sistem Informasi & Manajemen Risiko TI',
    keywords: [
      'it audit',
      'audit it',
      'audit ti',
      'cyber',
      'keamanan informasi',
      'information security',
      'it governance',
      'cobit',
      'tata kelola ti',
    ],
    weights: { D: 0.18, I: 0.07, S: 0.2, C: 0.55 },
  },
  {
    label: 'Internal Audit Operasional & Manajemen Sistem',
    keywords: [
      'internal audit',
      'audit operasional',
      'manajemen sistem',
      'auditor',
      'audit',
      'spi',
      'pengawas',
      'kepatuhan',
      'compliance',
      'quality assurance',
      'qa',
      'qc',
      'iso',
      'risk',
      'risiko',
      'pengendalian mutu',
      'sop',
    ],
    weights: { D: 0.16, I: 0.08, S: 0.28, C: 0.48 },
  },
  {
    label: 'Teknologi Informasi (IT), Data & Rekayasa Sistem',
    keywords: [
      'it ',
      ' it',
      'teknologi informasi',
      'software',
      'developer',
      'engineer',
      'programmer',
      'data',
      'system analyst',
      'sysadmin',
      'devops',
      'erp',
      'arsitek sistem',
      'infrastructure',
      'jaringan',
      'teknik',
      'r&d',
      'riset',
    ],
    weights: { D: 0.18, I: 0.08, S: 0.22, C: 0.52 },
  },
  {
    label: 'Keuangan, Akuntansi, Pajak & Legal',
    keywords: [
      'finance',
      'keuangan',
      'accounting',
      'akuntansi',
      'akuntan',
      'pajak',
      'tax',
      'treasury',
      'anggaran',
      'budget',
      'controller',
      'legal',
      'hukum',
      'aktuaria',
      'underwriting',
    ],
    weights: { D: 0.14, I: 0.06, S: 0.28, C: 0.52 },
  },
  {
    label: 'People & System Development, SDM & Organisasi',
    keywords: [
      'people and system',
      'people & system',
      'system development',
      'organization development',
      'od',
      'hr',
      'hc',
      'sdm',
      'human resource',
      'human capital',
      'talent',
      'training',
      'learning',
      'pelatihan',
      'pengembangan organisasi',
      'pengembangan sdm',
      'rekrutmen',
      'recruitment',
      'personalia',
    ],
    weights: { D: 0.14, I: 0.34, S: 0.32, C: 0.2 },
  },
  {
    label: 'Pengembangan Bisnis, Komersial & Ekspansi',
    keywords: [
      'business development',
      'bizdev',
      'commercial',
      'komersial',
      'sales',
      'penjualan',
      'marketing',
      'pemasaran',
      'brand',
      'account manager',
      'account executive',
      'kemitraan',
      'partnership',
      'ekspansi',
      'public relations',
      'pr ',
      'humas',
      'komunikasi',
      'event',
      'creative',
      'kreatif',
    ],
    weights: { D: 0.3, I: 0.45, S: 0.13, C: 0.12 },
  },
  {
    label: 'Manajemen Umum, Strategi & Kepemimpinan Eksekutif',
    keywords: [
      'ceo',
      'coo',
      'cfo',
      'direktur',
      'director',
      'vp',
      'vice president',
      'general manager',
      'gm ',
      'kepala divisi',
      'kadiv',
      'dept. head',
      'department head',
      'division head',
      'corporate planning',
      'strategi',
      'strategy',
      'founder',
      'owner',
      'wirausaha',
      'entrepreneur',
      'intrapreneur',
      'turnaround',
      'kepala cabang',
      'branch manager',
      'pimpinan',
    ],
    weights: { D: 0.44, I: 0.22, S: 0.12, C: 0.22 },
  },
  {
    label: 'Operasional, Proyek, Aset & Rantai Pasok',
    keywords: [
      'operations',
      'operasional',
      'project',
      'proyek',
      'pmo',
      'supply chain',
      'supply management',
      'logistik',
      'procurement',
      'pengadaan',
      'asset management',
      'aset',
      'produksi',
      'production',
      'plant',
      'distribusi',
      'area',
      'supervisor',
      'koordinator',
      'coordinator',
      'manager',
      'manajer',
      'kepala bagian',
      'kabag',
      'kepala seksi',
      'kepala unit',
    ],
    weights: { D: 0.34, I: 0.16, S: 0.26, C: 0.24 },
  },
  {
    label: 'Layanan Pelanggan, Administrasi & Dukungan Operasional',
    keywords: [
      'customer service',
      'customer care',
      'layanan',
      'pelayanan',
      'front office',
      'back office',
      'administrasi',
      'admin',
      'sekretaris',
      'general affairs',
      'ga ',
      'support',
      'helpdesk',
      'operasional harian',
      'staf',
      'staff',
      'officer',
      'pelaksana',
    ],
    weights: { D: 0.1, I: 0.24, S: 0.44, C: 0.22 },
  },
];

function detectSeniorityBucket(roleText: string): 0 | 1 | 2 | null {
  const lower = ` ${roleText.toLowerCase()} `;
  if (
    /\b(ceo|coo|cfo|cto|cio|cco|direktur|director|vp|vice president|general manager|gm|founder|owner|kepala divisi|kadiv|chief)\b/.test(
      lower
    )
  ) {
    return 2;
  }
  if (
    /\b(manager|manajer|dept\.?\s*head|department head|head of|kepala bagian|kabag|kepala cabang|kepala unit|lead|pimpinan|senior)\b/.test(
      lower
    )
  ) {
    return 1;
  }
  if (
    /\b(supervisor|spv|asst\.?\s*manager|assistant manager|coordinator|koordinator|officer|analyst|analis|specialist|spesialis|auditor|staf|staff|admin|engineer|developer|pelaksana)\b/.test(
      lower
    )
  ) {
    return 0;
  }
  return null;
}

function scoreTitleAgainstProfile(
  title: string,
  tierIndex: number,
  record: AssessmentRecord,
  detectedSeniority: 0 | 1 | 2 | null
): number {
  const metrics = getRecordMetrics(record);
  const g3 = metrics.graph3;
  const intensity: Record<DiscDimension, number> = {
    D: graphPointToIntensity(g3.D),
    I: graphPointToIntensity(g3.I),
    S: graphPointToIntensity(g3.S),
    C: graphPointToIntensity(g3.C),
  };

  const lower = ` ${title.toLowerCase()} `;
  // Find best matching functional demand profile for this specific job title
  let matchedDemand: RoleDemandProfile | null = null;
  let bestKeywordHits = 0;

  for (const profile of ROLE_DEMAND_PROFILES) {
    let hits = 0;
    for (const kw of profile.keywords) {
      if (lower.includes(kw)) hits += kw.length > 5 ? 2 : 1;
    }
    if (hits > bestKeywordHits) {
      bestKeywordHits = hits;
      matchedDemand = profile;
    }
  }

  // Base fit from weighted alignment of participant's actual DISC intensities
  let fit: number;
  if (matchedDemand) {
    const weighted =
      intensity.D * matchedDemand.weights.D +
      intensity.I * matchedDemand.weights.I +
      intensity.S * matchedDemand.weights.S +
      intensity.C * matchedDemand.weights.C;
    // Calibrate into realistic 65..96% range since these titles already belong to the participant's DISC profile
    fit = 58 + weighted * 0.42;
  } else {
    const insight = DISC_PROFILES[record.profileType];
    const primaryScore = intensity[insight.primary];
    const secondaryScore = insight.secondary ? intensity[insight.secondary] : primaryScore;
    fit = 60 + (primaryScore * 0.6 + secondaryScore * 0.4) * 0.36;
  }

  // Behavioral indicator adjustment (Spesialis vs Generalis & Extrovert vs Introvert)
  const indicators = evaluateBehavioralIndicators(record);
  const isSpecialistTitle =
    /\b(audit|analyst|analis|specialist|spesialis|engineer|architect|legal|tax|pajak|compliance|qa|qc|risiko|risk|it |data|system)\b/.test(
      lower
    );
  const isGeneralistTitle =
    /\b(general manager|director|direktur|vp|ceo|operations|business development|corporate planning|project|owner|entrepreneur|intrapreneur|branch|area|head)\b/.test(
      lower
    );

  if (indicators.roleScope === 'Spesialis' && isSpecialistTitle) fit += 4.5;
  if (indicators.roleScope === 'Generalis' && isGeneralistTitle) fit += 4.5;

  // Seniority alignment bonus: align priority with participant's current seniority or natural D+I leadership pull
  if (detectedSeniority !== null) {
    if (tierIndex === detectedSeniority) fit += 4;
    else if (tierIndex === Math.min(2, detectedSeniority + 1)) fit += 1.5;
  } else {
    // When current role isn't specified, favor middle management tier for balanced leadership profiles,
    // top tier for very strong D/DI/DC, and specialist/lead tier for strong C/SC/S.
    const leadershipDrive = g3.D * 0.65 + g3.I * 0.25;
    if (leadershipDrive >= 3.2 && tierIndex === 2) fit += 3;
    else if (leadershipDrive >= 0.5 && tierIndex === 1) fit += 3;
    else if (leadershipDrive < 0.5 && tierIndex === 0) fit += 2.5;
  }

  return Math.round(Math.max(62, Math.min(97, fit)));
}

function buildPriorityRationale(
  title: string,
  tierLevel: string,
  record: AssessmentRecord,
  rank: 1 | 2 | 3
): string {
  const insight = DISC_PROFILES[record.profileType];
  const circumplex = evaluatePersonalCircumplex(record);
  const indicators = evaluateBehavioralIndicators(record);
  const priorityLabel = `${circumplex.naturalPoint.primaryPriority.label} (${circumplex.naturalPoint.primaryPriority.indonesianLabel})`;

  if (rank === 1) {
    return `Paling selaras dengan profil ${insight.code} (${insight.archetype}), prioritas utama ${priorityLabel}, serta orientasi peran ${indicators.roleScope} pada level ${tierLevel}.`;
  }
  if (rank === 2) {
    return `Alternatif kuat yang memanfaatkan kekuatan ${insight.classicalPattern} dan energi sosial ${indicators.socialEnergy} untuk menghasilkan dampak optimal pada posisi ${title}.`;
  }
  return `Pilihan strategis jangka menengah untuk pengembangan karier yang tetap selaras dengan pola kerja alami (${record.coreProfileType}) dan kekuatan aktual (${record.profileType}).`;
}

/**
 * Evaluates (1) Top 3 Most Recommended Job Title Priorities and
 * (2) Whether the participant's current position (roleDepartment) is already aligned or needs adjustment.
 */
export function evaluateJobPriorityAndCurrentFit(
  record: AssessmentRecord
): JobRecommendationEvaluation {
  const insight = DISC_PROFILES[record.profileType];
  const effectiveLevels = getEffectiveRecommendedJobLevels(record);
  const entrepreneur = evaluateEntrepreneurPotential(record);
  const displayedProfessions = entrepreneur.hasPotential
    ? [...insight.suitableProfessions, 'Entrepreneur / Business Owner']
    : insight.suitableProfessions;

  const currentRoleText = (record.roleDepartment || '').trim();
  const detectedSeniority = currentRoleText ? detectSeniorityBucket(currentRoleText) : null;

  // Score every title in effectiveLevels and pick diverse Top 3 Priorities
  const scoredCandidates: Array<{
    title: string;
    level: string;
    tierIndex: number;
    score: number;
  }> = [];

  effectiveLevels.forEach((tier, tierIndex) => {
    tier.titles.forEach((title, titleIdx) => {
      const score =
        scoreTitleAgainstProfile(title, tierIndex, record, detectedSeniority) - titleIdx * 0.4;
      scoredCandidates.push({
        title,
        level: tier.level,
        tierIndex,
        score,
      });
    });
  });

  scoredCandidates.sort((a, b) => b.score - a.score);

  // Pick Top 3 ensuring clean variety (avoid duplicate titles, max 2 from same tier when >= 2 tiers exist)
  const picked: typeof scoredCandidates = [];
  const tierCounts: Record<number, number> = {};
  for (const cand of scoredCandidates) {
    if (picked.length >= 3) break;
    if (picked.some((p) => p.title.toLowerCase() === cand.title.toLowerCase())) continue;
    if (effectiveLevels.length >= 2 && (tierCounts[cand.tierIndex] || 0) >= 2) continue;
    picked.push(cand);
    tierCounts[cand.tierIndex] = (tierCounts[cand.tierIndex] || 0) + 1;
  }

  // Fallback fill if fewer than 3
  for (const cand of scoredCandidates) {
    if (picked.length >= 3) break;
    if (!picked.some((p) => p.title.toLowerCase() === cand.title.toLowerCase())) {
      picked.push(cand);
    }
  }

  const prioritizedRoles: JobPriorityItem[] = picked.slice(0, 3).map((item, idx) => {
    const rank = (idx + 1) as 1 | 2 | 3;
    return {
      rank,
      title: item.title,
      level: item.level,
      matchScore: Math.round(item.score),
      rationale: buildPriorityRationale(item.title, item.level, record, rank),
    };
  });

  const topFunctionPriority = displayedProfessions[0] || insight.suitableProfessions[0] || 'Manajemen';

  // Evaluate Current Position Fit (roleDepartment)
  if (!currentRoleText) {
    return {
      prioritizedRoles,
      topFunctionPriority,
      currentRoleText: '',
      currentRoleStatus: 'Belum Diisi',
      currentRoleFitScore: null,
      detectedRoleCategory: 'Belum teridentifikasi',
      currentRoleVerdict:
        'Kolom Jabatan / Divisi saat ini belum diisi pada tab Identitas sehingga kecocokan posisi aktual belum dapat dievaluasi secara otomatis.',
      currentRoleActionRecommendation: `Acuan utama penempatan atau pengembangan karier dapat langsung merujuk pada Prioritas 1 (${prioritizedRoles[0]?.title || topFunctionPriority}) dan Prioritas 2 (${prioritizedRoles[1]?.title || topFunctionPriority}).`,
    };
  }

  const metrics = getRecordMetrics(record);
  const g3 = metrics.graph3;
  const g1 = metrics.graph1;
  const g2 = metrics.graph2;

  const intensityG3: Record<DiscDimension, number> = {
    D: graphPointToIntensity(g3.D),
    I: graphPointToIntensity(g3.I),
    S: graphPointToIntensity(g3.S),
    C: graphPointToIntensity(g3.C),
  };
  const intensityG1: Record<DiscDimension, number> = {
    D: graphPointToIntensity(g1.D),
    I: graphPointToIntensity(g1.I),
    S: graphPointToIntensity(g1.S),
    C: graphPointToIntensity(g1.C),
  };
  const intensityG2: Record<DiscDimension, number> = {
    D: graphPointToIntensity(g2.D),
    I: graphPointToIntensity(g2.I),
    S: graphPointToIntensity(g2.S),
    C: graphPointToIntensity(g2.C),
  };

  const lowerRole = ` ${currentRoleText.toLowerCase()} `;

  // 1. Check direct lexical match with participant's own recommended job titles & professions
  const allRecommendedStrings = [
    ...displayedProfessions,
    ...effectiveLevels.flatMap((t) => t.titles),
  ].map((s) => s.toLowerCase());

  const roleTokens = currentRoleText
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((tok) => tok.length >= 3 && !['dan', 'the', 'divisi', 'bagian', 'unit', 'tim', 'sub', 'staf', 'staff', 'pt', 'cv'].includes(tok));

  let directLexicalMatch = false;
  for (const recStr of allRecommendedStrings) {
    if (
      roleTokens.some(
        (tok) =>
          tok.length >= 4 &&
          recStr.includes(tok) &&
          !['manager', 'manajer', 'head', 'lead', 'director', 'direktur', 'supervisor', 'officer'].includes(tok)
      )
    ) {
      directLexicalMatch = true;
      break;
    }
  }

  // 2. Match functional demand profile
  let bestDemand: RoleDemandProfile | null = null;
  let bestHits = 0;
  for (const demand of ROLE_DEMAND_PROFILES) {
    let hits = 0;
    for (const kw of demand.keywords) {
      if (lowerRole.includes(kw)) {
        hits += kw.length > 6 ? 3 : 2;
      }
    }
    if (hits > bestHits) {
      bestHits = hits;
      bestDemand = demand;
    }
  }

  const computeWeightedIntensity = (
    src: Record<DiscDimension, number>,
    w: Record<DiscDimension, number>
  ) => src.D * w.D + src.I * w.I + src.S * w.S + src.C * w.C;

  let rawFit: number;
  let maskFit: number;
  let coreFit: number;
  let detectedRoleCategory: string;

  if (bestDemand) {
    detectedRoleCategory = bestDemand.label;
    rawFit = computeWeightedIntensity(intensityG3, bestDemand.weights);
    maskFit = computeWeightedIntensity(intensityG1, bestDemand.weights);
    coreFit = computeWeightedIntensity(intensityG2, bestDemand.weights);

    // Normalize: typical weighted intensity sits around 35..82; map smoothly to 36..95
    rawFit = 28 + rawFit * 0.78 + (directLexicalMatch ? 11 : 0);
    maskFit = 28 + maskFit * 0.78 + (directLexicalMatch ? 11 : 0);
    coreFit = 28 + coreFit * 0.78 + (directLexicalMatch ? 11 : 0);
  } else if (directLexicalMatch) {
    detectedRoleCategory = topFunctionPriority;
    rawFit = 82;
    maskFit = 82;
    coreFit = 80;
  } else {
    // Unknown custom division name — evaluate baseline adaptability from Mask vs Core alignment
    detectedRoleCategory = 'Fungsi Umum / Khusus Instansi';
    const avgTop = Math.max(intensityG3.D, intensityG3.I, intensityG3.S, intensityG3.C);
    const maskCoreDiff =
      (Math.abs(g1.D - g2.D) +
        Math.abs(g1.I - g2.I) +
        Math.abs(g1.S - g2.S) +
        Math.abs(g1.C - g2.C)) /
      4;
    rawFit = 68 + (avgTop - 60) * 0.15 - Math.max(0, maskCoreDiff - 2.2) * 3.5;
    maskFit = rawFit;
    coreFit = rawFit;
  }

  const currentRoleFitScore = Math.round(Math.max(35, Math.min(96, rawFit)));
  const isAdaptingHeavily = maskFit - coreFit >= 10;

  let currentRoleStatus: CurrentRoleFitStatus;
  let currentRoleVerdict: string;
  let currentRoleActionRecommendation: string;

  const top1 = prioritizedRoles[0];
  const top2 = prioritizedRoles[1];

  if (currentRoleFitScore >= 78) {
    currentRoleStatus = 'Sudah Sangat Sesuai';
    currentRoleVerdict = `Posisi saat ini ("${currentRoleText}" · kategori ${detectedRoleCategory}) sudah sangat sesuai dengan kekuatan alami profil ${insight.code} (${insight.archetype}). Tuntutan utama peran ini selaras dengan pola perilaku aktual peserta sehingga potensi kinerja tinggi dapat dicapai secara berkelanjutan.`;
    currentRoleActionRecommendation = isAdaptingHeavily
      ? `Pertahankan peserta pada jalur posisi ini, namun pantau beban adaptasi Mask (G1) terhadap Core (G2) agar ritme kerja tetap sehat. Untuk jenjang pengembangan berikutnya, arahkan menuju ${top1?.title || topFunctionPriority}.`
      : `Pertahankan dan perluas mandat strategis pada jalur saat ini. Peserta siap diberi tanggung jawab lebih besar menuju jalur prioritas ${top1?.title || topFunctionPriority}${top2 ? ` atau ${top2.title}` : ''}.`;
  } else if (currentRoleFitScore >= 64) {
    currentRoleStatus = 'Sudah Sesuai';
    currentRoleVerdict = `Posisi saat ini ("${currentRoleText}" · kategori ${detectedRoleCategory}) sudah sesuai dengan profil ${insight.code} (${insight.archetype}), meskipun sebagian aspek pekerjaan tetap memerlukan penyesuaian gaya kerja agar hasil lebih maksimal.`;
    currentRoleActionRecommendation = isAdaptingHeavily
      ? `Posisi masih layak dipertahankan, tetapi saat ini peserta cukup banyak mengerahkan energi adaptasi (Mask G1 berbeda dari Core G2). Perkuat dukungan tim pada area yang bukan kekuatan alami dan pertimbangkan pengayaan peran menuju ${top1?.title || topFunctionPriority}.`
      : `Posisi dapat dipertahankan dengan optimalisasi pembagian tugas agar porsi pekerjaan utama lebih banyak memanfaatkan kekuatan ${insight.classicalPattern}. Jalur penguatan yang paling direkomendasikan adalah ${top1?.title || topFunctionPriority}.`;
  } else if (currentRoleFitScore >= 52) {
    currentRoleStatus = 'Cukup Sesuai · Perlu Penyesuaian';
    currentRoleVerdict = `Posisi saat ini ("${currentRoleText}" · kategori ${detectedRoleCategory}) baru cukup sesuai dan belum sepenuhnya memaksimalkan potensi alami profil ${insight.code} (${insight.archetype}). Peserta berpotensi membutuhkan energi adaptasi tambahan dalam rutinitas harian.`;
    currentRoleActionRecommendation = `Disarankan melakukan penyesuaian ruang lingkup tugas (job crafting) agar selaras dengan kekuatan dominan peserta, atau menyiapkan transisi bertahap menuju Prioritas 1 (${top1?.title || topFunctionPriority}) maupun Prioritas 2 (${top2?.title || topFunctionPriority}).`;
  } else {
    currentRoleStatus = 'Belum Sesuai · Perlu Penyelarasan';
    currentRoleVerdict = `Posisi saat ini ("${currentRoleText}" · kategori ${detectedRoleCategory}) belum sesuai dengan kecenderungan perilaku utama profil ${insight.code} (${insight.archetype}). Jika dipertahankan jangka panjang tanpa penyesuaian peran, risiko kelelahan adaptasi dan kurang optimalnya kontribusi cukup tinggi.`;
    currentRoleActionRecommendation = `Direkomendasikan evaluasi penempatan atau rotasi terencana ke fungsi yang lebih selaras, dengan prioritas utama pada ${top1?.title || topFunctionPriority}${top2 ? ` atau ${top2.title}` : ''} (bidang ${topFunctionPriority}).`;
  }

  return {
    prioritizedRoles,
    topFunctionPriority,
    currentRoleText,
    currentRoleStatus,
    currentRoleFitScore,
    currentRoleVerdict,
    currentRoleActionRecommendation,
    detectedRoleCategory,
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

// Bangun 24 jawaban M/L realistis dengan variasi wajar antara kecenderungan MOST (publik) dan LEAST (alami)
function buildWeightedMmiAnswers(
  mostWeights: Record<DiscDimension, number>,
  randomness = 0.72,
  leastWeights?: Record<DiscDimension, number>
): DiscAnswerMap {
  const answers: DiscAnswerMap = {};
  const coreWeights = leastWeights ?? mostWeights;

  for (const block of DISC_BLOCKS) {
    const mostScored = block.options
      .map((opt) => ({
        index: opt.index,
        val: mostWeights[opt.dimension] + (Math.random() - 0.5) * randomness,
      }))
      .sort((a, b) => b.val - a.val);

    const chosenMost = mostScored[0].index;

    const leastScored = block.options
      .filter((opt) => opt.index !== chosenMost)
      .map((opt) => ({
        index: opt.index,
        val: coreWeights[opt.dimension] + (Math.random() - 0.5) * randomness,
      }))
      .sort((a, b) => a.val - b.val);

    answers[block.id] = {
      most: chosenMost,
      least: leastScored[0].index,
    };
  }

  return answers;
}

export function generateSimulatedAnswers(): DiscAnswerMap {
  const presets: Array<{
    most: Record<DiscDimension, number>;
    core: Record<DiscDimension, number>;
  }> = [
    { most: { D: 0.95, I: 0.78, S: 0.25, C: 0.35 }, core: { D: 0.85, I: 0.45, S: 0.28, C: 0.72 } },
    { most: { D: 0.35, I: 0.96, S: 0.68, C: 0.25 }, core: { D: 0.28, I: 0.72, S: 0.92, C: 0.4 } },
    { most: { D: 0.22, I: 0.32, S: 0.94, C: 0.78 }, core: { D: 0.25, I: 0.2, S: 0.72, C: 0.96 } },
    { most: { D: 0.82, I: 0.25, S: 0.35, C: 0.92 }, core: { D: 0.94, I: 0.2, S: 0.3, C: 0.75 } },
    { most: { D: 0.96, I: 0.45, S: 0.38, C: 0.42 }, core: { D: 0.55, I: 0.32, S: 0.88, C: 0.4 } },
    { most: { D: 0.28, I: 0.78, S: 0.92, C: 0.38 }, core: { D: 0.22, I: 0.92, S: 0.7, C: 0.3 } },
    { most: { D: 0.35, I: 0.9, S: 0.25, C: 0.82 }, core: { D: 0.45, I: 0.6, S: 0.32, C: 0.95 } },
    { most: { D: 0.9, I: 0.3, S: 0.78, C: 0.35 }, core: { D: 0.65, I: 0.25, S: 0.92, C: 0.55 } },
  ];
  const chosen = presets[Math.floor(Math.random() * presets.length)];
  return buildWeightedMmiAnswers(chosen.most, 0.72, chosen.core);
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

    const answers = buildWeightedMmiAnswers(spec.weights, 0.55);
    const metrics = calculateMmiScores(answers);
    const profiles = resolveThreeGraphProfiles(metrics);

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
      profileType: profiles.profileType,
      publicProfileType: profiles.publicProfileType,
      coreProfileType: profiles.coreProfileType,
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
        return (parsed as AssessmentRecord[])
          .filter((r) => !SAMPLE_RECORD_IDS.has(r.id) && r.testFormat === 'MMI_FORM_A')
          .map((r) => {
            const metrics = computeGraphMetricsFromTotals(r.mostScores, r.leastScores);
            const profiles = resolveThreeGraphProfiles(metrics);
            return {
              ...r,
              changeScores: metrics.change,
              scores: metrics.intensity,
              profileType: profiles.profileType,
              publicProfileType: profiles.publicProfileType,
              coreProfileType: profiles.coreProfileType,
            };
          });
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
  const peopleProfile = PEOPLE_STRENGTH_PROFILES[record.profileType];
  const peopleOrientation = evaluatePeopleOrientation(record);
  const validity = evaluateProfileValidity(record);
  const threeGraphConclusion = evaluateThreeGraphConclusion(record);
  const behavioralIndicators = evaluateBehavioralIndicators(record);
  const circumplex = evaluatePersonalCircumplex(record);
  const entrepreneur = evaluateEntrepreneurPotential(record);
  const effectiveJobLevels = getEffectiveRecommendedJobLevels(record);
  const jobEvaluation = evaluateJobPriorityAndCurrentFit(record);
  const leadershipFactors = evaluateLeadershipFactors(record);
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
    `Validitas Profil: ${validity.status} (Kepercayaan ${validity.confidenceScore}% · Adaptasi ${validity.adaptationLevel})`,
    '',
    'TABEL TALLY SKOR (MOST / LEAST / CHANGE):',
    `  MOST (M)     : D=${metrics.most.D}, I=${metrics.most.I}, S=${metrics.most.S}, C=${metrics.most.C} (Total 24)`,
    `  LEAST (L)    : D=${metrics.least.D}, I=${metrics.least.I}, S=${metrics.least.S}, C=${metrics.least.C} (Total 24)`,
    `  CHANGE (M-L) : D=${formatSignedNumber(metrics.change.D)}, I=${formatSignedNumber(metrics.change.I)}, S=${formatSignedNumber(metrics.change.S)}, C=${formatSignedNumber(metrics.change.C)}`,
    '',
    'RINGKASAN 3 GRAFIK KLASIK DISC (Garis Tengah = 0, Skala -8 s.d. +8):',
    `  1. Mask / Public Self (MOST)       : ${publicInsight.code} — ${publicInsight.classicalPattern} (${publicInsight.archetype})`,
    `  2. Core / Private Self (LEAST)     : ${coreInsight.code} — ${coreInsight.classicalPattern} (${coreInsight.archetype})`,
    `  3. Mirror / Perceived Self (CHANGE): ${insight.code} — ${insight.classicalPattern} (${insight.archetype})`,
    '',
    'KESIMPULAN HASIL BACA (1. MASK · 2. CORE · 3. MIRROR):',
    `  1. MASK / PUBLIC SELF (${threeGraphConclusion.mask.profileCode} · ${threeGraphConclusion.mask.classicalPattern}):`,
    `     ${threeGraphConclusion.mask.summary}`,
    `     -> ${threeGraphConclusion.mask.takeawayLabel}: ${threeGraphConclusion.mask.takeawayText}`,
    `  2. CORE / PRIVATE SELF (${threeGraphConclusion.core.profileCode} · ${threeGraphConclusion.core.classicalPattern}):`,
    `     ${threeGraphConclusion.core.summary}`,
    `     -> ${threeGraphConclusion.core.takeawayLabel}: ${threeGraphConclusion.core.takeawayText}`,
    `  3. MIRROR / PERCEIVED SELF (${threeGraphConclusion.mirror.profileCode} · ${threeGraphConclusion.mirror.classicalPattern}):`,
    `     ${threeGraphConclusion.mirror.summary}`,
    `     -> ${threeGraphConclusion.mirror.takeawayLabel}: ${threeGraphConclusion.mirror.takeawayText}`,
    `  SINTESIS KESELARASAN (${threeGraphConclusion.alignmentLabel}):`,
    `     ${threeGraphConclusion.synthesisSummary}`,
    '',
    'INDIKATOR ENERGI SOSIAL & PERAN KERJA:',
    `  1. Energi Sosial (Introvert / Extrovert / Ambivert): ${behavioralIndicators.socialEnergy} (Introvert ${behavioralIndicators.introvertPercent}% · Extrovert ${behavioralIndicators.extrovertPercent}%)`,
    `     ${behavioralIndicators.socialEnergyDescription}`,
    `  2. Kecenderungan Peran (Spesialis / Generalis)     : ${behavioralIndicators.roleScope} (Spesialis ${behavioralIndicators.spesialisPercent}% · Generalis ${behavioralIndicators.generalisPercent}%)`,
    `     ${behavioralIndicators.roleScopeDescription}`,
    '',
    'PETA CIRCUMPLEX DISC (KUADRAN & 8 PRIORITAS):',
    `  Titik Aktual (Mirror · G3) : ${circumplex.naturalPoint.quadrantLabel} — Prioritas Utama: ${circumplex.naturalPoint.primaryPriority.label} (${circumplex.naturalPoint.primaryPriority.indonesianLabel})`,
    `  Titik Adaptif (Mask · G1)  : ${circumplex.adaptivePoint.quadrantLabel} — Prioritas Adaptif: ${circumplex.adaptivePoint.primaryPriority.label} (${circumplex.adaptivePoint.primaryPriority.indonesianLabel})`,
    `  3 Prioritas Terdekat       : ${circumplex.topPriorities.map((p) => `${p.label} (${p.indonesianLabel})`).join(' · ')}`,
    `  Catatan Posisi             : ${circumplex.shiftSummary}`,
    '',
    'GAMBARAN KEPRIBADIAN:',
    `  1. Kepribadian yang biasa ditunjukkan (${publicInsight.classicalPattern} · G1):`,
    ...publicInsight.traits.map((t) => `     - ${t}`),
    `  2. Kepribadian ketika di bawah tekanan (${coreInsight.classicalPattern} · G2):`,
    ...coreInsight.underPressureTraits.map((t) => `     - ${t}`),
    `  3. Kepribadian asli yang tersembunyi (${insight.classicalPattern} · G3):`,
    ...insight.traits.map((t) => `     - ${t}`),
    '',
    `DESKRIPSI KEPRIBADIAN (${insight.classicalPattern} · ${insight.code}):`,
    insight.personalityDescription,
    '',
    `KELEBIHAN TERHADAP PEOPLE (INTERPERSONAL, TIM & KEPEMIMPINAN):`,
    `  Headline         : ${peopleProfile.headline}`,
    `  Orientasi Kerja  : ${peopleOrientation.dominantOrientation} (People ${peopleOrientation.peoplePercent}% vs Tugas ${peopleOrientation.taskPercent}%)`,
    `  Ritme Interaksi  : ${peopleOrientation.paceLabel} (Cepat ${peopleOrientation.activePacePercent}% vs Terukur ${peopleOrientation.measuredPacePercent}%)`,
    `  Peran Tim Optimal: ${peopleProfile.teamRole}`,
    `  Gaya Kepemimpinan: ${peopleProfile.leadershipStyle}`,
    '  Faktor Kepemimpinan (1. Manusia · 2. Teknis · 3. Proses):',
    ...leadershipFactors.factors.map(
      (f) => `    ${f.order}. ${f.label} (${f.basisDimensions}): ${f.score}% [${f.level}] — ${f.summary}`
    ),
    `  Kesimpulan Kepemimpinan: ${leadershipFactors.synthesis}`,
    `  Catatan Penyeimbangan  : ${leadershipFactors.developmentNote}`,
    '  Kekuatan Utama terhadap People:',
    ...peopleProfile.peopleStrengths.map((p) => `    • ${p}`),
    '  Sorotan Dinamis Skor Peserta:',
    ...peopleOrientation.dynamicPeopleHighlights.map((h) => `    • ${h}`),
    `  Lingkungan Tim Ideal: ${peopleProfile.idealEnvironment}`,
    '',
    'PRIORITAS REKOMENDASI JABATAN UTAMA:',
    ...jobEvaluation.prioritizedRoles.map(
      (p) => `  Prioritas ${p.rank} (${p.matchScore}%): ${p.title} [${p.level}] — ${p.rationale}`
    ),
    '',
    'EVALUASI KESESUAIAN POSISI JABATAN SAAT INI:',
    `  Posisi Saat Ini : ${jobEvaluation.currentRoleText || '(Belum diisi)'}`,
    `  Status          : ${jobEvaluation.currentRoleStatus}${
      jobEvaluation.currentRoleFitScore !== null ? ` (${jobEvaluation.currentRoleFitScore}%)` : ''
    }`,
    `  Evaluasi        : ${jobEvaluation.currentRoleVerdict}`,
    `  Rekomendasi     : ${jobEvaluation.currentRoleActionRecommendation}`,
    '',
    'PROFESI YANG COCOK:',
    `  ${[
      ...insight.suitableProfessions,
      ...(entrepreneur.hasPotential ? ['Entrepreneur / Business Owner'] : []),
    ].join(', ')}.`,
    '',
    'REKOMENDASI LEVEL & JOB TITLE:',
    ...effectiveJobLevels.map(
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
    'Energi Sosial',
    'Peran Kerja (Spesialis/Generalis)',
    'Kuadran & Prioritas Circumplex',
    'Kesimpulan 1. Mask',
    'Kesimpulan 2. Core',
    'Kesimpulan 3. Mirror',
    'Sintesis Hasil Baca',
    'Validitas Profil',
    'Orientasi People vs Tugas',
    'Peran Tim & Gaya Kepemimpinan',
    'Kelebihan terhadap People',
    ...blockHeaders,
  ];

  const rows = records.map((rec, index) => {
    const insight = DISC_PROFILES[rec.profileType];
    const peopleProfile = PEOPLE_STRENGTH_PROFILES[rec.profileType];
    const peopleOrientation = evaluatePeopleOrientation(rec);
    const validity = evaluateProfileValidity(rec);
    const threeGraphConclusion = evaluateThreeGraphConclusion(rec);
    const behavioralIndicators = evaluateBehavioralIndicators(rec);
    const circumplex = evaluatePersonalCircumplex(rec);
    const entrepreneur = evaluateEntrepreneurPotential(rec);
    const professionsList = entrepreneur.hasPotential
      ? [...insight.suitableProfessions, 'Entrepreneur / Business Owner']
      : insight.suitableProfessions;
    const jobLevelsText = getEffectiveRecommendedJobLevels(rec)
      .map((tier) => `${tier.level}: ${tier.titles.join(', ')}`)
      .join(' | ');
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
      `${behavioralIndicators.socialEnergy} (Introvert ${behavioralIndicators.introvertPercent}% / Extrovert ${behavioralIndicators.extrovertPercent}%)`,
      `${behavioralIndicators.roleScope} (Spesialis ${behavioralIndicators.spesialisPercent}% / Generalis ${behavioralIndicators.generalisPercent}%)`,
      `Aktual: ${circumplex.naturalPoint.quadrantLabel} (${circumplex.naturalPoint.primaryPriority.label}) | Adaptif: ${circumplex.adaptivePoint.quadrantLabel} (${circumplex.adaptivePoint.primaryPriority.label})`,
      `[${threeGraphConclusion.mask.profileCode} · ${threeGraphConclusion.mask.classicalPattern}] ${threeGraphConclusion.mask.takeawayText}`,
      `[${threeGraphConclusion.core.profileCode} · ${threeGraphConclusion.core.classicalPattern}] ${threeGraphConclusion.core.takeawayText}`,
      `[${threeGraphConclusion.mirror.profileCode} · ${threeGraphConclusion.mirror.classicalPattern}] ${threeGraphConclusion.mirror.takeawayText}`,
      `${threeGraphConclusion.alignmentLabel}: ${threeGraphConclusion.synthesisSummary}`,
      `${validity.status} (${validity.confidenceScore}%)`,
      `People ${peopleOrientation.peoplePercent}% / Tugas ${peopleOrientation.taskPercent}% (${peopleOrientation.dominantOrientation})`,
      `${peopleProfile.teamRole} | ${peopleProfile.leadershipStyle}`,
      peopleProfile.peopleStrengths.join(' ; '),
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
  const peopleProfile = PEOPLE_STRENGTH_PROFILES[record.profileType];
  const peopleOrientation = evaluatePeopleOrientation(record);
  const validity = evaluateProfileValidity(record);
  const threeGraphConclusion = evaluateThreeGraphConclusion(record);
  const behavioralIndicators = evaluateBehavioralIndicators(record);
  const circumplex = evaluatePersonalCircumplex(record);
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
    recommendedJobLevels: getEffectiveRecommendedJobLevels(record)
      .map((tier) => `${tier.level}: ${tier.titles.join(', ')}`)
      .join(' | '),
    socialEnergy: `${behavioralIndicators.socialEnergy} (Introvert ${behavioralIndicators.introvertPercent}% / Extrovert ${behavioralIndicators.extrovertPercent}%)`,
    roleScope: `${behavioralIndicators.roleScope} (Spesialis ${behavioralIndicators.spesialisPercent}% / Generalis ${behavioralIndicators.generalisPercent}%)`,
    circumplexPosition: `Aktual: ${circumplex.naturalPoint.quadrantLabel} (${circumplex.naturalPoint.primaryPriority.label}) | Adaptif: ${circumplex.adaptivePoint.quadrantLabel} (${circumplex.adaptivePoint.primaryPriority.label})`,
    maskConclusion: `[${threeGraphConclusion.mask.profileCode} · ${threeGraphConclusion.mask.classicalPattern}] ${threeGraphConclusion.mask.takeawayText}`,
    coreConclusion: `[${threeGraphConclusion.core.profileCode} · ${threeGraphConclusion.core.classicalPattern}] ${threeGraphConclusion.core.takeawayText}`,
    mirrorConclusion: `[${threeGraphConclusion.mirror.profileCode} · ${threeGraphConclusion.mirror.classicalPattern}] ${threeGraphConclusion.mirror.takeawayText}`,
    readingSynthesis: `${threeGraphConclusion.alignmentLabel}: ${threeGraphConclusion.synthesisSummary}`,
    profileValidity: `${validity.status} (${validity.confidenceScore}%)`,
    peopleOrientation: `People ${peopleOrientation.peoplePercent}% / Tugas ${peopleOrientation.taskPercent}% (${peopleOrientation.dominantOrientation})`,
    teamRole: peopleProfile.teamRole,
    leadershipStyle: peopleProfile.leadershipStyle,
    peopleStrengths: peopleProfile.peopleStrengths.join(' ; '),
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
