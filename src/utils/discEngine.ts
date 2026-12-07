import { DIMENSION_ORDER, DISC_PROFILES, DISC_QUESTIONS } from '../data/discData';
import type {
  AssessmentRecord,
  DiscDimension,
  DiscScores,
  ProfileCode,
  ScoreCategory,
} from '../types/disc';

export const STORAGE_KEYS = {
  RECORDS: 'disc_assessment_records_v1',
  INITIALIZED: 'disc_assessment_initialized_v1',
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

export function calculateScores(answers: Record<number, number>): DiscScores {
  const scores: DiscScores = { D: 0, I: 0, S: 0, C: 0 };
  for (const q of DISC_QUESTIONS) {
    const val = answers[q.id];
    if (typeof val === 'number' && val >= 1 && val <= 4) {
      scores[q.dimension] += val;
    }
  }
  return scores;
}

export function getScoreCategory(score: number): ScoreCategory {
  if (score >= 24) return 'Tinggi';
  if (score >= 17) return 'Sedang';
  return 'Rendah';
}

export function getScorePercentage(score: number): number {
  return Math.round((score / 32) * 100);
}

export function determineProfileType(scores: DiscScores): ProfileCode {
  const ranked: Array<{ dim: DiscDimension; score: number }> = DIMENSION_ORDER.map((dim) => ({
    dim,
    score: scores[dim],
  })).sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return DIMENSION_ORDER.indexOf(a.dim) - DIMENSION_ORDER.indexOf(b.dim);
  });

  const first = ranked[0];
  const second = ranked[1];

  // Jika dimensi pertama dominan jelas (selisih >= 4) atau dimensi kedua di bawah batas tengah 20
  if (first.score - second.score >= 4 || second.score < 20) {
    return first.dim;
  }

  return `${first.dim}${second.dim}` as ProfileCode;
}

// Bangun 32 jawaban terkalibrasi untuk pola target dimensi tertentu (untuk simulasi cepat & data awal)
function buildWeightedAnswers(weights: Record<DiscDimension, number>, seedOffset = 0): Record<number, number> {
  const answers: Record<number, number> = {};
  DISC_QUESTIONS.forEach((q, idx) => {
    const base = weights[q.dimension]; // 1.2 .. 3.9
    // Variasi natural deterministik/pseudo-random ringan agar tampak realistis
    const jitter = ((idx * 7 + seedOffset * 3) % 3) - 1; // -1, 0, +1
    const raw = Math.round(base + jitter * 0.45);
    answers[q.id] = Math.max(1, Math.min(4, raw));
  });
  return answers;
}

export function generateSimulatedAnswers(): Record<number, number> {
  const presets: Array<Record<DiscDimension, number>> = [
    { D: 3.7, I: 3.3, S: 1.9, C: 2.2 }, // DI
    { D: 2.0, I: 3.8, S: 2.8, C: 1.8 }, // I / IS
    { D: 1.8, I: 2.2, S: 3.7, C: 3.4 }, // SC
    { D: 3.4, I: 1.7, S: 2.0, C: 3.6 }, // CD / DC
    { D: 3.8, I: 2.1, S: 1.8, C: 2.1 }, // D
    { D: 1.9, I: 3.3, S: 3.5, C: 2.0 }, // SI
    { D: 2.1, I: 3.4, S: 1.9, C: 3.3 }, // IC / CI
    { D: 3.3, I: 1.9, S: 3.2, C: 2.1 }, // DS / SD
  ];
  const chosen = presets[Math.floor(Math.random() * presets.length)];
  const answers: Record<number, number> = {};
  for (const q of DISC_QUESTIONS) {
    const noise = (Math.random() - 0.5) * 1.1;
    answers[q.id] = Math.max(1, Math.min(4, Math.round(chosen[q.dimension] + noise)));
  }
  return answers;
}

export function createSampleRecords(): AssessmentRecord[] {
  const sampleSpecs: Array<{
    id: string;
    daysAgo: number;
    hour: number;
    name: string;
    role: string;
    weights: Record<DiscDimension, number>;
    seed: number;
  }> = [
    {
      id: 'DISC-20261201-A104',
      daysAgo: 5,
      hour: 9,
      name: 'Aditya Pratama',
      role: 'VP Operasional & Strategi',
      weights: { D: 3.7, I: 3.3, S: 1.9, C: 2.2 },
      seed: 1,
    },
    {
      id: 'DISC-20261202-B219',
      daysAgo: 4,
      hour: 11,
      name: 'Nadia Kusumawardhani',
      role: 'Manajer Pengembangan Bisnis',
      weights: { D: 2.4, I: 3.8, S: 3.1, C: 1.9 },
      seed: 2,
    },
    {
      id: 'DISC-20261203-C342',
      daysAgo: 3,
      hour: 14,
      name: 'Rendra Wijaya',
      role: 'Lead Quality Assurance & Audit',
      weights: { D: 2.1, I: 1.7, S: 2.6, C: 3.8 },
      seed: 3,
    },
    {
      id: 'DISC-20261204-D488',
      daysAgo: 2,
      hour: 10,
      name: 'Siti Rahmawati',
      role: 'People Partner / HRD',
      weights: { D: 1.7, I: 2.9, S: 3.7, C: 2.6 },
      seed: 4,
    },
    {
      id: 'DISC-20261205-E591',
      daysAgo: 1,
      hour: 15,
      name: 'Budi Santoso',
      role: 'Kepala Keuangan & Risiko',
      weights: { D: 3.3, I: 1.8, S: 2.1, C: 3.5 },
      seed: 5,
    },
  ];

  return sampleSpecs.map((spec) => {
    const dt = new Date();
    dt.setDate(dt.getDate() - spec.daysAgo);
    dt.setHours(spec.hour, 25, 0, 0);
    const y = dt.getFullYear();
    const m = String(dt.getMonth() + 1).padStart(2, '0');
    const d = String(dt.getDate()).padStart(2, '0');

    const answers = buildWeightedAnswers(spec.weights, spec.seed);
    const scores = calculateScores(answers);
    const profileType = determineProfileType(scores);

    return {
      id: spec.id,
      timestamp: dt.toISOString(),
      participantName: spec.name,
      roleDepartment: spec.role,
      assessmentDate: `${y}-${m}-${d}`,
      scores,
      profileType,
      answers,
    };
  });
}

export function loadStoredRecords(): AssessmentRecord[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.RECORDS);
    const initialized = localStorage.getItem(STORAGE_KEYS.INITIALIZED);

    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed as AssessmentRecord[];
      }
    }

    // Muat data contoh awal HANYA jika database benar-benar belum pernah diinisialisasi
    if (!initialized) {
      const samples = createSampleRecords();
      localStorage.setItem(STORAGE_KEYS.RECORDS, JSON.stringify(samples));
      localStorage.setItem(STORAGE_KEYS.INITIALIZED, 'true');
      return samples;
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
  const lines = [
    '====================================================',
    'LAPORAN RINGKAS ASESMEN PERILAKU DISC',
    '====================================================',
    `ID Laporan      : ${record.id}`,
    `Nama Peserta    : ${record.participantName}`,
    `Jabatan/Divisi  : ${record.roleDepartment || '-'}`,
    `Tanggal Asesmen : ${formatIndonesianDate(record.assessmentDate)}`,
    '',
    'RINGKASAN SKOR DIMENSI (Skala 8–32, Batas Tengah 20)',
    `- Dominance (D)  : ${record.scores.D}/32 (${getScorePercentage(record.scores.D)}%) — ${getScoreCategory(record.scores.D)}`,
    `- Influence (I)  : ${record.scores.I}/32 (${getScorePercentage(record.scores.I)}%) — ${getScoreCategory(record.scores.I)}`,
    `- Steadiness (S) : ${record.scores.S}/32 (${getScorePercentage(record.scores.S)}%) — ${getScoreCategory(record.scores.S)}`,
    `- Compliance (C) : ${record.scores.C}/32 (${getScorePercentage(record.scores.C)}%) — ${getScoreCategory(record.scores.C)}`,
    '',
    `TIPE PROFIL     : ${insight.code} — ${insight.archetype}`,
    `Gambaran Umum   : ${insight.overview}`,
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

export function exportRecordsToCSV(records: AssessmentRecord[]): void {
  const questionHeaders = Array.from({ length: 32 }, (_, i) => `Q${i + 1}`);
  const headers = [
    'No',
    'ID',
    'Timestamp',
    'Nama Lengkap',
    'Jabatan/Divisi/Instansi',
    'Tanggal Asesmen',
    'Skor D',
    'Skor I',
    'Skor S',
    'Skor C',
    'Kategori D',
    'Kategori I',
    'Kategori S',
    'Kategori C',
    'Tipe Profil',
    'Arketipe Profil',
    ...questionHeaders,
  ];

  const rows = records.map((rec, index) => {
    const insight = DISC_PROFILES[rec.profileType];
    const qValues = Array.from({ length: 32 }, (_, i) => rec.answers[i + 1] ?? '');
    return [
      index + 1,
      rec.id,
      rec.timestamp,
      rec.participantName,
      rec.roleDepartment || '',
      rec.assessmentDate,
      rec.scores.D,
      rec.scores.I,
      rec.scores.S,
      rec.scores.C,
      getScoreCategory(rec.scores.D),
      getScoreCategory(rec.scores.I),
      getScoreCategory(rec.scores.S),
      getScoreCategory(rec.scores.C),
      rec.profileType,
      insight.archetype,
      ...qValues,
    ]
      .map(escapeCsvCell)
      .join(',');
  });

  // UTF-8 BOM agar Excel membaca karakter dan kolom dengan rapi
  const csvContent = '\uFEFF' + [headers.map(escapeCsvCell).join(','), ...rows].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `Rekap_Asesmen_DISC_${getTodayIsoDate()}.csv`;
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
  const payload = {
    type: 'ASSESSMENT_SUBMISSION',
    id: record.id,
    timestamp: record.timestamp,
    participantName: record.participantName,
    roleDepartment: record.roleDepartment,
    assessmentDate: record.assessmentDate,
    scores: record.scores,
    profileType: record.profileType,
    archetype: insight.archetype,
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
