import { DISC_PROFILES } from '../data/discData';
import type {
  AssessmentRecord,
  BehavioralContinuumAnalysis,
  BlindspotAlert,
  ComparisonParticipantEntry,
  ContinuumKey,
  ContinuumPin,
  DiscDimension,
  LeadershipFactorKey,
  MemberRoleAssignment,
  SavedTeamComparisonWorksheet,
  TeamAlignmentWorksheetRow,
  TeamComparisonReport,
  TeamLeadershipComparison,
  TeamLeadershipFactorSummary,
  TeamLeadershipMemberRow,
  TeamRoleAssignee,
  TeamRoleKey,
  TeamRoleRecommendation,
} from '../types/disc';
import {
  computeCircumplexPoint,
  evaluateLeadershipFactors,
  getRecordMetrics,
  isValidWebhookUrl,
} from './discEngine';

export const LEADER_COLOR_HEX = '#0F172A';

export const MEMBER_COLOR_PALETTE: string[] = [
  '#4F46E5', // Indigo (A1)
  '#0D9488', // Teal (A2)
  '#E11D48', // Rose (A3)
  '#D97706', // Amber (A4)
  '#7C3AED', // Violet (A5)
  '#0284C7', // Sky (A6)
  '#059669', // Emerald (A7)
  '#C026D3', // Fuchsia (A8)
  '#EA580C', // Orange (A9)
  '#2563EB', // Blue (A10)
];

export function getMemberColor(index: number): string {
  return MEMBER_COLOR_PALETTE[index % MEMBER_COLOR_PALETTE.length];
}

export function generateComparisonId(): string {
  const now = new Date();
  const datePart = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(
    now.getDate()
  ).padStart(2, '0')}`;
  const randomPart = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `TEAM-${datePart}-${randomPart}`;
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function shortName(fullName: string): string {
  const parts = fullName.trim().split(/\s+/);
  return parts[0] || fullName;
}

/**
 * Computes a person's position (0..100) on each of the 6 DISC Behavioral Continua
 * from their Mirror/Overall (G3) normalized scores (-8..+8).
 *   0   = Strong Left Pole
 *   50  = Balanced / Midpoint
 *   100 = Strong Right Pole
 */
export function computeContinuumScores(record: AssessmentRecord): Record<ContinuumKey, number> {
  const g3 = getRecordMetrics(record).graph3;
  // Normalize linear combination of -8..+8 graph values into 0..100
  const mapTo100 = (raw: number, maxSpan: number) =>
    Math.round(clamp(50 + (raw / maxSpan) * 44, 6, 94));

  return {
    // 1. Daring (D+I) vs Careful (C+S)
    daring_careful: mapTo100(g3.C * 0.65 + g3.S * 0.45 - (g3.D * 0.65 + g3.I * 0.45), 11),
    // 2. Skeptical (D+C) vs Accepting (I+S)
    skeptical_accepting: mapTo100(g3.I * 0.55 + g3.S * 0.55 - (g3.D * 0.5 + g3.C * 0.6), 11),
    // 3. Outgoing (I+D) vs Private (C+S)
    outgoing_private: mapTo100(g3.C * 0.65 + g3.S * 0.45 - (g3.I * 0.75 + g3.D * 0.35), 11),
    // 4. Patient (S+C) vs Driven (D+I)
    patient_driven: mapTo100(g3.D * 0.75 + g3.I * 0.35 - (g3.S * 0.7 + g3.C * 0.35), 11),
    // 5. Tactful (S+I) vs Frank (D+C)
    tactful_frank: mapTo100(g3.D * 0.7 + g3.C * 0.35 - (g3.S * 0.6 + g3.I * 0.45), 11),
    // 6. Accommodating (S+I) vs Strong-willed (D+C)
    accommodating_strongwilled: mapTo100(
      g3.D * 0.72 + g3.C * 0.42 - (g3.S * 0.65 + g3.I * 0.42),
      11.5
    ),
  };
}

interface ContinuumDefinition {
  key: ContinuumKey;
  title: string;
  leftPole: string;
  leftPoleIndo: string;
  rightPole: string;
  rightPoleIndo: string;
  focusTitle: string;
  leaderLeftVsRightMembers: string;
  leaderRightVsLeftMembers: string;
  alignedLeftNote: string;
  alignedRightNote: string;
  alignedMidNote: string;
  peerContrastTemplate: (leftTag: string, rightTag: string) => string;
  strategiesDivergent: [string, string, string];
  strategiesLeftCluster: [string, string, string];
  strategiesRightCluster: [string, string, string];
  strategiesBalanced: [string, string, string];
}

const CONTINUUM_DEFINITIONS: ContinuumDefinition[] = [
  {
    key: 'daring_careful',
    title: 'Daring — Careful',
    leftPole: 'Daring',
    leftPoleIndo: 'Berani & Progresif',
    rightPole: 'Careful',
    rightPoleIndo: 'Hati-hati & Teliti',
    focusTitle: 'Keseimbangan Eksekusi Cepat vs. Kontrol Risiko (Daring–Careful)',
    leaderLeftVsRightMembers:
      'Pimpinan cenderung bergerak cepat dan berani mengambil risiko (Daring), sedangkan mayoritas anggota lebih berhati-hati (Careful). Pimpinan perlu menyediakan kriteria batas risiko yang jelas agar anggota tidak merasa terburu-buru tanpa data.',
    leaderRightVsLeftMembers:
      'Pimpinan cenderung sangat teliti dan penuh pertimbangan (Careful), sementara mayoritas anggota lebih berani bereksperimen (Daring). Pimpinan perlu memberi ruang uji coba terukur (pilot project) agar inisiatif anggota tidak terasa terhambat.',
    alignedLeftNote:
      'Pimpinan dan mayoritas anggota sama-sama cenderung Daring — sangat kuat dalam akselerasi dan inovasi, namun tim perlu checklist verifikasi wajib sebelum eksekusi final.',
    alignedRightNote:
      'Pimpinan dan mayoritas anggota sama-sama cenderung Careful — kualitas dan mitigasi risiko sangat terjaga, namun perlu tenggat keputusan tegas agar tidak terjebak analisis berkepanjangan.',
    alignedMidNote:
      'Posisi Pimpinan dan mayoritas anggota relatif seimbang pada skala Daring–Careful, memudahkan adaptasi antara fase eksperimen dan fase kontrol kualitas.',
    peerContrastTemplate: (leftTag, rightTag) =>
      `${leftTag} sangat Daring (progresif) sedangkan ${rightTag} sangat Careful (teliti) — pasangan ini sangat ideal untuk saling melengkapi jika disepakati tahap ideasi terlebih dahulu sebelum tahap audit detail.`,
    strategiesDivergent: [
      'Pisahkan rapat "Eksplorasi Ide" (ruang untuk sisi Daring) dari rapat "Validasi & Mitigasi Risiko" (ruang untuk sisi Careful).',
      'Tetapkan ambang batas keputusan (mana keputusan cepat yang boleh langsung dieksekusi vs keputusan strategis yang wajib review data).',
      'Jadikan anggota Careful sebagai peninjau prarilis dan anggota Daring sebagai penggerak uji coba awal (pilot).',
    ],
    strategiesLeftCluster: [
      'Pasang daftar periksa prarilis (Pre-Mortem Checklist) 5 menit sebelum proyek diluncurkan untuk menutup potensi celah risiko.',
      'Tunjuk satu orang secara bergilir sebagai penguji kritis (Devil’s Advocate) guna menguji asumsi optimistis tim.',
      'Dokumentasikan keputusan penting beserta indikator evaluasi agar kecepatan tetap terukur.',
    ],
    strategiesRightCluster: [
      'Gunakan prinsip "80% data cukup untuk keputusan operasional" agar tim tidak menunda eksekusi terlalu lama.',
      'Tetapkan batas waktu tegas (time-box) pada setiap fase analisis dan tinjauan dokumen.',
      'Dorong eksperimen skala kecil dengan risiko terbatas untuk membangun keberanian iteratif.',
    ],
    strategiesBalanced: [
      'Manfaatkan keseimbangan tim dengan membagi fase proyek secara runtut: riset cepat → uji coba → verifikasi mutu.',
      'Pertahankan forum evaluasi rutin agar anggota tetap berani mengajukan ide baru sekaligus disiplin pada standar.',
      'Pastikan ekspektasi tingkat ketelitian disampaikan di awal setiap penugasan.',
    ],
  },
  {
    key: 'skeptical_accepting',
    title: 'Skeptical — Accepting',
    leftPole: 'Skeptical',
    leftPoleIndo: 'Kritis & Objektif',
    rightPole: 'Accepting',
    rightPoleIndo: 'Terbuka & Percaya',
    focusTitle: 'Kepercayaan Tim & Kualitas Tantangan Kritis (Skeptical–Accepting)',
    leaderLeftVsRightMembers:
      'Pimpinan cenderung kritis dan menguji argumen (Skeptical), sementara mayoritas anggota lebih terbuka dan kooperatif (Accepting). Pimpinan perlu menyampaikan pertanyaan kritis dengan nada konstruktif agar anggota tidak menangkapnya sebagai ketidakpercayaan.',
    leaderRightVsLeftMembers:
      'Pimpinan cenderung terbuka dan mudah memberi kepercayaan (Accepting), sementara mayoritas anggota lebih kritis dan menuntut bukti objektif (Skeptical). Pimpinan perlu menyajikan data pendukung sejak awal ketika mengarahkan perubahan.',
    alignedLeftNote:
      'Pimpinan dan mayoritas anggota sama-sama Skeptical — standar objektivitas dan ketajaman analisis tinggi, namun perlu perhatian pada apresiasi positif agar iklim kerja tetap hangat.',
    alignedRightNote:
      'Pimpinan dan mayoritas anggota sama-sama Accepting — kolaborasi terasa harmonis dan suportif, namun tim perlu melatih pertanyaan kritis agar asumsi lemah tetap terdeteksi.',
    alignedMidNote:
      'Pimpinan dan anggota berada pada keseimbangan sehat antara keterbukaan dan daya kritis, memudahkan diskusi yang jujur tanpa memicu defensif.',
    peerContrastTemplate: (leftTag, rightTag) =>
      `${leftTag} cenderung Skeptical (menguji celah) sedangkan ${rightTag} cenderung Accepting (membangun kepercayaan) — luruskan ekspektasi bahwa pertanyaan kritis ditujukan pada proses/data, bukan personal.`,
    strategiesDivergent: [
      'Awali sesi evaluasi dengan mengakui hal yang sudah berjalan baik sebelum masuk ke kritik objektif.',
      'Gunakan format umpan balik berbasis data & dampak kerja (bukan opini personal) agar kedua sisi merasa dihargai.',
      'Libatkan anggota Skeptical pada tahap review risiko dan anggota Accepting pada fasilitasi kolaborasi lintas unit.',
    ],
    strategiesLeftCluster: [
      'Biasakan menutup rapat dengan apresiasi konkret atas kontribusi anggota agar moral tim tetap kuat.',
      'Bedakan dengan jelas antara "menguji ide" dan "meragukan kapabilitas individu".',
      'Ajak tim merayakan pencapaian milestone kecil sebelum langsung melompat ke evaluasi berikutnya.',
    ],
    strategiesRightCluster: [
      'Masukkan pertanyaan wajib "Apa potensi kendala terbesarnya?" di setiap persetujuan rencana kerja.',
      'Biasakan verifikasi silang atas asumsi jadwal, anggaran, dan ketergantungan lintas tim.',
      'Berikan ruang aman bagi anggota untuk menyampaikan ketidaksetujuan secara terbuka.',
    ],
    strategiesBalanced: [
      'Pertahankan dialog dua arah yang memadukan apresiasi tulus dan evaluasi berbasis bukti.',
      'Gunakan standar evaluasi objektif (KPI/SLA) sebagai acuan bersama dalam pengambilan keputusan.',
      'Rotasi peran fasilitator rapat agar perspektif kritis maupun suportif sama-sama terwakili.',
    ],
  },
  {
    key: 'outgoing_private',
    title: 'Outgoing — Private',
    leftPole: 'Outgoing',
    leftPoleIndo: 'Ekspresif & Interaktif',
    rightPole: 'Private',
    rightPoleIndo: 'Reflektif & Terukur',
    focusTitle: 'Ritme Komunikasi & Ruang Kolaborasi (Outgoing–Private)',
    leaderLeftVsRightMembers:
      'Pimpinan cenderung ekspresif dan suka berdiskusi langsung (Outgoing), sedangkan mayoritas anggota lebih reflektif dan butuh waktu berpikir tenang (Private). Pimpinan perlu membagikan agenda rapat lebih awal agar anggota Private dapat memberi masukan optimal.',
    leaderRightVsLeftMembers:
      'Pimpinan cenderung tenang dan berkomunikasi seperlunya (Private), sementara mayoritas anggota energik melalui diskusi terbuka (Outgoing). Pimpinan perlu menyediakan sesi check-in interaktif singkat agar anggota tetap merasa terhubung dan didengar.',
    alignedLeftNote:
      'Pimpinan dan mayoritas anggota sama-sama Outgoing — rapat sangat hidup dan cepat membangun jejaring, namun perlu catatan tertulis (notulensi/action items) agar diskusi tidak melebar.',
    alignedRightNote:
      'Pimpinan dan mayoritas anggota sama-sama Private — tim fokus bekerja mendalam tanpa banyak distraksi, namun perlu jadwal sinkronisasi berkala agar informasi penting tidak tersimpan di silo masing-masing.',
    alignedMidNote:
      'Pimpinan dan anggota memiliki proporsi energi komunikasi yang seimbang antara diskusi verbal dan kerja reflektif mandiri.',
    peerContrastTemplate: (leftTag, rightTag) =>
      `${leftTag} sangat Outgoing (berpikir sambil berbicara) sedangkan ${rightTag} sangat Private (berpikir mendalam sebelum berbicara) — atur giliran bicara dalam rapat agar ide ${rightTag} tidak tertutupi.`,
    strategiesDivergent: [
      'Kirimkan agenda & bahan bacaan H-1 sebelum rapat agar anggota Private siap berkontribusi setara dengan anggota Outgoing.',
      'Kombinasikan saluran komunikasi: diskusi cepat/verbal untuk brainstorming, dan ringkasan tertulis untuk keputusan final.',
      'Hormati jam kerja fokus (deep work block) tanpa interupsi mendadak di samping jam kolaborasi terjadwal.',
    ],
    strategiesLeftCluster: [
      'Tutup setiap diskusi verbal dengan 3 poin tertulis: siapa mengerjakan apa, dan kapan tenggatnya.',
      'Gunakan timer pada sesi brainstorming agar energi tinggi tetap menghasilkan keputusan konkret.',
      'Alokasikan waktu khusus untuk pengerjaan dokumen teknis yang membutuhkan konsentrasi penuh.',
    ],
    strategiesRightCluster: [
      'Jadwalkan stand-up mingguan 15 menit yang terstruktur agar setiap anggota berbagi progres dan hambatan.',
      'Sediakan papan status kerja bersama (shared tracker) sehingga transparansi terjaga tanpa rapat berlebihan.',
      'Tunjuk juru bicara tim yang siap ketika harus melakukan presentasi atau koordinasi eksternal intensif.',
    ],
    strategiesBalanced: [
      'Pasangkan anggota Outgoing dan Private saat presentasi lintas unit: persiapan materi yang matang + penyampaian yang menarik.',
      'Pertahankan pola rapat hybrid yang memberi ruang bicara langsung sekaligus kanal masukan tertulis.',
      'Pastikan semua keputusan penting terdokumentasi di tempat yang mudah diakses seluruh tim.',
    ],
  },
  {
    key: 'patient_driven',
    title: 'Patient — Driven',
    leftPole: 'Patient',
    leftPoleIndo: 'Sabar & Stabil',
    rightPole: 'Driven',
    rightPoleIndo: 'Cepat & Berorientasi Target',
    focusTitle: 'Tempo Kerja, Tenggat & Prioritas Timeline (Patient–Driven)',
    leaderLeftVsRightMembers:
      'Pimpinan cenderung menjaga ritme kerja yang stabil dan bertahap (Patient), sementara mayoritas anggota bertempo cepat dan mengejar hasil segera (Driven). Pimpinan perlu menetapkan target jangka pendek yang jelas agar energi anggota tersalurkan produktif.',
    leaderRightVsLeftMembers:
      'Pimpinan cenderung bertempo sangat cepat dan berorientasi target ketat (Driven), sementara mayoritas anggota bekerja paling optimal pada ritme teratur (Patient). Pimpinan perlu memetakan prioritas secara jelas agar tidak semua tugas dilabeli "darurat".',
    alignedLeftNote:
      'Pimpinan dan mayoritas anggota sama-sama Patient — ritme tim sangat stabil, minim burnout, dan konsisten dalam pelayanan, namun perlu pemicu urgensi saat menghadapi target ketat.',
    alignedRightNote:
      'Pimpinan dan mayoritas anggota sama-sama Driven — kecepatan eksekusi dan ambisi hasil sangat tinggi, namun Pimpinan perlu menjaga jeda pemulihan agar kualitas dan energi tim tidak terkuras.',
    alignedMidNote:
      'Tempo kerja Pimpinan dan mayoritas anggota berada di zona seimbang antara konsistensi harian dan dorongan pencapaian target.',
    peerContrastTemplate: (leftTag, rightTag) =>
      `${rightTag} sangat Driven (bertempo cepat) sedangkan ${leftTag} sangat Patient (bertempo stabil) — perlu pembagian timeline, milestone, dan definisi "prioritas utama" yang sangat jelas.`,
    strategiesDivergent: [
      'Klasifikasikan tugas secara transparan: Prioritas P1 (butuh akselerasi cepat) vs operasional rutin (ritme stabil).',
      'Pecah target besar menjadi milestone mingguan yang terukur agar anggota Driven melihat progres dan anggota Patient tidak kaget.',
      'Hindari perubahan prioritas mendadak tanpa menjelaskan tugas lama mana yang boleh ditunda.',
    ],
    strategiesLeftCluster: [
      'Tetapkan tenggat waktu internal lebih awal (buffer 20%) untuk menjaga momentum penyelesaian.',
      'Gunakan indikator progres mingguan yang terlihat jelas agar urgensi target tetap terjaga.',
      'Tentukan "owner akselerasi" saat tim menangani proyek strategis dengan jadwal padat.',
    ],
    strategiesRightCluster: [
      'Batasi jumlah proyek prioritas berjalan secara paralel (Work-In-Progress limit) untuk mencegah kelelahan tim.',
      'Sisipkan sesi evaluasi mutu sebelum pengiriman agar kecepatan tinggi tidak mengorbankan ketelitian.',
      'Jadwalkan jeda retrospektif singkat setelah sprint padat untuk memulihkan fokus tim.',
    ],
    strategiesBalanced: [
      'Sinergikan anggota Driven untuk mendorong inisiatif baru dan anggota Patient untuk menjaga konsistensi operasional harian.',
      'Selaraskan kalender kerja tim di awal bulan agar fase puncak (peak load) dapat diantisipasi bersama.',
      'Evaluasi beban kerja secara adil agar anggota stabil tidak menanggung dampak keterlambatan mendadak.',
    ],
  },
  {
    key: 'tactful_frank',
    title: 'Tactful — Frank',
    leftPole: 'Tactful',
    leftPoleIndo: 'Diplomatis & Menjaga Rasa',
    rightPole: 'Frank',
    rightPoleIndo: 'Lugas & Langsung ke Inti',
    focusTitle: 'Gaya Umpan Balik & Penyelesaian Konflik (Tactful–Frank)',
    leaderLeftVsRightMembers:
      'Pimpinan cenderung menyampaikan koreksi secara halus dan diplomatis (Tactful), sedangkan mayoritas anggota lebih suka arahan lugas langsung ke pokok masalah (Frank). Pimpinan perlu mempertegas ekspektasi agar pesan koreksi tidak terlewat.',
    leaderRightVsLeftMembers:
      'Pimpinan cenderung berbicara lugas dan langsung ke inti (Frank), sementara mayoritas anggota lebih peka terhadap nuansa penyampaian (Tactful). Pimpinan perlu memberi konteks tujuan positif sebelum menyampaikan koreksi langsung.',
    alignedLeftNote:
      'Pimpinan dan mayoritas anggota sama-sama Tactful — hubungan antaranggota sangat terjaga dan minim konflik terbuka, namun perlu keberanian mengangkat masalah sensitif sebelum berlarut.',
    alignedRightNote:
      'Pimpinan dan mayoritas anggota sama-sama Frank — komunikasi sangat efisien dan transparan tanpa basa-basi, namun tetap perlu menjaga empati ketika berinteraksi dengan pihak eksternal.',
    alignedMidNote:
      'Gaya umpan balik Pimpinan dan tim berada di titik seimbang antara kejujuran lugas dan kepedulian interpersonal.',
    peerContrastTemplate: (leftTag, rightTag) =>
      `${rightTag} sangat Frank (langsung ke inti) sedangkan ${leftTag} sangat Tactful (diplomatis) — sepakati norma umpan balik agar kelugasan tidak disalahartikan sebagai kemarahan dan kehalusan tidak dianggap keraguan.`,
    strategiesDivergent: [
      'Gunakan formula umpan balik "Konteks → Fakta Lugas → Solusi Bersama" agar jelas sekaligus tetap menghargai perasaan.',
      'Lakukan koreksi individu secara empat mata (1-on-1), bukan di forum terbuka, terutama bagi anggota Tactful.',
      'Minta konfirmasi ulang ("Apa poin kunci yang kita sepakati?") agar pesan halus tidak menimbulkan multitafsir.',
    ],
    strategiesLeftCluster: [
      'Adakan sesi "Isu di Atas Meja" secara berkala agar kendala nyata dibahas terbuka sebelum membesar.',
      'Dorong anggota menyampaikan penolakan atau koreksi secara spesifik (apa yang perlu diubah & alasannya).',
      'Dokumentasikan standar kinerja objektif agar evaluasi mengacu pada fakta, bukan rasa sungkan.',
    ],
    strategiesRightCluster: [
      'Tambahkan kalimat penyangga apresiasi saat berkomunikasi dengan unit lain yang budayanya lebih diplomatis.',
      'Sepakati aturan main diskusi: "keras pada masalah, tetap hormat pada orangnya".',
      'Pastikan umpan balik lugas selalu diakhiri dengan langkah perbaikan yang konkret.',
    ],
    strategiesBalanced: [
      'Manfaatkan anggota Tactful untuk negosiasi sensitif/relasi pemangku kepentingan dan anggota Frank untuk eskalasi cepat.',
      'Jaga budaya umpan balik rutin (bukan hanya saat ada kesalahan) agar komunikasi tetap terbuka.',
      'Review kesepakatan komunikasi tim setiap kuartal untuk memastikan rasa aman psikologis.',
    ],
  },
  {
    key: 'accommodating_strongwilled',
    title: 'Accommodating — Strong-willed',
    leftPole: 'Accommodating',
    leftPoleIndo: 'Fleksibel & Kooperatif',
    rightPole: 'Strong-willed',
    rightPoleIndo: 'Tegas & Kuat Pendirian',
    focusTitle: 'Otoritas Keputusan & Mekanisme Debat Sehat (Accommodating–Strong-willed)',
    leaderLeftVsRightMembers:
      'Pimpinan cenderung fleksibel dan mencari konsensus (Accommodating), sementara mayoritas anggota memiliki pendirian sangat kuat (Strong-willed). Pimpinan perlu menetapkan mekanisme pengambilan keputusan final agar diskusi tidak berlarut menjadi tarik-menarik opini.',
    leaderRightVsLeftMembers:
      'Pimpinan cenderung tegas dan kuat pendirian (Strong-willed), sementara mayoritas anggota cenderung mengalah dan menyesuaikan diri (Accommodating). Pimpinan perlu aktif memancing pendapat alternatif agar anggota tidak sekadar "ikut saja" padahal melihat risiko.',
    alignedLeftNote:
      'Pimpinan dan mayoritas anggota sama-sama Accommodating — tim sangat kompak dan minim friksi ego, namun perlu ketegasan dalam mempertahankan batas kapasitas kerja saat menerima permintaan dari luar unit.',
    alignedRightNote:
      'Pimpinan dan mayoritas anggota sama-sama Strong-willed — daya juang dan komitmen tim sangat tinggi, namun Pimpinan perlu memfasilitasi aturan debat sehat agar perbedaan pendapat cepat berujung pada komitmen bersama.',
    alignedMidNote:
      'Komposisi ketegasan dan fleksibilitas di dalam tim cukup proporsional, mendukung negosiasi yang sehat antara prinsip dan adaptasi.',
    peerContrastTemplate: (leftTag, rightTag) =>
      `${rightTag} sangat Strong-willed (tegas mempertahankan argumen) sedangkan ${leftTag} sangat Accommodating (mudah mengalah) — Pimpinan perlu memastikan suara ${leftTag} tetap terakomodasi dalam pengambilan keputusan.`,
    strategiesDivergent: [
      'Gunakan prinsip "Disagree and Commit": semua boleh berargumen sebelum putusan, tetapi satu suara setelah Pimpinan mengetok keputusan.',
      'Mintalah pendapat anggota Accommodating lebih dahulu dalam rapat sebelum anggota Strong-willed mengemukakan posisi tegasnya.',
      'Definisikan batas kewenangan masing-masing peran (RACI) agar adu argumen tidak terjadi di area yang sama.',
    ],
    strategiesLeftCluster: [
      'Latih tim menetapkan prioritas tegas ("berani berkata belum bisa sekarang") ketika beban kerja melebihi kapasitas.',
      'Pastikan Pimpinan menutup setiap diskusi dengan keputusan eksplisit, bukan kesimpulan mengambang.',
      'Gunakan data dan SLA sebagai dasar negosiasi saat menghadapi tekanan dari unit eksternal.',
    ],
    strategiesRightCluster: [
      'Terapkan aturan debat berbasis kriteria objektif (dampak, biaya, risiko) agar tidak berubah menjadi adu ego.',
      'Gunakan waktu jeda (cooling-off) singkat bila diskusi memanas, lalu kembali dengan opsi solusi tertulis.',
      'Tegaskan mandat Pimpinan sebagai pemutus akhir (tie-breaker) saat dua opsi kuat sama-sama memiliki dasar logis.',
    ],
    strategiesBalanced: [
      'Jaga mekanisme keputusan transparan: mana area konsensus tim dan mana area hak prerogatif pimpinan.',
      'Berdayakan anggota Strong-willed untuk membela kepentingan tim di forum eksternal dan anggota Accommodating untuk merawat kohesi internal.',
      'Lakukan evaluasi kolaborasi secara berkala untuk memastikan tidak ada anggota yang terlalu dominan atau terlalu pasif.',
    ],
  },
];

function assignPinLanes(rawPins: Omit<ContinuumPin, 'displayPercent' | 'lane'>[]): ContinuumPin[] {
  const sorted = [...rawPins].sort((a, b) => a.score - b.score);
  const laneLastPercent: number[] = [];

  return sorted.map((pin) => {
    const clampedPct = clamp(pin.score, 5, 95);
    let assignedLane = 0;
    while (
      assignedLane < laneLastPercent.length &&
      clampedPct - laneLastPercent[assignedLane] < 9.5
    ) {
      assignedLane++;
    }
    laneLastPercent[assignedLane] = clampedPct;
    return {
      ...pin,
      displayPercent: clampedPct,
      lane: Math.min(assignedLane, 3),
    };
  });
}

function buildBlindspotAlerts(
  quadrantSpread: TeamComparisonReport['quadrantSpread'],
  allEntries: ComparisonParticipantEntry[]
): BlindspotAlert[] {
  const alerts: BlindspotAlert[] = [];
  const total = allEntries.length;

  const missingMap: Record<DiscDimension, { title: string; message: string }> = {
    D: {
      title: 'Blindspot Kuadran D (Dominance · 0%)',
      message:
        'Tim ini tidak memiliki profil D — berpotensi lambat dalam mengambil keputusan cepat, menetapkan target agresif, atau menantang status quo saat situasi mendesak.',
    },
    I: {
      title: 'Blindspot Kuadran i (Influence · 0%)',
      message:
        'Tim ini tidak memiliki profil i — berpotensi kurang optimal dalam persuasi lintas unit, membangun antusiasme ide baru, atau menjaga energi komunikasi eksternal.',
    },
    S: {
      title: 'Blindspot Kuadran S (Steadiness · 0%)',
      message:
        'Tim ini tidak memiliki profil S — berpotensi kesulitan menjaga ritme operasional yang stabil, konsistensi follow-through harian, dan harmonisasi beban kerja jangka panjang.',
    },
    C: {
      title: 'Blindspot Kuadran C (Conscientiousness · 0%)',
      message:
        'Tim ini tidak memiliki profil C — berpotensi melewatkan detail verifikasi data, dokumentasi SOP, serta kontrol kualitas dan mitigasi risiko sebelum rilis.',
    },
  };

  for (const q of quadrantSpread) {
    if (q.count === 0) {
      alerts.push({
        id: `missing-${q.quadrant}`,
        severity: 'high',
        title: missingMap[q.quadrant].title,
        message: missingMap[q.quadrant].message,
      });
    }
  }

  // Check over-concentration (> 65% in a single quadrant when team >= 3)
  if (total >= 3) {
    const concentrated = quadrantSpread.find((q) => q.percent >= 67);
    if (concentrated) {
      alerts.push({
        id: `concentration-${concentrated.quadrant}`,
        severity: 'medium',
        title: `Konsentrasi Tinggi di Kuadran ${concentrated.shortLabel} (${concentrated.percent}%)`,
        message: `Mayoritas anggota (${concentrated.count} dari ${total} orang) terkumpul di kuadran ${concentrated.label}. Tim cenderung berpikir seragam sehingga perlu perspektif pembanding secara sengaja agar tidak terjebak bias kelompok.`,
      });
    }
  }

  // Check priority coverage gap on People vs Task axes
  const avgX = allEntries.reduce((sum, e) => sum + e.point.x, 0) / Math.max(1, total);
  const avgY = allEntries.reduce((sum, e) => sum + e.point.y, 0) / Math.max(1, total);

  if (avgX < -0.38 && alerts.length < 4) {
    alerts.push({
      id: 'axis-task-heavy',
      severity: 'medium',
      title: 'Kecenderungan Kuat pada Orientasi Tugas (Task-Heavy)',
      message:
        'Pusat gravitasi tim condong kuat ke sisi Tugas (D/C). Pastikan Pimpinan mengalokasikan waktu khusus untuk membangun kedekatan relasional dan koordinasi lintas pemangku kepentingan.',
    });
  } else if (avgX > 0.38 && alerts.length < 4) {
    alerts.push({
      id: 'axis-people-heavy',
      severity: 'medium',
      title: 'Kecenderungan Kuat pada Orientasi Relasi (People-Heavy)',
      message:
        'Pusat gravitasi tim condong kuat ke sisi Manusia (i/S). Pastikan setiap diskusi hangat selalu diikuti indikator kinerja, data verifikasi, dan keputusan objektif yang tegas.',
    });
  }

  if (avgY < -0.38 && alerts.length < 4) {
    alerts.push({
      id: 'axis-measured-heavy',
      severity: 'medium',
      title: 'Tempo Kelompok Cenderung Hati-hati & Terukur',
      message:
        'Sebagian besar anggota berada di belahan bawah (S/C). Tim kuat dalam ketelitian dan stabilitas, namun perlu mekanisme akselerasi saat menghadapi peluang atau krisis cepat.',
    });
  }

  return alerts;
}

const ROLE_SHORT_LABELS: Record<TeamRoleKey, string> = {
  driver: 'Driver (Pengambil Keputusan & Target)',
  influencer: 'Influencer (Ideasi & Komunikasi)',
  stabilizer: 'Stabilizer (Ritme & Eksekusi Harian)',
  analyzer: 'Analyzer (Kualitas, Data & Risiko)',
};

const ROLE_CONTRIBUTION_PHRASES: Record<TeamRoleKey, string> = {
  driver: 'mempercepat eksekusi target, mengambil keputusan taktis, dan mendorong penyelesaian hambatan',
  influencer: 'memantik ideasi, menjaga energi kolaborasi, dan memperkuat komunikasi lintas unit',
  stabilizer: 'merawat ritme operasional harian, konsistensi tindak lanjut, dan keharmonisan kerja tim',
  analyzer: 'memverifikasi akurasi data, menjaga kepatuhan standar/SOP, dan mendeteksi dini potensi risiko',
};

function formatAssigneeList(list: TeamRoleAssignee[]): string {
  if (list.length === 0) return '';
  const labels = list.map((item) => `[${item.roleTag}] ${item.name} (${item.profileCode})`);
  if (labels.length === 1) return labels[0];
  if (labels.length === 2) return `${labels[0]} dan ${labels[1]}`;
  return `${labels.slice(0, -1).join(', ')}, serta ${labels[labels.length - 1]}`;
}

function buildRoleMatrixAndMemberAssignments(
  allEntries: ComparisonParticipantEntry[],
  continuumByRecord: Map<string, Record<ContinuumKey, number>>
): {
  roleMatrix: TeamRoleRecommendation[];
  memberRoleAssignments: MemberRoleAssignment[];
} {
  const scoreMemberForRole = (entry: ComparisonParticipantEntry, role: TeamRoleKey): number => {
    const g3 = getRecordMetrics(entry.record).graph3;
    const c = continuumByRecord.get(entry.record.id)!;
    // Transform -8..+8 to 0..100
    const norm = (val: number) => clamp(50 + val * 6.25, 5, 98);

    if (role === 'driver') {
      return Math.round(
        clamp(
          norm(g3.D) * 0.45 +
            c.patient_driven * 0.25 +
            c.accommodating_strongwilled * 0.18 +
            (100 - c.daring_careful) * 0.12,
          20,
          98
        )
      );
    }
    if (role === 'influencer') {
      return Math.round(
        clamp(
          norm(g3.I) * 0.48 +
            (100 - c.outgoing_private) * 0.28 +
            c.skeptical_accepting * 0.14 +
            (100 - c.daring_careful) * 0.1,
          20,
          98
        )
      );
    }
    if (role === 'stabilizer') {
      return Math.round(
        clamp(
          norm(g3.S) * 0.48 +
            (100 - c.patient_driven) * 0.24 +
            (100 - c.tactful_frank) * 0.16 +
            c.skeptical_accepting * 0.12,
          20,
          98
        )
      );
    }
    // analyzer
    return Math.round(
      clamp(
        norm(g3.C) * 0.48 +
          c.daring_careful * 0.26 +
          (100 - c.skeptical_accepting) * 0.16 +
          c.outgoing_private * 0.1,
        20,
        98
      )
    );
  };

  const allRoleKeys: TeamRoleKey[] = ['driver', 'influencer', 'stabilizer', 'analyzer'];

  // Precompute per-member scores across all 4 roles so every single member has a guaranteed primary role
  const scoresByRecord = new Map<
    string,
    Array<{ roleKey: TeamRoleKey; fitScore: number }>
  >();
  const bestRoleByRecord = new Map<string, TeamRoleKey>();

  for (const entry of allEntries) {
    const rankedRoles = allRoleKeys
      .map((roleKey) => ({ roleKey, fitScore: scoreMemberForRole(entry, roleKey) }))
      .sort((a, b) => b.fitScore - a.fitScore);
    scoresByRecord.set(entry.record.id, rankedRoles);
    bestRoleByRecord.set(entry.record.id, rankedRoles[0].roleKey);
  }

  const toAssignee = (
    entry: ComparisonParticipantEntry,
    fitScore: number
  ): TeamRoleAssignee => ({
    recordId: entry.record.id,
    roleTag: entry.roleTag,
    name: entry.record.participantName,
    profileCode: entry.record.profileType,
    colorHex: entry.colorHex,
    fitScore,
  });

  const roleDefs: Array<{
    key: TeamRoleKey;
    title: string;
    shortTitle: string;
    subtitle: string;
    buildRationale: (
      primary: ComparisonParticipantEntry,
      secondary: ComparisonParticipantEntry | null,
      supporting: TeamRoleAssignee[]
    ) => string;
  }> = [
    {
      key: 'driver',
      title: 'Pengambil Keputusan & Pendorong Target (Driver)',
      shortTitle: 'Driver',
      subtitle: 'Menetapkan arah, memutus kebuntuan, dan menjaga urgensi eksekusi target.',
      buildRationale: (p, s, sup) =>
        `[${p.roleTag}] ${p.record.participantName} (${p.record.profileType} · ${DISC_PROFILES[p.record.profileType].archetype}) memiliki dorongan hasil dan ketegasan tertinggi di formasi ini${
          s
            ? `, didukung oleh [${s.roleTag}] ${s.record.participantName} (${s.record.profileType}) sebagai pendamping akselerasi`
            : ''
        }${
          sup.length > 0
            ? `, dengan kontributor pendukung ${formatAssigneeList(sup)}.`
            : '.'
        }`,
    },
    {
      key: 'influencer',
      title: 'Ideasi & Komunikasi Eksternal (Influencer)',
      shortTitle: 'Influencer',
      subtitle: 'Membangun persuasi, presentasi lintas unit, dan memantik energi ideasi tim.',
      buildRationale: (p, s, sup) =>
        `[${p.roleTag}] ${p.record.participantName} (${p.record.profileType} · ${DISC_PROFILES[p.record.profileType].archetype}) paling menonjol dalam energi ekspresif, persuasi, dan keterbukaan relasi${
          s
            ? `, dengan [${s.roleTag}] ${s.record.participantName} (${s.record.profileType}) sebagai rekan kolaborasi komunikasi`
            : ''
        }${
          sup.length > 0
            ? `, diperkuat oleh ${formatAssigneeList(sup)} untuk dukungan presentasi dan relasi.`
            : '.'
        }`,
    },
    {
      key: 'stabilizer',
      title: 'Penjaga Ritme & Eksekusi Harian (Stabilizer)',
      shortTitle: 'Stabilizer',
      subtitle: 'Merawat konsistensi operasional, follow-through harian, dan keharmonisan tim.',
      buildRationale: (p, s, sup) =>
        `[${p.roleTag}] ${p.record.participantName} (${p.record.profileType} · ${DISC_PROFILES[p.record.profileType].archetype}) unggul dalam kesabaran, ketekunan proses, dan kepekaan terhadap ritme tim${
          s
            ? `, bersama [${s.roleTag}] ${s.record.participantName} (${s.record.profileType}) sebagai penopang stabilitas`
            : ''
        }${
          sup.length > 0
            ? `, didukung pula oleh ${formatAssigneeList(sup)} dalam eksekusi rutin.`
            : '.'
        }`,
    },
    {
      key: 'analyzer',
      title: 'Kontrol Kualitas, Data & Mitigasi Risiko (Analyzer)',
      shortTitle: 'Analyzer',
      subtitle: 'Memastikan akurasi data, kepatuhan standar/SOP, dan deteksi dini potensi risiko.',
      buildRationale: (p, s, sup) =>
        `[${p.roleTag}] ${p.record.participantName} (${p.record.profileType} · ${DISC_PROFILES[p.record.profileType].archetype}) memiliki ketelitian, daya uji kritis, dan kedisiplinan standar tertinggi${
          s
            ? `, diperkuat oleh [${s.roleTag}] ${s.record.participantName} (${s.record.profileType}) dalam tinjauan mutu`
            : ''
        }${
          sup.length > 0
            ? `, bersama ${formatAssigneeList(sup)} sebagai pendukung verifikasi detail.`
            : '.'
        }`,
    },
  ];

  const roleMatrix: TeamRoleRecommendation[] = roleDefs.map((def) => {
    const ranked = allEntries
      .map((entry) => ({
        entry,
        fitScore: scoreMemberForRole(entry, def.key),
      }))
      .sort((a, b) => b.fitScore - a.fitScore);

    const primary = ranked[0];
    const secondary = ranked[1] ?? null;

    // Include remaining members whose natural #1 role is this role, or whose fitScore is >= 55%
    const supportingAssignees: TeamRoleAssignee[] = ranked
      .slice(2)
      .filter(
        (item) =>
          bestRoleByRecord.get(item.entry.record.id) === def.key || item.fitScore >= 55
      )
      .map((item) => toAssignee(item.entry, item.fitScore));

    return {
      key: def.key,
      title: def.title,
      shortTitle: def.shortTitle,
      subtitle: def.subtitle,
      primaryAssignee: toAssignee(primary.entry, primary.fitScore),
      secondaryAssignee: secondary ? toAssignee(secondary.entry, secondary.fitScore) : null,
      supportingAssignees,
      rationale: def.buildRationale(
        primary.entry,
        secondary ? secondary.entry : null,
        supportingAssignees
      ),
    };
  });

  // Build explicit 100% per-member role mapping (all N participants in formation order)
  const memberRoleAssignments: MemberRoleAssignment[] = allEntries.map((entry) => {
    const rankedRoles = scoresByRecord.get(entry.record.id)!;
    const bestRole = rankedRoles[0];
    const secondRole = rankedRoles[1];
    const profileInsight = DISC_PROFILES[entry.record.profileType];

    // Check if this member is #1 or #2 in any role in the matrix
    const primaryHeld = roleMatrix.find((r) => r.primaryAssignee.recordId === entry.record.id);
    const secondaryHeld = roleMatrix.find(
      (r) => r.secondaryAssignee?.recordId === entry.record.id
    );

    const assignmentTier: MemberRoleAssignment['assignmentTier'] = primaryHeld
      ? 'Peran Utama'
      : secondaryHeld && secondaryHeld.key === bestRole.roleKey
      ? 'Pendamping'
      : 'Kontributor Pendukung';

    const effectivePrimaryKey = primaryHeld ? primaryHeld.key : bestRole.roleKey;
    const effectivePrimaryScore = primaryHeld
      ? primaryHeld.primaryAssignee.fitScore
      : bestRole.fitScore;

    const effectiveSecondary =
      rankedRoles.find((r) => r.roleKey !== effectivePrimaryKey) ?? secondRole;

    const primaryShortTitle = roleMatrix.find((r) => r.key === effectivePrimaryKey)!.shortTitle;
    const secondaryShortTitle = roleMatrix.find((r) => r.key === effectiveSecondary.roleKey)!.shortTitle;

    const tierLeadIn =
      assignmentTier === 'Peran Utama'
        ? `Memimpin peran ${primaryShortTitle}`
        : assignmentTier === 'Pendamping'
        ? `Mendampingi peran ${primaryShortTitle}`
        : secondaryHeld && secondaryHeld.key !== effectivePrimaryKey
        ? `Berperan sebagai kontributor ${primaryShortTitle} (sekaligus pendamping darurat ${secondaryHeld.shortTitle})`
        : `Berperan sebagai kontributor pendukung ${primaryShortTitle}`;

    const contributionNote = `${tierLeadIn} untuk ${ROLE_CONTRIBUTION_PHRASES[effectivePrimaryKey]}; dapat pula membantu fungsi ${secondaryShortTitle} (${effectiveSecondary.fitScore}%).`;

    return {
      recordId: entry.record.id,
      roleTag: entry.roleTag,
      name: entry.record.participantName,
      profileCode: entry.record.profileType,
      archetype: profileInsight.archetype,
      isLeader: entry.isLeader,
      colorHex: entry.colorHex,
      primaryRoleKey: effectivePrimaryKey,
      primaryRoleTitle: ROLE_SHORT_LABELS[effectivePrimaryKey],
      primaryFitScore: effectivePrimaryScore,
      secondaryRoleKey: effectiveSecondary.roleKey,
      secondaryRoleTitle: ROLE_SHORT_LABELS[effectiveSecondary.roleKey],
      secondaryFitScore: effectiveSecondary.fitScore,
      assignmentTier,
      contributionNote,
    };
  });

  return { roleMatrix, memberRoleAssignments };
}

/**
 * Generates the complete Dynamic Team Compatibility Report for 1 Leader (Pimpinan) vs 1..N Members.
 */
export function evaluateTeamComparison(
  leaderRecord: AssessmentRecord,
  memberRecords: AssessmentRecord[]
): TeamComparisonReport {
  const uniqueMembers = memberRecords.filter((m) => m.id !== leaderRecord.id);

  const rawList: Array<{
    record: AssessmentRecord;
    roleTag: string;
    isLeader: boolean;
    colorHex: string;
  }> = [
    {
      record: leaderRecord,
      roleTag: 'Pimpinan',
      isLeader: true,
      colorHex: LEADER_COLOR_HEX,
    },
    ...uniqueMembers.map((m, idx) => ({
      record: m,
      roleTag: `A${idx + 1}`,
      isLeader: false,
      colorHex: getMemberColor(idx),
    })),
  ];

  // Plot all participants on Circumplex with deterministic anti-overlap offset
  const placed: Array<{ x: number; y: number }> = [];
  const allEntries: ComparisonParticipantEntry[] = rawList.map((item) => {
    const g3 = getRecordMetrics(item.record).graph3;
    const point = computeCircumplexPoint(g3, item.record.profileType);
    let dx = point.x;
    let dy = point.y;

    for (let attempt = 0; attempt < 24; attempt++) {
      const tooClose = placed.some((p) => Math.hypot(p.x - dx, p.y - dy) < 0.13);
      if (!tooClose) break;
      const angle = attempt * 2.39996;
      const step = 0.065 + Math.floor(attempt / 6) * 0.045;
      dx = point.x + Math.cos(angle) * step;
      dy = point.y + Math.sin(angle) * step;
      const mag = Math.hypot(dx, dy);
      if (mag > 0.9) {
        dx = (dx / mag) * 0.9;
        dy = (dy / mag) * 0.9;
      }
    }

    placed.push({ x: dx, y: dy });
    return {
      record: item.record,
      roleTag: item.roleTag,
      isLeader: item.isLeader,
      colorHex: item.colorHex,
      point,
      displayX: Number(dx.toFixed(3)),
      displayY: Number(dy.toFixed(3)),
    };
  });

  const leader = allEntries[0];
  const members = allEntries.slice(1);
  const total = allEntries.length;

  // Quadrant Spread
  const quadrantMeta: Array<{
    quadrant: DiscDimension;
    label: string;
    shortLabel: string;
    colorHex: string;
  }> = [
    { quadrant: 'D', label: 'D · DOMINANCE', shortLabel: 'D', colorHex: '#88CC99' },
    { quadrant: 'I', label: 'i · INFLUENCE', shortLabel: 'I', colorHex: '#F19B8B' },
    { quadrant: 'S', label: 'S · STEADINESS', shortLabel: 'S', colorHex: '#78BDE3' },
    { quadrant: 'C', label: 'C · CONSCIENTIOUSNESS', shortLabel: 'C', colorHex: '#F7CC5E' },
  ];

  const quadrantSpread = quadrantMeta.map((meta) => {
    const matched = allEntries.filter((e) => e.point.quadrant === meta.quadrant);
    return {
      ...meta,
      count: matched.length,
      percent: Math.round((matched.length / total) * 100),
      tags: matched.map((e) => e.roleTag),
    };
  });

  const blindspotAlerts = buildBlindspotAlerts(quadrantSpread, allEntries);

  // Compute 6 Behavioral Continua for all selected participants
  const continuumByRecord = new Map<string, Record<ContinuumKey, number>>();
  for (const entry of allEntries) {
    continuumByRecord.set(entry.record.id, computeContinuumScores(entry.record));
  }

  const continua: BehavioralContinuumAnalysis[] = CONTINUUM_DEFINITIONS.map((def) => {
    const rawPins = allEntries.map((entry) => ({
      recordId: entry.record.id,
      roleTag: entry.roleTag,
      name: entry.record.participantName,
      profileCode: entry.record.profileType,
      isLeader: entry.isLeader,
      colorHex: entry.colorHex,
      score: continuumByRecord.get(entry.record.id)![def.key],
    }));

    const pins = assignPinLanes(rawPins);
    const leaderPin = rawPins[0];
    const memberPins = rawPins.slice(1);
    const allScores = rawPins.map((p) => p.score);
    const spreadWidth = Math.max(...allScores) - Math.min(...allScores);

    const memberAvg =
      memberPins.reduce((s, p) => s + p.score, 0) / Math.max(1, memberPins.length);
    const leftMembers = memberPins.filter((p) => p.score < 45);
    const rightMembers = memberPins.filter((p) => p.score > 55);

    const leaderSide: 'left' | 'right' | 'mid' =
      leaderPin.score < 44 ? 'left' : leaderPin.score > 56 ? 'right' : 'mid';
    const majoritySide: 'left' | 'right' | 'mid' =
      memberAvg < 44 ? 'left' : memberAvg > 56 ? 'right' : 'mid';

    // 1. Leader vs Members dynamic analysis
    let leaderVsMembersAnalysis: string;
    let strategies: [string, string, string];

    const leaderPoleName =
      leaderSide === 'left'
        ? def.leftPole
        : leaderSide === 'right'
        ? def.rightPole
        : `Seimbang (${def.leftPole}/${def.rightPole})`;

    if (leaderSide === 'left' && (majoritySide === 'right' || rightMembers.length > leftMembers.length)) {
      leaderVsMembersAnalysis = `Pimpinan (${shortName(leaderPin.name)}) cenderung ${def.leftPole} (${leaderPin.score}), sementara ${rightMembers.length} dari ${memberPins.length} anggota cenderung ${def.rightPole}. ${def.leaderLeftVsRightMembers}`;
      strategies = def.strategiesDivergent;
    } else if (
      leaderSide === 'right' &&
      (majoritySide === 'left' || leftMembers.length > rightMembers.length)
    ) {
      leaderVsMembersAnalysis = `Pimpinan (${shortName(leaderPin.name)}) cenderung ${def.rightPole} (${leaderPin.score}), sementara ${leftMembers.length} dari ${memberPins.length} anggota cenderung ${def.leftPole}. ${def.leaderRightVsLeftMembers}`;
      strategies = def.strategiesDivergent;
    } else if (leaderSide === 'left' && majoritySide === 'left') {
      leaderVsMembersAnalysis = `Pimpinan (${shortName(leaderPin.name)}) dan mayoritas anggota (${leftMembers.length}/${memberPins.length}) sama-sama berada di kutub ${def.leftPole}. ${def.alignedLeftNote}`;
      strategies = def.strategiesLeftCluster;
    } else if (leaderSide === 'right' && majoritySide === 'right') {
      leaderVsMembersAnalysis = `Pimpinan (${shortName(leaderPin.name)}) dan mayoritas anggota (${rightMembers.length}/${memberPins.length}) sama-sama berada di kutub ${def.rightPole}. ${def.alignedRightNote}`;
      strategies = def.strategiesRightCluster;
    } else {
      leaderVsMembersAnalysis = `Pimpinan (${shortName(leaderPin.name)}) berada di zona ${leaderPoleName} (${leaderPin.score}) dengan rata-rata anggota di titik ${Math.round(memberAvg)}. ${def.alignedMidNote}`;
      strategies = spreadWidth >= 38 ? def.strategiesDivergent : def.strategiesBalanced;
    }

    // 2. Peer-to-Peer analysis
    let peerToPeerAnalysis: string;
    if (memberPins.length === 1) {
      const m = memberPins[0];
      const gap = Math.abs(leaderPin.score - m.score);
      if (gap >= 30) {
        peerToPeerAnalysis = `Formasi 1-on-1 dengan selisih lebar (${gap} poin) antara [Pimpinan] ${shortName(leaderPin.name)} dan [A1] ${shortName(m.name)} — perbedaan kutub ini sangat produktif bila ekspektasi gaya kerja disepakati sejak awal.`;
      } else {
        peerToPeerAnalysis = `Formasi 1-on-1 dengan keselarasan tinggi (selisih ${gap} poin) antara [Pimpinan] ${shortName(leaderPin.name)} dan [A1] ${shortName(m.name)} — koordinasi berjalan mulus, namun tetap perlu sudut pandang pembanding dari luar saat keputusan besar.`;
      }
    } else {
      const sortedMembers = [...memberPins].sort((a, b) => a.score - b.score);
      const leftmost = sortedMembers[0];
      const rightmost = sortedMembers[sortedMembers.length - 1];
      const peerGap = rightmost.score - leftmost.score;

      if (peerGap >= 28) {
        peerToPeerAnalysis = def.peerContrastTemplate(
          `[${leftmost.roleTag}] ${shortName(leftmost.name)}`,
          `[${rightmost.roleTag}] ${shortName(rightmost.name)}`
        );
      } else {
        const peerClusterPole =
          memberAvg < 44
            ? `kutub ${def.leftPole}`
            : memberAvg > 56
            ? `kutub ${def.rightPole}`
            : 'zona tengah yang seimbang';
        peerToPeerAnalysis = `Seluruh anggota (${memberPins.map((m) => m.roleTag).join(', ')}) mengelompok relatif rapat di ${peerClusterPole} (rentang hanya ${peerGap} poin) — kolaborasi antaranggota cenderung minim gesekan gaya kerja.`;
      }
    }

    return {
      key: def.key,
      title: def.title,
      leftPole: def.leftPole,
      leftPoleIndo: def.leftPoleIndo,
      rightPole: def.rightPole,
      rightPoleIndo: def.rightPoleIndo,
      pins,
      spreadWidth,
      leaderVsMembersAnalysis,
      peerToPeerAnalysis,
      managementStrategies: strategies,
    };
  });

  // Compute Overall Compatibility Score (%)
  const coveredQuadrants = quadrantSpread.filter((q) => q.count > 0).length;
  const maxPossibleCoverage = Math.min(4, total);
  const coverageScore = Math.round(
    (coveredQuadrants / Math.max(1, maxPossibleCoverage)) * 80 + (coveredQuadrants === 4 ? 20 : 0)
  );

  // Synergy: moderate spread (20..48) across continua is ideal (diverse without extreme polarization)
  const avgSpread = continua.reduce((sum, c) => sum + c.spreadWidth, 0) / continua.length;
  const synergyScore = Math.round(
    clamp(100 - Math.abs(avgSpread - 34) * 1.15, 48, 96)
  );

  // Leader-to-Members Alignment: average distance between Leader and member centroid across 6 continua
  const avgLeaderGap =
    continua.reduce((sum, c) => {
      const lPin = c.pins.find((p) => p.isLeader)!;
      const mPins = c.pins.filter((p) => !p.isLeader);
      const mAvg = mPins.reduce((acc, p) => acc + p.score, 0) / Math.max(1, mPins.length);
      return sum + Math.abs(lPin.score - mAvg);
    }, 0) / continua.length;
  const alignmentScore = Math.round(clamp(96 - Math.max(0, avgLeaderGap - 14) * 1.1, 45, 96));

  const compatibilityScore = Math.round(
    clamp(coverageScore * 0.35 + synergyScore * 0.35 + alignmentScore * 0.3, 40, 98)
  );

  const compatibilityLevel: TeamComparisonReport['compatibilityLevel'] =
    compatibilityScore >= 82
      ? 'Sangat Sinergis'
      : compatibilityScore >= 70
      ? 'Seimbang & Produktif'
      : compatibilityScore >= 58
      ? 'Dinamis · Perlu Penyelarasan'
      : 'Rentan Gesekan · Butuh Struktur';

  const missingLabels = quadrantSpread.filter((q) => q.count === 0).map((q) => q.shortLabel);
  const compatibilitySummary =
    missingLabels.length === 0
      ? `Formasi 1 Pimpinan + ${members.length} Anggota ini mencakup seluruh 4 kuadran DISC secara lengkap dengan tingkat keseimbangan sinergi ${synergyScore}% dan keselarasan kepemimpinan ${alignmentScore}%.`
      : `Formasi 1 Pimpinan + ${members.length} Anggota ini memiliki tingkat kompatibilitas ${compatibilityScore}% (${compatibilityLevel}) dengan ${coveredQuadrants}/4 kuadran terisi; perhatian utama diperlukan pada area blindspot kuadran ${missingLabels.join(', ')} dan penyelarasan kontinum yang kontras.`;

  const { roleMatrix, memberRoleAssignments } = buildRoleMatrixAndMemberAssignments(
    allEntries,
    continuumByRecord
  );

  const leadershipComparison = buildTeamLeadershipComparison(leader, members, allEntries);

  // Auto-generate suggested 1-6 Team Alignment Worksheet ranked by largest spreadWidth
  const sortedContinuaForWorksheet = [...continua].sort((a, b) => b.spreadWidth - a.spreadWidth);
  const suggestedWorksheetRows: TeamAlignmentWorksheetRow[] = sortedContinuaForWorksheet.map(
    (c, idx) => {
      const def = CONTINUUM_DEFINITIONS.find((d) => d.key === c.key)!;
      return {
        rank: idx + 1,
        focusArea: def.focusTitle,
        continuumKey: c.key,
        ownerTag: idx === 0 ? 'Pimpinan & Seluruh Tim' : 'Pimpinan',
        agreementNote: c.managementStrategies[0],
      };
    }
  );

  return {
    leader,
    members,
    allEntries,
    formationLabel: `Formasi Tim: 1 Pimpinan + ${members.length} Anggota`,
    quadrantSpread,
    blindspotAlerts,
    leadershipComparison,
    continua,
    compatibilityScore,
    compatibilityLevel,
    compatibilityBreakdown: {
      coverageScore,
      synergyScore,
      alignmentScore,
      summary: compatibilitySummary,
    },
    roleMatrix,
    memberRoleAssignments,
    suggestedWorksheetRows,
  };
}

const LEADERSHIP_FACTOR_META: Array<{
  key: LeadershipFactorKey;
  order: 1 | 2 | 3;
  label: string;
  basisDimensions: string;
  colorHex: string;
  gapHint: string;
}> = [
  {
    key: 'manusia',
    order: 1,
    label: 'Manusia',
    basisDimensions: 'I + S',
    colorHex: '#059669',
    gapHint:
      'Belum ada figur dominan pada faktor Manusia; jadwalkan sesi sinkronisasi personal, apresiasi tim, dan umpan balik dua arah secara berkala.',
  },
  {
    key: 'teknis',
    order: 2,
    label: 'Teknis',
    basisDimensions: 'C + D',
    colorHex: '#4F46E5',
    gapHint:
      'Kekuatan teknis dan ketegasan analitis tim relatif terbatas; perjelas kriteria mutu, standar keputusan berbasis data, dan peninjauan risiko sebelum eksekusi.',
  },
  {
    key: 'proses',
    order: 3,
    label: 'Proses',
    basisDimensions: 'S + C',
    colorHex: '#0284C7',
    gapHint:
      'Penjaga konsistensi alur dan SOP tim masih minim; tetapkan daftar periksa rutin, dokumentasi serah terima, dan ritme evaluasi mingguan.',
  },
];

function buildTeamLeadershipComparison(
  leader: ComparisonParticipantEntry,
  members: ComparisonParticipantEntry[],
  allEntries: ComparisonParticipantEntry[]
): TeamLeadershipComparison {
  const memberRows: TeamLeadershipMemberRow[] = allEntries.map((entry) => {
    const profile = evaluateLeadershipFactors(entry.record);
    const [fManusia, fTeknis, fProses] = profile.factors;
    return {
      recordId: entry.record.id,
      roleTag: entry.roleTag,
      name: entry.record.participantName,
      profileCode: entry.record.profileType,
      isLeader: entry.isLeader,
      colorHex: entry.colorHex,
      manusia: fManusia.score,
      teknis: fTeknis.score,
      proses: fProses.score,
      dominantFactorKey: profile.dominantFactor.key,
      dominantFactorLabel: profile.dominantFactor.label,
      leadershipStyle: profile.leadershipStyle,
    };
  });

  const leaderRow = memberRows.find((r) => r.isLeader) ?? memberRows[0];
  const nonLeaderRows = memberRows.filter((r) => !r.isLeader);

  const buildFactorSummary = (
    meta: (typeof LEADERSHIP_FACTOR_META)[number]
  ): TeamLeadershipFactorSummary => {
    const key = meta.key;
    const teamAverage = Math.round(
      memberRows.reduce((sum, r) => sum + r[key], 0) / Math.max(1, memberRows.length)
    );
    const leaderScore = leaderRow[key];
    const membersAverage = Math.round(
      nonLeaderRows.reduce((sum, r) => sum + r[key], 0) / Math.max(1, nonLeaderRows.length)
    );
    const sorted = [...memberRows].sort((a, b) => {
      if (b[key] !== a[key]) return b[key] - a[key];
      return a.isLeader ? -1 : 1;
    });
    const top = sorted[0];
    const strongCount = memberRows.filter((r) => r[key] >= 65).length;
    const gapAlert =
      strongCount === 0 || teamAverage < 48 ? meta.gapHint : null;

    return {
      key,
      order: meta.order,
      label: meta.label,
      basisDimensions: meta.basisDimensions,
      colorHex: meta.colorHex,
      teamAverage,
      leaderScore,
      membersAverage,
      topHolder: {
        recordId: top.recordId,
        roleTag: top.roleTag,
        name: top.name,
        score: top[key],
        colorHex: top.colorHex,
      },
      strongCount,
      gapAlert,
    };
  };

  const summaries: [
    TeamLeadershipFactorSummary,
    TeamLeadershipFactorSummary,
    TeamLeadershipFactorSummary
  ] = [
    buildFactorSummary(LEADERSHIP_FACTOR_META[0]),
    buildFactorSummary(LEADERSHIP_FACTOR_META[1]),
    buildFactorSummary(LEADERSHIP_FACTOR_META[2]),
  ];

  const rankedByTeamAvg = [...summaries].sort((a, b) => b.teamAverage - a.teamAverage);
  const dominantTeam = rankedByTeamAvg[0];
  const weakestTeam = rankedByTeamAvg[rankedByTeamAvg.length - 1];

  // Compare Leader vs Members average across the 3 factors
  const leaderFactorList: Array<{ label: string; leader: number; members: number; diff: number }> =
    summaries.map((s) => ({
      label: s.label,
      leader: s.leaderScore,
      members: s.membersAverage,
      diff: s.leaderScore - s.membersAverage,
    }));

  const biggestGap = [...leaderFactorList].sort(
    (a, b) => Math.abs(b.diff) - Math.abs(a.diff)
  )[0];

  const leaderDominantLabel = leaderRow.dominantFactorLabel;
  let leaderVsTeamNote: string;

  if (Math.abs(biggestGap.diff) >= 15) {
    const direction =
      biggestGap.diff > 0
        ? `lebih tinggi +${biggestGap.diff} poin dibanding rata-rata anggota (${biggestGap.members}%)`
        : `lebih rendah ${biggestGap.diff} poin dibanding rata-rata anggota (${biggestGap.members}%)`;
    leaderVsTeamNote = `[Pimpinan] ${leader.record.participantName} paling bertumpu pada faktor ${leaderDominantLabel} (${leaderRow[leaderRow.dominantFactorKey]}%). Selisih terbesar terlihat pada faktor ${biggestGap.label} (${biggestGap.leader}%), ${direction}, sehingga penyelarasan ekspektasi pada aspek ${biggestGap.label.toLowerCase()} sangat disarankan.`;
  } else {
    leaderVsTeamNote = `Profil kepemimpinan [Pimpinan] ${leader.record.participantName} (dominan ${leaderDominantLabel}, ${leaderRow[leaderRow.dominantFactorKey]}%) relatif selaras dengan rata-rata ${members.length} anggota di ketiga faktor (Manusia ${summaries[0].membersAverage}%, Teknis ${summaries[1].membersAverage}%, Proses ${summaries[2].membersAverage}%).`;
  }

  const spread = dominantTeam.teamAverage - weakestTeam.teamAverage;
  const anchorText = summaries
    .map((s) => `${s.order}. ${s.label} → [${s.topHolder.roleTag}] ${s.topHolder.name} (${s.topHolder.score}%)`)
    .join('; ');

  const balanceRecommendation =
    spread >= 12
      ? `Secara kolektif tim unggul pada faktor ${dominantTeam.label} (rata-rata ${dominantTeam.teamAverage}%), sementara faktor ${weakestTeam.label} (${weakestTeam.teamAverage}%) menjadi area yang perlu diperkuat melalui pendelegasian penanggung jawab: ${anchorText}.`
      : `Keseimbangan tiga faktor kepemimpinan tim tergolong merata (rentang ${weakestTeam.teamAverage}%–${dominantTeam.teamAverage}%). Optimalkan peran penggerak tiap faktor: ${anchorText}.`;

  return {
    factorSummaries: summaries,
    memberRows,
    dominantTeamFactor: dominantTeam.key,
    weakestTeamFactor: weakestTeam.key,
    leaderVsTeamNote,
    balanceRecommendation,
  };
}

/**
 * Optional Google Sheets Webhook sync for Team Alignment Worksheets.
 */
export async function sendTeamComparisonToWebhook(
  webhookUrl: string,
  worksheet: SavedTeamComparisonWorksheet,
  report: TeamComparisonReport
): Promise<{ ok: boolean; message: string }> {
  if (!isValidWebhookUrl(webhookUrl)) {
    return {
      ok: false,
      message: 'URL Webhook Google Sheets belum dikonfigurasi pada tab Rekap & Database.',
    };
  }

  const payload = {
    recordType: 'TEAM_COMPARISON',
    id: worksheet.id,
    timestamp: worksheet.updatedAtIso,
    title: worksheet.title,
    formation: report.formationLabel,
    leaderName: `${worksheet.leaderName} (${report.leader.record.profileType})`,
    members: report.members
      .map((m) => `${m.roleTag}: ${m.record.participantName} (${m.record.profileType})`)
      .join(' | '),
    compatibilityScore: `${worksheet.compatibilityScore}% (${report.compatibilityLevel})`,
    quadrantSpread: report.quadrantSpread.map((q) => `${q.shortLabel}:${q.percent}%`).join(' '),
    blindspots:
      report.blindspotAlerts.map((b) => b.title).join(' | ') || 'Tidak ada blindspot kuadran',
    worksheetAgreements: worksheet.worksheetRows
      .sort((a, b) => a.rank - b.rank)
      .map((r) => `#${r.rank} [${r.ownerTag}] ${r.focusArea}: ${r.agreementNote}`)
      .join(' || '),
    generalNotes: worksheet.generalNotes,
  };

  try {
    await fetch(webhookUrl.trim(), {
      method: 'POST',
      mode: 'no-cors',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload),
    });
    return {
      ok: true,
      message: 'Lembar Kerja Penyelarasan Tim berhasil dikirim ke Webhook Google Sheets.',
    };
  } catch {
    return {
      ok: false,
      message: 'Gagal mengirim data ke Google Sheets. Periksa URL Webhook dan koneksi internet.',
    };
  }
}
