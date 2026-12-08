import type {
  DiscDimension,
  DiscProfileInsight,
  DiscQuestionBlock,
  ProfileCode,
} from '../types/disc';

export interface DimensionMeta {
  code: DiscDimension;
  name: string;
  indonesianName: string;
  shortDesc: string;
  hex: string;
  lightBg: string;
  textClass: string;
  barClass: string;
  borderClass: string;
}

export const DIMENSION_META: Record<DiscDimension, DimensionMeta> = {
  D: {
    code: 'D',
    name: 'Dominance',
    indonesianName: 'Dominansi',
    shortDesc:
      'Berorientasi pada hasil, tegas mengambil keputusan, menyukai tantangan dan kendali atas target.',
    hex: '#E11D48', // Rose 600
    lightBg: 'bg-rose-50/70',
    textClass: 'text-rose-700',
    barClass: 'bg-rose-600',
    borderClass: 'border-rose-200',
  },
  I: {
    code: 'I',
    name: 'Influence',
    indonesianName: 'Pengaruh',
    shortDesc:
      'Antusias, komunikatif, persuasif, serta cepat membangun relasi dan energi positif dalam tim.',
    hex: '#D97706', // Amber 600
    lightBg: 'bg-amber-50/70',
    textClass: 'text-amber-700',
    barClass: 'bg-amber-500',
    borderClass: 'border-amber-200',
  },
  S: {
    code: 'S',
    name: 'Steadiness',
    indonesianName: 'Kestabilan',
    shortDesc:
      'Sabar, konsisten, suportif, dapat diandalkan, dan menjaga keharmonisan ritme kerja tim.',
    hex: '#059669', // Emerald 600
    lightBg: 'bg-emerald-50/70',
    textClass: 'text-emerald-700',
    barClass: 'bg-emerald-600',
    borderClass: 'border-emerald-200',
  },
  C: {
    code: 'C',
    name: 'Compliance',
    indonesianName: 'Kepatuhan & Ketelitian',
    shortDesc:
      'Analitis, sistematis, teliti pada detail, dan mengutamakan standar kualitas serta akurasi data.',
    hex: '#4F46E5', // Indigo 600
    lightBg: 'bg-indigo-50/70',
    textClass: 'text-indigo-700',
    barClass: 'bg-indigo-600',
    borderClass: 'border-indigo-200',
  },
};

export const DIMENSION_ORDER: DiscDimension[] = ['D', 'I', 'S', 'C'];

// Contoh pengisian resmi dari lembar MMI FORM A
export const DISC_EXAMPLE_ITEMS = [
  { text: 'Baik hati', isMost: false, isLeast: true },
  { text: 'Memiliki keberanian', isMost: false, isLeast: false },
  { text: 'Menyenangkan', isMost: false, isLeast: false },
  { text: 'Periang', isMost: true, isLeast: false },
] as const;

// 24 Kelompok Pernyataan Resmi MMI FORM A — Person Analysis Response (96 pernyataan: 1 D, 1 I, 1 S, 1 C per kotak)
export const DISC_BLOCKS: DiscQuestionBlock[] = [
  {
    id: 1,
    options: [
      { index: 0, dimension: 'S', text: 'Mudah bergaul, ramah, mudah setuju' },
      { index: 1, dimension: 'I', text: 'Mempercayai, percaya pada orang lain' },
      { index: 2, dimension: 'D', text: 'Petualang, suka mengambil risiko' },
      { index: 3, dimension: 'C', text: 'Penuh toleransi, menghormati orang lain' },
    ],
  },
  {
    id: 2,
    options: [
      { index: 0, dimension: 'D', text: 'Yang penting adalah hasil' },
      { index: 1, dimension: 'C', text: 'Kerjakan dengan benar. Ketepatan sangat penting' },
      { index: 2, dimension: 'I', text: 'Buat agar menyenangkan' },
      { index: 3, dimension: 'S', text: 'Kerjakan bersama-sama' },
    ],
  },
  {
    id: 3,
    options: [
      { index: 0, dimension: 'C', text: 'Pendidikan, kebudayaan' },
      { index: 1, dimension: 'D', text: 'Prestasi, penghargaan' },
      { index: 2, dimension: 'S', text: 'Keselamatan, keamanan' },
      { index: 3, dimension: 'I', text: 'Sosial, pertemuan kelompok' },
    ],
  },
  {
    id: 4,
    options: [
      { index: 0, dimension: 'C', text: 'Lembut, tertutup' },
      { index: 1, dimension: 'D', text: 'Visionary / pandangan ke masa depan' },
      { index: 2, dimension: 'I', text: 'Pusat perhatian, suka bersosialisasi' },
      { index: 3, dimension: 'S', text: 'Pendamai, membawa ketenangan' },
    ],
  },
  {
    id: 5,
    options: [
      { index: 0, dimension: 'C', text: 'Menahan diri, bisa hidup tanpa memiliki' },
      { index: 1, dimension: 'I', text: 'Membeli karena dorongan hasrat / impulse' },
      { index: 2, dimension: 'S', text: 'Akan menunggu, tanpa tekanan' },
      { index: 3, dimension: 'D', text: 'Akan membeli apa yang diinginkan' },
    ],
  },
  {
    id: 6,
    options: [
      { index: 0, dimension: 'D', text: 'Mengambil kendali, bersikap langsung / direct' },
      { index: 1, dimension: 'I', text: 'Suka bergaul, antusias' },
      { index: 2, dimension: 'S', text: 'Mudah ditebak, konsisten' },
      { index: 3, dimension: 'C', text: 'Waspada, berhati-hati' },
    ],
  },
  {
    id: 7,
    options: [
      { index: 0, dimension: 'I', text: 'Menyemangati orang lain' },
      { index: 1, dimension: 'C', text: 'Berusaha mencapai kesempurnaan' },
      { index: 2, dimension: 'S', text: 'Menjadi bagian dari tim / kelompok' },
      { index: 3, dimension: 'D', text: 'Ingin menetapkan goal / tujuan' },
    ],
  },
  {
    id: 8,
    options: [
      { index: 0, dimension: 'S', text: 'Bersahabat, mudah bergaul' },
      { index: 1, dimension: 'I', text: 'Unik, bosan pada rutinitas' },
      { index: 2, dimension: 'D', text: 'Aktif melakukan perubahan' },
      { index: 3, dimension: 'C', text: 'Ingin segala sesuatu akurat dan pasti' },
    ],
  },
  {
    id: 9,
    options: [
      { index: 0, dimension: 'D', text: 'Sulit dikalahkan / ditundukkan' },
      { index: 1, dimension: 'S', text: 'Melaksanakan sesuai perintah' },
      { index: 2, dimension: 'I', text: 'Bersemangat, riang' },
      { index: 3, dimension: 'C', text: 'Ingin keteraturan. Rapi' },
    ],
  },
  {
    id: 10,
    options: [
      { index: 0, dimension: 'C', text: 'Menjadi frustasi' },
      { index: 1, dimension: 'S', text: 'Memendam perasaan dalam hati' },
      { index: 2, dimension: 'I', text: 'Menyampaikan sudut pandang pribadi' },
      { index: 3, dimension: 'D', text: 'Berani menghadapi oposisi' },
    ],
  },
  {
    id: 11,
    options: [
      { index: 0, dimension: 'S', text: 'Mengalah, tidak suka pertentangan' },
      { index: 1, dimension: 'C', text: 'Penuh dengan hal-hal kecil / detail' },
      { index: 2, dimension: 'I', text: 'Berubah pada menit-menit terakhir' },
      { index: 3, dimension: 'D', text: 'Mendesak / memaksa, agak kasar' },
    ],
  },
  {
    id: 12,
    options: [
      { index: 0, dimension: 'D', text: 'Saya akan pimpin mereka' },
      { index: 1, dimension: 'S', text: 'Saya akan ikut / mengikuti' },
      { index: 2, dimension: 'I', text: 'Saya akan pengaruhi / bujuk mereka' },
      { index: 3, dimension: 'C', text: 'Saya akan mendapatkan fakta-faktanya' },
    ],
  },
  {
    id: 13,
    options: [
      { index: 0, dimension: 'I', text: 'Hidup / lincah, banyak bicara' },
      { index: 1, dimension: 'D', text: 'Cepat, penuh keyakinan' },
      { index: 2, dimension: 'S', text: 'Berusaha menjaga keseimbangan' },
      { index: 3, dimension: 'C', text: 'Berusaha patuh pada peraturan' },
    ],
  },
  {
    id: 14,
    options: [
      { index: 0, dimension: 'D', text: 'Ingin kemajuan / peningkatan' },
      { index: 1, dimension: 'S', text: 'Puas dengan keadaan. Tenang / Mudah puas' },
      { index: 2, dimension: 'I', text: 'Menunjukkan perasaan dengan terbuka' },
      { index: 3, dimension: 'C', text: 'Rendah hati, sederhana' },
    ],
  },
  {
    id: 15,
    options: [
      { index: 0, dimension: 'S', text: 'Memikirkan orang lain dahulu' },
      { index: 1, dimension: 'D', text: 'Suka bersaing / kompetitif. Suka tantangan' },
      { index: 2, dimension: 'I', text: 'Optimis, berpikir positif' },
      { index: 3, dimension: 'C', text: 'Sistematis, berpikir logis' },
    ],
  },
  {
    id: 16,
    options: [
      { index: 0, dimension: 'C', text: 'Mengelola waktu dengan efisien' },
      { index: 1, dimension: 'D', text: 'Sering terburu-buru, merasa ditekan' },
      { index: 2, dimension: 'I', text: 'Hal-hal sosial adalah penting' },
      { index: 3, dimension: 'S', text: 'Suka menyelesaikan hal yang sudah dimulai' },
    ],
  },
  {
    id: 17,
    options: [
      { index: 0, dimension: 'C', text: 'Tenang, Pendiam, tertutup' },
      { index: 1, dimension: 'I', text: 'Gembira, bebas, riang' },
      { index: 2, dimension: 'S', text: 'Menyenangkan, baik hati' },
      { index: 3, dimension: 'D', text: 'Menyolok, berani' },
    ],
  },
  {
    id: 18,
    options: [
      { index: 0, dimension: 'S', text: 'Menyenangkan orang lain, ramah, penurut' },
      { index: 1, dimension: 'I', text: 'Tertawa lepas, hidup' },
      { index: 2, dimension: 'D', text: 'Pemberani, tegas' },
      { index: 3, dimension: 'C', text: 'Pendiam, tertutup, tenang' },
    ],
  },
  {
    id: 19,
    options: [
      { index: 0, dimension: 'S', text: 'Menolak perubahan yang mendadak' },
      { index: 1, dimension: 'I', text: 'Cenderung terlalu banyak berjanji' },
      { index: 2, dimension: 'C', text: 'Mundur apabila berada di bawah tekanan' },
      { index: 3, dimension: 'D', text: 'Tidak takut untuk berkelahi' },
    ],
  },
  {
    id: 20,
    options: [
      { index: 0, dimension: 'S', text: 'Menyediakan waktu untuk orang lain' },
      { index: 1, dimension: 'C', text: 'Merencanakan masa depan, bersiap-siap' },
      { index: 2, dimension: 'I', text: 'Menuju petualangan baru' },
      { index: 3, dimension: 'D', text: 'Menerima penghargaan atas pencapaian target' },
    ],
  },
  {
    id: 21,
    options: [
      { index: 0, dimension: 'D', text: 'Ingin wewenang / kekuasaan lebih' },
      { index: 1, dimension: 'I', text: 'Ingin kesempatan baru' },
      { index: 2, dimension: 'S', text: 'Menghindari perselisihan / konflik apapun' },
      { index: 3, dimension: 'C', text: 'Ingin arahan yang jelas' },
    ],
  },
  {
    id: 22,
    options: [
      { index: 0, dimension: 'I', text: 'Penyemangat / pendukung yang baik' },
      { index: 1, dimension: 'S', text: 'Pendengar yang baik' },
      { index: 2, dimension: 'C', text: 'Penganalisis yang baik' },
      { index: 3, dimension: 'D', text: 'Pendelegasi yang baik / pandai membagi tugas' },
    ],
  },
  {
    id: 23,
    options: [
      { index: 0, dimension: 'D', text: 'Peraturan perlu diuji' },
      { index: 1, dimension: 'C', text: 'Peraturan membuat menjadi adil' },
      { index: 2, dimension: 'I', text: 'Peraturan membuat menjadi membosankan' },
      { index: 3, dimension: 'S', text: 'Peraturan membuat menjadi aman' },
    ],
  },
  {
    id: 24,
    options: [
      { index: 0, dimension: 'S', text: 'Dapat dipercaya dan diandalkan' },
      { index: 1, dimension: 'I', text: 'Kreatif, unik' },
      { index: 2, dimension: 'D', text: 'Berorientasi pada hasil / profit / untung' },
      { index: 3, dimension: 'C', text: 'Memegang teguh standar yang tinggi, akurat' },
    ],
  },
];

export const ALL_PROFILE_CODES: ProfileCode[] = [
  'D',
  'I',
  'S',
  'C',
  'DI',
  'ID',
  'DC',
  'CD',
  'IS',
  'SI',
  'SC',
  'CS',
  'DS',
  'SD',
  'IC',
  'CI',
];

export const DISC_PROFILES: Record<ProfileCode, DiscProfileInsight> = {
  D: {
    code: 'D',
    classicalPattern: 'DEVELOPER',
    archetype: 'Komandan Eksekutor',
    tagline: 'Tegas, berorientasi hasil, dan cepat mengambil keputusan strategis.',
    primary: 'D',
    overview:
      'Individu dengan profil D murni memiliki dorongan kuat untuk mencapai hasil nyata dalam waktu singkat. Mereka nyaman memegang kendali, menyukai tantangan berisiko terukur, dan mampu memecah kebuntuan secara lugas.',
    personalityDescription:
      'Seorang yang mandiri, berkemauan keras, dan sangat berorientasi pada pencapaian hasil. Ia menyukai tantangan yang menuntut keputusan cepat dan berani mengambil kendali penuh atas situasi sulit. Ia berpikir langsung ke inti persoalan, tidak menyukai prosedur yang berbelit-belit, dan terdorong untuk terus meningkatkan standar kinerja. Ia percaya diri pada kemampuannya sendiri dan merasa paling termotivasi saat diberi kebebasan untuk mewujudkan target nyata. Kelambanan dan ketidakpastian sangat mudah memicu ketidaksabarannya.',
    traits: [
      'Tegas & Berani',
      'Berorientasi Hasil',
      'Mandiri',
      'Kompetitif',
      'Cepat Memutuskan',
      'Suka Tantangan',
      'Langsung ke Inti (Direct)',
      'Inisiatif Tinggi',
      'Kuat Memegang Kendali',
    ],
    underPressureTraits: [
      'Dominan & Otoriter',
      'Tidak Sabaran',
      'Agresif saat Terhambat',
      'Kurang Mendengarkan',
      'Cenderung Memaksakan Kehendak',
      'Mengabaikan Detail Kecil',
      'Terkesan Kasar / Keras',
      'Sulit Menerima Kekalahan',
      'Menuntut Kecepatan Tinggi',
    ],
    suitableProfessions: [
      'Business Development',
      'Corporate Planning',
      'Asset Management',
      'Supply Management',
      'Commercial & Turnaround Operations',
      'General Management',
    ],
    recommendedJobLevels: [
      {
        level: 'Supervisor / Asst. Manager',
        titles: ['Business Development Lead', 'Project Coordinator', 'Area Operations Supervisor'],
      },
      {
        level: 'Manager / Dept. Head',
        titles: [
          'Business Development Manager',
          'Corporate Planning Manager',
          'Asset Management Head',
          'Operations Manager',
        ],
      },
      {
        level: 'VP / General Manager / Director',
        titles: [
          'VP Business Development',
          'General Manager',
          'Operations Director',
          'Chief Executive Officer (CEO)',
        ],
      },
    ],
    strengths: [
      'Cepat membuat keputusan tegas dalam kondisi penuh tekanan dan ketidakpastian.',
      'Berfokus tajam pada target utama tanpa mudah teralihkan oleh detail sekunder.',
      'Berani menantang status quo demi peningkatan kinerja organisasi.',
      'Tahan uji terhadap kritik langsung dan kompetitif secara sehat.',
    ],
    communication: [
      'Sampaikan poin utama secara ringkas, langsung pada kesimpulan, dan berbasis hasil.',
      'Hindari penjelasan berputar-putar; sediakan opsi keputusan beserta dampaknya.',
      'Berikan ruang otonomi yang jelas mengenai target dan batas wewenang.',
      'Saat memberi umpan balik, fokus pada fakta kinerja bukan asumsi personal.',
    ],
    blindSpots: [
      'Cenderung terlihat terlalu mendominasi atau kurang sabar terhadap ritme kerja tim yang lebih lambat.',
      'Berisiko melewatkan aspek perasaan dan kebutuhan keterlibatan emosional rekan kerja.',
      'Kadang terburu-buru mengeksekusi sebelum detail teknis diverifikasi tuntas.',
      'Perlu melatih kemampuan mendengar aktif sebelum langsung menawarkan solusi.',
    ],
  },
  I: {
    code: 'I',
    classicalPattern: 'PROMOTER',
    archetype: 'Inspirator Antusias',
    tagline: 'Komunikatif, optimistis, dan magnet energi kolaborasi tim.',
    primary: 'I',
    overview:
      'Individu dengan profil I murni unggul dalam membangun hubungan interpersonal, menyebarkan optimisme, dan menggerakkan orang lain melalui komunikasi yang hangat dan persuasif. Mereka berkembang pesat di lingkungan kerja yang dinamis dan kolaboratif.',
    personalityDescription:
      'Seorang yang ramah, ekspresif, optimistis, dan mudah bergaul dengan berbagai kalangan. Ia memiliki daya tarik sosial yang kuat serta mampu membangkitkan antusiasme orang lain terhadap gagasan baru. Ia lebih menyukai lingkungan kerja yang dinamis, terbuka, dan penuh interaksi daripada rutinitas kaku yang terisolasi. Ia cepat melihat sisi positif dari setiap peluang dan pandai meyakinkan orang lain melalui pendekatan verbal yang hangat. Pengakuan sosial dan kebebasan berekspresi menjadi sumber energi terbesarnya.',
    traits: [
      'Antusias & Periang',
      'Komunikatif',
      'Persuasif',
      'Optimistis',
      'Mudah Bergaul',
      'Kreatif & Spontan',
      'Penuh Energi',
      'Berorientasi Relasi',
      'Suka Menjadi Pusat Perhatian',
    ],
    underPressureTraits: [
      'Terlalu Banyak Bicara',
      'Kurang Fokus pada Detail',
      'Impulsif dalam Memutuskan',
      'Sensitif terhadap Penolakan',
      'Terlalu Optimistis / Berlebihan',
      'Mudah Bosan pada Rutinitas',
      'Menghindari Konfrontasi Langsung',
      'Kurang Terorganisasi',
      'Cenderung Terlalu Banyak Berjanji',
    ],
    suitableProfessions: [
      'Business Development',
      'Public Relations (PR)',
      'Marketing & Brand Communications',
      'Client & Vendor Partnership',
      'Training & Employer Branding',
      'Customer Experience',
    ],
    recommendedJobLevels: [
      {
        level: 'Staff / Officer',
        titles: [
          'Business Development Executive',
          'Account Executive',
          'PR & Communications Officer',
          'Marketing Officer',
        ],
      },
      {
        level: 'Supervisor / Senior Specialist',
        titles: [
          'Senior Business Development',
          'Key Account Supervisor',
          'Corporate Trainer',
          'Partnership Specialist',
        ],
      },
      {
        level: 'Manager / Dept. Head',
        titles: [
          'Business Development Manager',
          'Marketing & Brand Manager',
          'Customer Experience Manager',
        ],
      },
    ],
    strengths: [
      'Mampu membangun relasi cepat dengan beragam pemangku kepentingan lintas divisi.',
      'Kreatif menghasilkan gagasan segar dan mampu mempresentasikannya dengan memikat.',
      'Menjaga semangat tim tetap hidup saat menghadapi masa sulit atau perubahan.',
      'Luwes bernegosiasi melalui pendekatan yang ramah dan membangun kepercayaan.',
    ],
    communication: [
      'Bangun percakapan yang hangat, interaktif, dan beri ruang untuk bertukar ide.',
      'Apresiasi kontribusi serta pencapaian mereka secara terbuka dan tulus.',
      'Dokumentasikan kesepakatan tindak lanjut secara tertulis setelah diskusi verbal.',
      'Hindari komunikasi yang terlalu kaku, dingin, atau dipenuhi data mentah tanpa konteks cerita.',
    ],
    blindSpots: [
      'Rentan kehilangan fokus pada detail administratif dan tindak lanjut tugas rutin.',
      'Cenderung terlalu optimistis dalam memperkirakan waktu atau kapasitas kerja.',
      'Terkadang menghindari percakapan sulit demi menjaga suasana tetap menyenangkan.',
      'Perlu disiplin menggunakan daftar prioritas agar ide besar tereksekusi hingga tuntas.',
    ],
  },
  S: {
    code: 'S',
    classicalPattern: 'SPECIALIST',
    archetype: 'Penjaga Kestabilan',
    tagline: 'Konsisten, suportif, setia pada proses, dan perekat harmoni tim.',
    primary: 'S',
    overview:
      'Individu dengan profil S murni adalah tulang punggung operasional yang tenang, sabar, dan dapat diandalkan. Mereka mengutamakan kerja sama yang tulus, konsistensi jangka panjang, serta lingkungan kerja yang saling menghormati.',
    personalityDescription:
      'Seorang yang tenang, sabar, setia, dan sangat dapat diandalkan dalam menjaga kesinambungan kerja. Ia menyukai lingkungan yang harmonis, stabil, serta pola kerja yang jelas dan terprediksi. Ia adalah pendengar yang baik, penuh empati, dan tulus membantu rekan kerja tanpa mengharapkan sorotan berlebihan. Ia lebih memilih menyelesaikan tugas secara konsisten dari awal hingga tuntas daripada berpindah-pindah proyek secara mendadak. Perubahan drastis tanpa penjelasan yang memadai membuatnya merasa tidak nyaman.',
    traits: [
      'Sabar & Tenang',
      'Loyal / Setia',
      'Pendengar yang Baik',
      'Konsisten',
      'Suportif & Ramah',
      'Dapat Diandalkan',
      'Menjaga Harmoni',
      'Tekun Menyelesaikan Tugas',
      'Stabil & Terprediksi',
    ],
    underPressureTraits: [
      'Menghindari Konflik',
      'Memendam Perasaan',
      'Sulit Mengatakan Tidak',
      'Lambat Beradaptasi pada Perubahan',
      'Pasif saat Ditekan',
      'Keras Kepala secara Diam-diam',
      'Cemas terhadap Ketidakpastian',
      'Terlalu Mengalah',
      'Menolak Perubahan Mendadak',
    ],
    suitableProfessions: [
      'Document Control',
      'Logistik',
      'Asset Management',
      'Administration & Operations Support',
      'Human Resources (HR / People Partner)',
      'People and System Development',
      'Customer & Vendor Support',
    ],
    recommendedJobLevels: [
      {
        level: 'Staff / Officer',
        titles: [
          'Document Control Officer',
          'Staff Logistik',
          'Asset Administration Staff',
          'HR & General Affairs Officer',
          'People and System Development Staff',
        ],
      },
      {
        level: 'Supervisor / Senior Specialist',
        titles: [
          'Senior Document Controller',
          'Logistics Operations Supervisor',
          'People Partner Specialist',
          'People and System Development Specialist',
        ],
      },
      {
        level: 'Manager / Dept. Head',
        titles: [
          'Operations Support Manager',
          'HR Services Manager',
          'People and System Development Manager',
          'Administration & GA Manager',
        ],
      },
    ],
    strengths: [
      'Konsisten dan tekun menyelesaikan pekerjaan dari awal hingga akhir tanpa banyak keluhan.',
      'Pendengar yang empatik sehingga sering menjadi penengah konflik dalam tim.',
      'Menciptakan rasa aman, loyalitas, dan kesinambungan dalam operasional harian.',
      'Tetap tenang dan tidak reaktif ketika menghadapi dinamika atau tekanan kerja.',
    ],
    communication: [
      'Gunakan nada bicara yang tenang, tulus, dan beri penjelasan bertahap saat ada perubahan.',
      'Berikan waktu cukup untuk mencerna informasi baru sebelum meminta komitmen keputusan.',
      'Tunjukkan penghargaan atas kesetiaan, konsistensi, dan dukungan mereka pada tim.',
      'Hindari pendekatan yang agresif, mendadak, atau menekan secara konfrontatif.',
    ],
    blindSpots: [
      'Cenderung enggan mengatakan "tidak" sehingga berisiko menanggung beban kerja berlebih.',
      'Memerlukan waktu adaptasi lebih lama terhadap perubahan strategi yang terlalu mendadak.',
      'Sering memendam ketidaksetujuan demi menjaga keharmonisan daripada menyuarakannya dini.',
      'Perlu berlatih menyampaikan batasan dan inisiatif secara lebih asertif.',
    ],
  },
  C: {
    code: 'C',
    classicalPattern: 'LOGICAL THINKER',
    archetype: 'Arsitek Presisi',
    tagline: 'Analitis, sistematis, objektif, dan penjaga standar mutu tinggi.',
    primary: 'C',
    overview:
      'Individu dengan profil C murni mengandalkan logika, akurasi data, dan kerangka sistematis dalam setiap pekerjaan. Mereka sangat menghargai kualitas, kepatuhan pada standar, serta keputusan yang dapat dipertanggungjawabkan secara objektif.',
    personalityDescription:
      'Seorang yang praktis, cakap, dan unik. Ia orang yang mampu menilai diri sendiri serta kritis terhadap dirinya dan orang lain. Ia menyukai hal yang detail dan logis; secara alamiah ia sangat analitis. Karena menyimpan informasi, ia meneliti isu berulang-ulang kali. Ia cenderung malu dan tertutup; ia hati-hati dalam membuat keputusan yang berdasarkan logika, bukan emosi, serta selalu menggunakan pertanyaan "bagaimana dan mengapa". Ia mengerjakan sesuatu dengan sistematis dan akurat. Ia rapi dan terorganisasi sebab ia merasa bahwa keadaan berantakan sama dengan mutu yang rendah; demikian juga, rapi dan teratur merupakan mutu yang tinggi. Sangat teliti dalam segala sesuatu seperti halnya dalam pekerjaan dan penggunaan waktunya. Ia merencanakan dan mengorganisasi semua sisi kehidupannya. Kelambanan sangat mengganggunya dan tak dapat ditoleransi.',
    traits: [
      'Pendiam',
      'Anti Kritik',
      'Perfeksionis',
      'Cenderung Santai',
      'Detail',
      'Empati',
      'Rapi',
      'Organized',
      'Kaku pada Metode & Prosedur',
    ],
    underPressureTraits: [
      'Sangat Kritis & Defensif',
      'Menarik Diri / Tertutup',
      'Over-Analyzing (Lambat Memutuskan)',
      'Anti Kritik',
      'Terlalu Kaku pada Aturan',
      'Perfeksionis Berlebihan',
      'Cemas terhadap Kesalahan',
      'Sulit Menerima Improvisasi',
      'Pesimistis saat Data Tidak Lengkap',
    ],
    suitableProfessions: [
      'IT',
      'IT Audit',
      'Internal Auditor',
      'Accounting',
      'Data Center',
      'Cost Controller',
      'Compliance Management',
      'Manajemen Risiko',
      'Document Control',
      'Corporate Planning',
      'Quality Controller',
    ],
    recommendedJobLevels: [
      {
        level: 'Staff / Officer',
        titles: [
          'IT Staff / System Engineer',
          'Junior IT Auditor',
          'Internal Audit Operasional Staff',
          'Internal Audit Manajemen Sistem Staff',
          'Accounting Staff',
          'Data Center Engineer / Operator',
          'Cost Control Analyst',
          'Document Control Staff',
        ],
      },
      {
        level: 'Supervisor / Senior Specialist',
        titles: [
          'Senior IT Engineer / System Analyst',
          'Senior IT Auditor',
          'Senior Internal Audit Operasional',
          'Internal Audit Investigatif Analyst',
          'Internal Audit Manajemen Sistem Specialist',
          'Senior Accountant',
          'Data Center Specialist',
          'Risk & Compliance Analyst',
          'Cost Controller',
        ],
      },
      {
        level: 'Manager / Dept. Head',
        titles: [
          'IT Manager',
          'IT Audit Manager',
          'Internal Audit Operasional Manager',
          'Internal Audit Manajemen Sistem Manager',
          'Accounting Manager',
          'Data Center Operations Manager',
          'Cost Control & Budgeting Manager',
        ],
      },
    ],
    strengths: [
      'Ketelitian luar biasa dalam mengaudit data, prosedur, dan mengidentifikasi potensi risiko.',
      'Mampu merancang sistem kerja yang terstruktur, rapi, dan dapat direplikasi.',
      'Mengambil keputusan secara objektif berdasarkan bukti nyata, bukan sekadar opini.',
      'Disiplin menjaga standar mutu dan kepatuhan terhadap regulasi maupun tenggat akurasi.',
    ],
    communication: [
      'Sajikan informasi secara terstruktur, lengkap dengan data pendukung dan dasar logika jelas.',
      'Berikan waktu untuk menganalisis detail sebelum mengharapkan persetujuan akhir.',
      'Gunakan komunikasi tertulis yang presisi untuk mendokumentasikan ekspektasi dan standar.',
      'Hindari tekanan emosional yang berlebihan atau permintaan mendadak tanpa spesifikasi jelas.',
    ],
    blindSpots: [
      'Berisiko terjebak "analysis paralysis" karena menuntut informasi 100% sempurna sebelum bertindak.',
      'Dapat terkesan terlalu kritis atau kaku saat standar kerja tidak dipenuhi rekan lain.',
      'Kurang nyaman mengambil keputusan cepat dengan data yang masih terbatas.',
      'Perlu menyeimbangkan perfeksionisme teknis dengan kecepatan dan fleksibilitas bisnis.',
    ],
  },
  DI: {
    code: 'DI',
    classicalPattern: 'INSPIRATIONAL',
    archetype: 'Penggerak Visioner',
    tagline: 'Berani memimpin perubahan sambil menginspirasi orang di sekitarnya.',
    primary: 'D',
    secondary: 'I',
    overview:
      'Kombinasi D dominan dan I kuat menghasilkan pemimpin yang dinamis, ambisius, dan karismatik. Mereka tidak hanya menetapkan target tinggi, tetapi juga mampu meyakinkan dan membakar semangat tim untuk bergerak cepat menuju visi besar.',
    personalityDescription:
      'Seorang pemimpin yang karismatik, visioner, dan mampu menggerakkan orang lain secara cepat menuju target ambisius. Ia memadukan keberanian mengambil keputusan tegas dengan daya persuasi yang kuat sehingga mudah mendapatkan dukungan tim. Ia menikmati tantangan baru, perubahan strategis, serta peran yang memberinya pengaruh luas. Ia jarang puas dengan pencapaian biasa dan selalu mencari cara lebih cepat untuk berkembang. Namun, ia perlu menyeimbangkan kecepatannya dengan ketelitian agar detail penting tidak terlewat.',
    traits: [
      'Visioner & Ambisius',
      'Karismatik',
      'Berani Mengambil Risiko',
      'Persuasif & Tegas',
      'Cepat Menggerakkan Tim',
      'Energik & Dinamis',
      'Percaya Diri Tinggi',
      'Inovatif',
      'Berorientasi Pencapaian',
    ],
    underPressureTraits: [
      'Terlalu Mendominasi Percakapan',
      'Tidak Sabar terhadap Detail',
      'Impulsif & Terburu-buru',
      'Terkesan Arogan saat Didebat',
      'Mudah Bosan pada Proses Panjang',
      'Menuntut Orang Lain Bergerak Cepat',
      'Kurang Konsisten pada Tindak Lanjut',
      'Memaksakan Visi Pribadi',
      'Mengabaikan Peringatan Risiko',
    ],
    suitableProfessions: [
      'Business Development',
      'Corporate Planning',
      'Commercial Strategy',
      'Strategic Partnerships',
      'Sales & Expansion Leadership',
      'People and System Development',
      'Change Management',
    ],
    recommendedJobLevels: [
      {
        level: 'Supervisor / Asst. Manager',
        titles: [
          'Business Development Lead',
          'Strategic Expansion Supervisor',
          'Commercial Team Lead',
        ],
      },
      {
        level: 'Manager / Dept. Head',
        titles: [
          'Business Development Manager',
          'Corporate Planning & Strategy Manager',
          'Commercial & Sales Manager',
          'People and System Development Manager',
        ],
      },
      {
        level: 'VP / General Manager / Director',
        titles: [
          'VP Business Development',
          'Chief Commercial Officer (CCO)',
          'Corporate Planning Director',
          'Head of People and System Development',
        ],
      },
    ],
    strengths: [
      'Cepat menginisiasi terobosan baru sekaligus menggalang dukungan dari berbagai pihak.',
      'Kombinasi ketegasan dan daya persuasi yang efektif dalam negosiasi strategis.',
      'Berani mengambil peluang bisnis baru dengan energi dan kepercayaan diri tinggi.',
      'Mampu membalikkan situasi stagnan menjadi momentum pertumbuhan yang nyata.',
    ],
    communication: [
      'Fokus pada gambaran besar, visi dampak, dan peluang pertumbuhan ke depan.',
      'Pertahankan ritme percakapan yang energik, ringkas, dan berorientasi solusi.',
      'Beri pengakuan atas keberanian inisiatif serta pencapaian target mereka.',
      'Sediakan ringkasan tindak lanjut agar ide cepat tetap terpantau eksekusinya.',
    ],
    blindSpots: [
      'Rentan bergerak terlalu cepat sehingga detail operasional dan risiko teknis terlewat.',
      'Mudah bosan dengan pekerjaan rutin yang repetitif dan membutuhkan ketekunan panjang.',
      'Terkadang kurang mendengarkan masukan kehati-hatian dari anggota tim yang lebih analitis.',
      'Perlu berpasangan dengan sistem kontrol kualitas dan jadwal evaluasi berkala.',
    ],
  },
  ID: {
    code: 'ID',
    classicalPattern: 'PERSUADER',
    archetype: 'Katalisator Persuasif',
    tagline: 'Enerjik, berpengaruh, dan gesit mengubah relasi menjadi hasil nyata.',
    primary: 'I',
    secondary: 'D',
    overview:
      'Profil ID memadukan daya tarik sosial yang tinggi dengan dorongan pencapaian yang kuat. Mereka sangat efektif memimpin proyek kolaboratif, pengembangan bisnis, atau kampanye yang menuntut kombinasi persuasi hangat dan eksekusi cepat.',
    personalityDescription:
      'Seorang yang hangat, percaya diri, sekaligus memiliki dorongan kuat untuk mencapai hasil nyata melalui pengaruh sosial. Ia pandai membaca peluang, membangun jaringan strategis, dan meyakinkan berbagai pihak agar sepakat dengan arah tujuannya. Ia menyukai lingkungan kerja yang kompetitif namun tetap menyenangkan dan penuh pengakuan. Dengan kreativitas dan keberanian mengambil langkah cepat, ia mampu menghidupkan inisiatif baru dengan mudah, meski tetap membutuhkan sistem pendukung untuk merapikan detail administrasi.',
    traits: [
      'Persuasif & Menarik',
      'Berorientasi Target & Relasi',
      'Antusias & Percaya Diri',
      'Gesit Melihat Peluang',
      'Komunikator Andal',
      'Suka Memimpin Proyek',
      'Adaptif & Kreatif',
      'Energik',
      'Berani Menutup Kesepakatan',
    ],
    underPressureTraits: [
      'Terlalu Agresif saat Meyakinkan',
      'Kurang Sabar dengan Prosedur',
      'Sering Memulai Tanpa Menuntaskan',
      'Mengandalkan Intuisi dibanding Data',
      'Sensitif jika Pengaruhnya Diabaikan',
      'Terlalu Banyak Janji',
      'Terkesan Terburu-buru',
      'Sulit Fokus pada Tugas Administratif',
      'Emosional saat Target Terhambat',
    ],
    suitableProfessions: [
      'Business Development',
      'Financial Planner',
      'Vendor & Client Negotiation',
      'Sales & Key Account',
      'Marketing & Commercial Partnership',
      'Talent Acquisition',
    ],
    recommendedJobLevels: [
      {
        level: 'Staff / Officer',
        titles: [
          'Business Development Officer',
          'Financial Planner / Wealth Advisor',
          'Key Account Executive',
        ],
      },
      {
        level: 'Supervisor / Senior Specialist',
        titles: [
          'Senior Business Development',
          'Senior Financial Planner',
          'Partnership Lead',
        ],
      },
      {
        level: 'Manager / Dept. Head',
        titles: [
          'Business Development Manager',
          'Key Account Manager',
          'Commercial & Partnership Head',
        ],
      },
    ],
    strengths: [
      'Memiliki kemampuan presentasi dan negosiasi yang memikat sekaligus tegas menutup kesepakatan.',
      'Cepat menggerakkan jaringan kerja untuk mengeksekusi inisiatif lintas fungsi.',
      'Adaptif terhadap perubahan pasar dan kreatif mencari jalan keluar saat menemui hambatan.',
      'Menularkan rasa percaya diri yang tinggi kepada tim dan klien.',
    ],
    communication: [
      'Ajak berdiskusi secara antusias dengan fokus pada peluang dan target yang dapat diraih bersama.',
      'Hindari aturan mikro yang membatasi ruang kreativitas dan ekspresi mereka.',
      'Sepakati indikator keberhasilan yang terukur agar energi tinggi terarah pada prioritas.',
      'Sampaikan kritik dengan tetap menjaga penghargaan terhadap inisiatif positif mereka.',
    ],
    blindSpots: [
      'Sering memulai banyak inisiatif sekaligus sebelum proyek sebelumnya benar-benar selesai.',
      'Cenderung mengandalkan intuisi dan karisma dibanding verifikasi data mendalam.',
      'Kurang sabar terhadap prosedur birokrasi atau proses tinjauan yang berlapis.',
      'Perlu menetapkan tenggat pemeriksaan detail secara terstruktur bersama tim pendukung.',
    ],
  },
  DC: {
    code: 'DC',
    classicalPattern: 'CREATIVE',
    archetype: 'Strategis Determinan',
    tagline: 'Tegas, berbasis data, dan menuntut keunggulan hasil serta ketepatan.',
    primary: 'D',
    secondary: 'C',
    overview:
      'Kombinasi D dan C melahirkan pemecah masalah yang sangat tajam, independen, dan berstandar tinggi. Mereka menggabungkan keberanian eksekusi cepat dengan ketajaman analisis kritis untuk mencapai hasil yang efektif dan presisi.',
    personalityDescription:
      'Seorang pemikir strategis yang mandiri, objektif, dan memiliki standar keunggulan sangat tinggi. Ia menggabungkan dorongan kuat untuk mencapai hasil nyata dengan ketajaman analitis yang kritis. Ia tidak mudah puas dengan jawaban permukaan; ia selalu meneliti akar masalah, menguji efisiensi sistem, lalu mengeksekusi solusi secara tegas. Ia lebih menghargai kompetensi, logika, dan hasil kerja dibanding basa-basi sosial. Di bawah tekanan, ia menuntut kesempurnaan dan kecepatan secara bersamaan.',
    traits: [
      'Analitis & Tegas',
      'Berstandar Sangat Tinggi',
      'Mandiri & Objektif',
      'Kritis terhadap Inefisiensi',
      'Pemecah Masalah Strategis',
      'Fokus pada Hasil & Kualitas',
      'Rasional & Logis',
      'Berani Mengambil Keputusan Sulit',
      'Visioner Berbasis Data',
    ],
    underPressureTraits: [
      'Sangat Kritis & Perfeksionis',
      'Dingin / Kurang Empati',
      'Keras Kepala pada Standar Sendiri',
      'Tidak Sabar terhadap Kesalahan Orang',
      'Sulit Mendelegasikan',
      'Terkesan Otoriter & Kaku',
      'Kurang Memberi Apresiasi',
      'Mudah Frustrasi pada Ketidakefisienan',
      'Cenderung Menyendiri saat Tertekan',
    ],
    suitableProfessions: [
      'IT',
      'IT Audit',
      'Corporate Planning',
      'Manajemen Risiko',
      'Finance',
      'Cost Controller',
      'Internal Auditor',
      'Legal',
      'Asset Management',
      'Data Center Architecture',
    ],
    recommendedJobLevels: [
      {
        level: 'Supervisor / Senior Specialist',
        titles: [
          'IT Solutions Architect / Tech Lead',
          'IT Audit Specialist',
          'Internal Audit Investigatif Specialist',
          'Corporate Planning Specialist',
          'Risk Management Specialist',
          'Senior Financial Analyst',
          'Cost Control Lead',
        ],
      },
      {
        level: 'Manager / Dept. Head',
        titles: [
          'IT Manager / Head of IT',
          'IT Audit Manager',
          'Internal Audit Investigatif Manager',
          'Corporate Planning Manager',
          'Risk Management Manager',
          'Finance & Cost Control Manager',
          'Legal & Governance Manager',
        ],
      },
      {
        level: 'VP / General Manager / Director',
        titles: [
          'Chief Information Officer (CIO) / CTO',
          'Head of IT Audit & Risk',
          'Head of Internal Audit Investigatif',
          'Chief Financial Officer (CFO)',
          'VP Corporate Planning & Strategy',
          'Head of Enterprise Risk',
        ],
      },
    ],
    strengths: [
      'Mampu merancang strategi bisnis yang kuat secara logika sekaligus mengeksekusinya secara tegas.',
      'Kritis mengevaluasi efisiensi sistem dan berani memangkas proses yang tidak produktif.',
      'Sangat mandiri, objektif, dan tidak mudah terpengaruh oleh tekanan sosial.',
      'Menjaga akuntabilitas tinggi pada target kinerja maupun kualitas teknis.',
    ],
    communication: [
      'Langsung pada inti permasalahan dengan dukungan data akurat dan argumen logis.',
      'Siapkan jawaban berbasis fakta untuk pertanyaan kritis yang akan mereka ajukan.',
      'Hormati waktu mereka dengan agenda rapat yang efisien dan fokus pada keputusan.',
      'Hindari pendekatan yang terlalu emosional atau klaim tanpa bukti terukur.',
    ],
    blindSpots: [
      'Dapat dinilai terlalu keras, dingin, atau perfeksionis oleh rekan kerja yang sensitif.',
      'Cenderung kurang memberikan apresiasi verbal atas usaha kecil tim sehari-hari.',
      'Berisiko memaksakan standar pribadi yang sangat tinggi tanpa cukup pembinaan.',
      'Perlu melatih empati interpersonal dan memberi ruang dialog yang lebih hangat.',
    ],
  },
  CD: {
    code: 'CD',
    classicalPattern: 'OBJECTIVE THINKER',
    archetype: 'Analis Pengambil Keputusan',
    tagline: 'Objektif, rasional, tegas setelah data terverifikasi secara menyeluruh.',
    primary: 'C',
    secondary: 'D',
    overview:
      'Profil CD memprioritaskan ketepatan analisis sebagai landasan tindakan tegas. Mereka tidak gegabah mengambil risiko, namun begitu fakta dan perhitungan terbukti valid, mereka mampu mendorong implementasi dengan ketegasan tinggi.',
    personalityDescription:
      'Seorang yang sangat rasional, cermat, dan mengutamakan fakta objektif sebelum mengambil langkah tegas. Ia menelaah persoalan kompleks secara sistematis, menguji setiap asumsi dengan logika tajam, serta tidak mudah terpengaruh oleh opini emosional. Begitu bukti dan perhitungan telah terverifikasi, ia mampu mempertahankan keputusannya dengan ketegasan dan konsistensi tinggi. Ia menghargai ketepatan, struktur, dan kompetensi teknis, serta menuntut akuntabilitas yang jelas dalam setiap pekerjaan.',
    traits: [
      'Objektif & Rasional',
      'Analitis Mendalam',
      'Tegas Berbasis Fakta',
      'Sistematis & Teliti',
      'Kritis & Mandiri',
      'Menjaga Integritas Standar',
      'Terstruktur & Akurat',
      'Efisien & Terukur',
      'Tidak Mudah Terpengaruh Emosi',
    ],
    underPressureTraits: [
      'Skeptis & Sulit Percaya',
      'Terlalu Kritis pada Kekurangan',
      'Kaku & Defensif terhadap Kritik',
      'Dingin dalam Berkomunikasi',
      'Lambat Memutuskan jika Data Kurang',
      'Kurang Fleksibel pada Improvisasi',
      'Menuntut Bukti Sempurna',
      'Cenderung Menghakimi secara Logis',
      'Menjaga Jarak Sosial',
    ],
    suitableProfessions: [
      'IT Audit',
      'IT',
      'Internal Auditor',
      'Legal',
      'Compliance Management',
      'Manajemen Risiko',
      'Cost Controller',
      'Finance',
      'Corporate Planning',
      'Data Center & IT Security',
    ],
    recommendedJobLevels: [
      {
        level: 'Staff / Officer',
        titles: [
          'IT Auditor',
          'IT Security / Systems Officer',
          'Internal Audit Investigatif Officer',
          'Internal Audit Manajemen Sistem Officer',
          'Legal Officer',
          'Risk & Compliance Officer',
          'Financial & Cost Analyst',
        ],
      },
      {
        level: 'Supervisor / Senior Specialist',
        titles: [
          'Senior IT Auditor',
          'IT Governance & Security Specialist',
          'Senior Internal Audit Investigatif',
          'Internal Audit Manajemen Sistem Specialist',
          'Senior Legal Counsel',
          'Cost Controller',
          'Enterprise Risk Specialist',
        ],
      },
      {
        level: 'Manager / Dept. Head',
        titles: [
          'IT Audit Manager',
          'IT Governance & Security Manager',
          'Internal Audit Investigatif Manager',
          'Internal Audit Manajemen Sistem Manager',
          'Legal & Compliance Manager',
          'Financial Controller',
          'Risk Management Head',
        ],
      },
    ],
    strengths: [
      'Keputusan strategis yang matang karena didukung riset, model risiko, dan uji logika.',
      'Tegas mempertahankan integritas standar mutu meski berada di bawah tekanan tenggat.',
      'Mampu menyelesaikan masalah teknis atau struktural yang sangat kompleks secara sistematis.',
      'Efisien mengelola sumber daya dengan tolok ukur kinerja yang terukur.',
    ],
    communication: [
      'Kirimkan materi atau data pendahuluan sebelum diskusi agar mereka dapat menelaahnya.',
      'Gunakan bahasa yang jelas, objektif, dan berfokus pada efektivitas solusi.',
      'Tunjukkan kesiapan profesional dengan rincian implementasi yang realistis.',
      'Hindari mengubah kesepakatan mendadak tanpa penjelasan rasional yang kuat.',
    ],
    blindSpots: [
      'Bisa terlihat skeptis terhadap ide baru yang belum memiliki bukti empiris lengkap.',
      'Cenderung kurang luwes beradaptasi jika rekan tim bekerja secara spontan tanpa rencana.',
      'Kadang terlalu fokus mengoreksi kekurangan dibanding mengapresiasi hal yang sudah baik.',
      'Perlu meningkatkan keterbukaan terhadap pendekatan kolaboratif dan eksperimen cepat.',
    ],
  },
  IS: {
    code: 'IS',
    classicalPattern: 'COUNSELOR',
    archetype: 'Fasilitator Harmonis',
    tagline: 'Hangat, mudah didekati, dan piawai membangun tim yang solid.',
    primary: 'I',
    secondary: 'S',
    overview:
      'Individu IS menggabungkan kehangatan sosial I dengan kesabaran serta kepedulian S. Mereka sangat unggul dalam membangun kepercayaan jangka panjang, melayani pelanggan, dan menciptakan budaya kerja yang inklusif dan saling mendukung.',
    personalityDescription:
      'Seorang yang sangat hangat, empatik, mudah didekati, dan tulus peduli terhadap kesejahteraan orang di sekitarnya. Ia memiliki kemampuan alami untuk membuat orang lain merasa nyaman, didengarkan, dan dihargai. Ia mengutamakan keharmonisan hubungan jangka panjang serta kerja sama tim yang saling mendukung. Dengan kombinasi komunikasi ramah dan kesabaran tinggi, ia sering menjadi tempat curhat, pendamping, sekaligus perekat hubungan lintas tim, meski terkadang ragu bersikap keras saat diperlukan.',
    traits: [
      'Hangat & Ramah',
      'Empati Tinggi',
      'Mudah Didekati',
      'Komunikatif & Suportif',
      'Pembangun Kepercayaan',
      'Sabar & Penuh Perhatian',
      'Kooperatif',
      'Menghargai Harmoni',
      'Pandai Mendampingi Orang',
    ],
    underPressureTraits: [
      'Sulit Menolak Permintaan',
      'Menghindari Teguran Tegas',
      'Terlalu Memikirkan Perasaan Orang',
      'Bimbang dalam Keputusan Sulit',
      'Sensitif terhadap Konflik',
      'Mengorbankan Prioritas Pribadi',
      'Cenderung Mengalah',
      'Kurang Objektif saat Terlibat Emosi',
      'Menunda Percakapan Tidak Nyaman',
    ],
    suitableProfessions: [
      'People and System Development',
      'Human Resources (HRBP)',
      'Customer & Client Relations',
      'Training & Learning Development',
      'Vendor Relations',
      'Financial Planner (Client Advisory)',
      'Employee Engagement',
    ],
    recommendedJobLevels: [
      {
        level: 'Staff / Officer',
        titles: [
          'People and System Development Officer',
          'HR Officer',
          'Client Relations Officer',
          'Junior Financial Planner',
          'L&D Coordinator',
        ],
      },
      {
        level: 'Supervisor / Senior Specialist',
        titles: [
          'People and System Development Specialist',
          'HR Business Partner',
          'Client Advisory Specialist',
          'Training & Development Lead',
        ],
      },
      {
        level: 'Manager / Dept. Head',
        titles: [
          'People and System Development Manager',
          'People & Culture Manager',
          'Customer Success Manager',
          'Employee Relations Manager',
        ],
      },
    ],
    strengths: [
      'Sangat peka terhadap dinamika tim dan mampu membuat setiap orang merasa dihargai.',
      'Komunikasi yang ramah, tidak mengintimidasi, dan membangun kolaborasi berkelanjutan.',
      'Efektif dalam peran pendampingan, pelayanan klien, HR, dan koordinasi lintas tim.',
      'Menjaga loyalitas hubungan kerja dengan ketulusan dan konsistensi perhatian.',
    ],
    communication: [
      'Mulai interaksi dengan membangun kedekatan personal yang tulus sebelum masuk ke tugas.',
      'Gunakan pendekatan kolaboratif yang menekankan manfaat bagi tim dan orang banyak.',
      'Berikan umpan balik secara pribadi dengan nada suportif dan konstruktif.',
      'Hindari gaya komunikasi yang terlalu keras, tergesa-gesa, atau bersifat konfrontatif.',
    ],
    blindSpots: [
      'Sering menunda keputusan tidak populer karena khawatir melukai perasaan orang lain.',
      'Kesulitan menegakkan teguran tegas saat rekan kerja tidak memenuhi komitmen.',
      'Berisiko terlalu banyak mengakomodasi permintaan sehingga prioritas pribadi tertunda.',
      'Perlu melatih ketegasan profesional serta objektivitas dalam evaluasi kinerja.',
    ],
  },
  SI: {
    code: 'SI',
    classicalPattern: 'AGENT',
    archetype: 'Pendukung Kolaboratif',
    tagline: 'Sabar, ramah, setia mendampingi tim dengan energi positif yang menenangkan.',
    primary: 'S',
    secondary: 'I',
    overview:
      'Profil SI adalah pribadi yang tenang sekaligus hangat. Mereka memadukan keandalan kerja yang konsisten dengan kemampuan menjalin hubungan akrab, menjadikan mereka mitra kerja yang sangat dipercaya dan menenangkan dalam proyek tim.',
    personalityDescription:
      'Seorang yang penuh perhatian, loyal, tenang, sekaligus menyenangkan dalam pergaulan sehari-hari. Ia membangun hubungan kerja secara perlahan namun sangat kokoh dan tulus. Ia mampu meredakan ketegangan konflik dengan pendekatan persuasif yang lembut dan sabar. Dalam pekerjaan, ia sangat menghargai kekompakan tim, kejelasan peran, serta suasana saling menghormati. Ia bekerja paling optimal ketika merasa dipercaya, didukung, dan tidak ditekan secara agresif.',
    traits: [
      'Ramah & Menenangkan',
      'Sabar & Setia',
      'Pendengar Aktif',
      'Peka terhadap Kebutuhan Tim',
      'Diplomatis & Lembut',
      'Konsisten & Dapat Dipercaya',
      'Suka Membantu',
      'Menjaga Kekompakan',
      'Kooperatif',
    ],
    underPressureTraits: [
      'Menghindari Konfrontasi Langsung',
      'Pasif & Memendam Ketidaksetujuan',
      'Sulit Mempromosikan Diri',
      'Terbebani Ekspektasi Orang Lain',
      'Cemas di Lingkungan Agresif',
      'Lambat Merespons Perubahan Drastis',
      'Terlalu Kompromistis',
      'Enggan Menyampaikan Kritik',
      'Menarik Diri saat Suasana Panas',
    ],
    suitableProfessions: [
      'People and System Development',
      'Logistik',
      'Supply Management',
      'Vendor Coordination',
      'HR Generalist',
      'Customer Support',
      'General Affairs & Office Management',
    ],
    recommendedJobLevels: [
      {
        level: 'Staff / Officer',
        titles: [
          'People and System Development Staff',
          'Staff Logistik & Distribusi',
          'Supply Coordination Officer',
          'Vendor Support Staff',
          'HR Generalist',
        ],
      },
      {
        level: 'Supervisor / Senior Specialist',
        titles: [
          'People and System Development Coordinator',
          'Logistics Coordinator',
          'Supply Chain Coordinator',
          'Client Support Supervisor',
        ],
      },
      {
        level: 'Manager / Dept. Head',
        titles: [
          'People and System Development Manager',
          'Vendor & Partner Operations Manager',
          'HR Operations Manager',
          'Client Services Manager',
        ],
      },
    ],
    strengths: [
      'Membangun iklim kerja yang stabil, terbuka, dan penuh rasa saling percaya.',
      'Sabar melatih atau membimbing anggota baru hingga benar-benar menguasai perannya.',
      'Konsisten menjaga hubungan baik dengan mitra dan pelanggan dalam jangka panjang.',
      'Mampu meredakan ketegangan konflik dengan pendekatan persuasif yang lembut.',
    ],
    communication: [
      'Ciptakan suasana dialog yang santai, saling menghargai, dan tidak terburu-buru.',
      'Libatkan mereka sejak awal saat merencanakan perubahan agar tercipta rasa memiliki.',
      'Berikan apresiasi spesifik atas kontribusi mereka menjaga kekompakan tim.',
      'Bantu menyusun prioritas jelas agar mereka tidak kewalahan membantu terlalu banyak pihak.',
    ],
    blindSpots: [
      'Cenderung menghindari konfrontasi langsung meskipun masalah perlu segera diselesaikan.',
      'Memerlukan dorongan untuk lebih vokal mempromosikan ide dan pencapaian sendiri.',
      'Rentan merasa tidak nyaman di lingkungan kerja yang sangat kompetitif atau berubah drastis.',
      'Perlu berlatih menyampaikan kritik konstruktif secara jelas dan tepat waktu.',
    ],
  },
  SC: {
    code: 'SC',
    classicalPattern: 'PERFECTIONIST',
    archetype: 'Penjaga Kualitas Andal',
    tagline: 'Tenang, cermat, konsisten mengikuti prosedur, dan teliti pada setiap detail.',
    primary: 'S',
    secondary: 'C',
    overview:
      'Kombinasi S dan C menghasilkan profesional yang sangat teratur, sabar, dan dapat diandalkan dalam menjaga stabilitas sekaligus akurasi. Mereka unggul dalam pekerjaan yang menuntut ketelitian berkelanjutan, dokumentasi rapi, dan minim kesalahan.',
    personalityDescription:
      'Seorang yang sangat cermat, teliti, stabil, dan berpegang teguh pada standar serta prosedur kerja yang telah terbukti. Ia menyukai lingkungan yang tertib, tenang, dan memiliki kejelasan aturan agar dapat menghasilkan pekerjaan bermutu tinggi tanpa kesalahan. Ia tidak suka terburu-buru maupun mengambil risiko spekulatif; setiap langkah dipertimbangkan dengan matang dan konsisten. Ia bekerja dengan dedikasi tinggi di balik layar, menghindari konflik terbuka, serta membutuhkan kepastian sebelum menghadapi perubahan besar.',
    traits: [
      'Detail & Teliti',
      'Sistematik & Prosedural',
      'Stabil & Tenang',
      'Konsisten pada Kualitas',
      'Rapi & Terorganisasi',
      'Sabar & Tekun',
      'Dapat Diandalkan',
      'Hati-hati dalam Bertindak',
      'Patuh pada Standar',
    ],
    underPressureTraits: [
      'Detail & Teliti',
      'Butuh Situasi Stabil',
      'Sistematik & Prosedural',
      'Menghindari Konflik',
      'Anti Kritik',
      'Lambat Memutuskan',
      'Sulit Adaptasi',
      'Pendendam',
      'Anti Perubahan',
    ],
    suitableProfessions: [
      'IT',
      'IT Audit',
      'Internal Auditor',
      'Document Control',
      'Accounting',
      'Treasury',
      'Staff Penagihan Vendor (AR/AP & Billing)',
      'Logistik',
      'Compliance Management',
      'Asset Management',
      'Data Center Operations',
    ],
    recommendedJobLevels: [
      {
        level: 'Staff / Officer',
        titles: [
          'IT Support / Infrastructure Staff',
          'IT Compliance & Audit Staff',
          'Internal Audit Operasional Staff',
          'Internal Audit Manajemen Sistem Staff',
          'Document Control Staff',
          'Accounting & AP/AR Staff',
          'Staff Penagihan Vendor (Billing & Collection)',
          'Treasury Staff',
          'Data Center Operations Staff',
        ],
      },
      {
        level: 'Supervisor / Senior Specialist',
        titles: [
          'IT Operations Supervisor',
          'IT Audit & Compliance Officer',
          'Internal Audit Operasional Supervisor',
          'Internal Audit Manajemen Sistem Officer',
          'Senior Document Controller',
          'Accounting Supervisor',
          'Treasury Officer',
          'Asset & Inventory Controller',
        ],
      },
      {
        level: 'Manager / Dept. Head',
        titles: [
          'IT Operations & Support Manager',
          'Internal Audit Operasional Manager',
          'Internal Audit Manajemen Sistem Manager',
          'Document & Quality Control Manager',
          'Treasury Operations Manager',
          'Asset Management Manager',
        ],
      },
    ],
    strengths: [
      'Sangat konsisten mengeksekusi prosedur operasional standar tanpa menurunkan kualitas.',
      'Bekerja tenang di bawah beban kerja teknis yang membutuhkan konsentrasi panjang.',
      'Mampu mendeteksi ketidaksesuaian sistemik secara teliti sebelum berdampak besar.',
      'Dapat dipercaya memegang tanggung jawab jangka panjang yang memerlukan kehati-hatian.',
    ],
    communication: [
      'Sampaikan instruksi secara tertulis, runtut, dengan standar keberhasilan yang jelas.',
      'Beri waktu memadai untuk penyesuaian ketika ada perubahan prosedur atau alat kerja.',
      'Hargai kehati-hatian mereka sebagai bentuk perlindungan terhadap risiko operasional.',
      'Hindari tuntutan improvisasi mendadak tanpa panduan atau konteks tujuan yang jelas.',
    ],
    blindSpots: [
      'Cenderung terlalu berhati-hati sehingga lambat merespons peluang yang bergerak cepat.',
      'Kurang nyaman bekerja dalam situasi ambigu tanpa panduan atau definisi peran jelas.',
      'Terkadang menyimpan keberatan sendiri saat melihat prosedur dilanggar secara mendadak.',
      'Perlu meningkatkan fleksibilitas adaptasi dan keberanian mengambil inisiatif di luar rutinitas.',
    ],
  },
  CS: {
    code: 'CS',
    classicalPattern: 'PERFECTIONIST',
    archetype: 'Spesialis Sistematis',
    tagline: 'Teliti, terencana, sabar menyempurnakan sistem hingga mencapai presisi.',
    primary: 'C',
    secondary: 'S',
    overview:
      'Profil CS menggabungkan standar ketelitian tinggi C dengan ketekunan stabil S. Mereka adalah ahli di bidangnya yang bekerja secara metodis, tenang, dan bertanggung jawab penuh terhadap keakuratan setiap keluaran kerja.',
    personalityDescription:
      'Seorang spesialis yang teliti, metodis, dan berorientasi penuh pada presisi serta keteraturan. Ia bekerja secara sistematis, merencanakan segala hal dengan rapi, dan tidak nyaman bila harus mengambil keputusan tergesa-gesa tanpa data lengkap. Ia memadukan ketajaman analisis dengan kesabaran untuk menyempurnakan setiap detail proses kerja. Situasi yang tenang, stabil, dan prosedural membuatnya tampil maksimal, sementara kritik mendadak atau perubahan tanpa arah yang jelas cenderung membuatnya defensif.',
    traits: [
      'Detail & Teliti',
      'Sistematik & Prosedural',
      'Perfeksionis',
      'Rapi & Terencana',
      'Analitis & Sabar',
      'Taat Aturan & Standar',
      'Tenang & Tekun',
      'Objektif & Hati-hati',
      'Bertanggung Jawab Tinggi',
    ],
    underPressureTraits: [
      'Detail & Teliti',
      'Butuh Situasi Stabil',
      'Sistematik & Prosedural',
      'Menghindari Konflik',
      'Anti Kritik',
      'Lambat Memutuskan',
      'Sulit Adaptasi',
      'Pendendam',
      'Anti Perubahan',
    ],
    suitableProfessions: [
      'IT',
      'IT Audit',
      'Accounting',
      'Finance',
      'Treasury',
      'Document Control',
      'Compliance Management',
      'Internal Auditor',
      'Cost Controller',
      'Data Center',
      'Staff Penagihan Vendor (AR/AP & Reconcile)',
    ],
    recommendedJobLevels: [
      {
        level: 'Staff / Officer',
        titles: [
          'IT System Administrator / QA Staff',
          'Junior IT Auditor',
          'Internal Audit Operasional Staff',
          'Internal Audit Manajemen Sistem Staff',
          'Accounting Staff',
          'Finance & Treasury Officer',
          'Staff Penagihan Vendor (AR/AP & Reconcile)',
          'Document Control Specialist',
          'Data Center Administrator',
        ],
      },
      {
        level: 'Supervisor / Senior Specialist',
        titles: [
          'Senior IT Specialist / Database Admin',
          'IT Auditor',
          'Senior Internal Audit Operasional',
          'Internal Audit Manajemen Sistem Specialist',
          'Senior Accountant',
          'Treasury & Cashflow Specialist',
          'Compliance Specialist',
          'Cost Control Analyst',
        ],
      },
      {
        level: 'Manager / Dept. Head',
        titles: [
          'IT Infrastructure & Audit Manager',
          'Internal Audit Operasional Manager',
          'Internal Audit Manajemen Sistem Manager',
          'Finance & Accounting Manager',
          'Treasury Manager',
          'Compliance & Governance Manager',
          'Data Center Manager',
        ],
      },
    ],
    strengths: [
      'Keahlian mendalam dalam menganalisis proses, menyusun dokumentasi, dan menjaga kepatuhan.',
      'Tekun menuntaskan pekerjaan kompleks yang menuntut kesabaran dan akurasi tinggi.',
      'Tidak gegabah mengambil keputusan; selalu menguji dampak jangka panjang secara objektif.',
      'Stabil, profesional, dan konsisten dalam memenuhi komitmen kualitas yang disepakati.',
    ],
    communication: [
      'Berikan ruang persiapan dan data lengkap sebelum rapat pengambilan keputusan.',
      'Komunikasikan ekspektasi, tenggat, dan kriteria kualitas secara eksplisit.',
      'Gunakan pendekatan yang tenang, hormat, dan berbasis fakta saat berdiskusi.',
      'Hindari interupsi mendadak yang memutus alur konsentrasi kerja mendalam mereka.',
    ],
    blindSpots: [
      'Dapat terlalu terpaku pada metode lama yang sudah terbukti aman dibanding mencoba inovasi baru.',
      'Cenderung kurang ekspresif secara emosional sehingga masukan mereka bisa disalahartikan.',
      'Rentan menunda penyelesaian karena terus menyempurnakan bagian teknis minor.',
      'Perlu melatih komunikasi proaktif dan menentukan batas "cukup baik" demi ketepatan waktu.',
    ],
  },
  DS: {
    code: 'DS',
    classicalPattern: 'ACHIEVER',
    archetype: 'Eksekutor Tangguh',
    tagline: 'Fokus pada hasil sekaligus tekun menuntaskan pekerjaan hingga selesai.',
    primary: 'D',
    secondary: 'S',
    overview:
      'Profil DS memadukan dorongan hasil tegas dari D dengan daya tahan dan ketekunan S. Mereka adalah pelaksana yang kuat—mampu menentukan arah secara tegas, lalu bekerja secara konsisten dan pantang menyerah sampai target benar-benar tercapai.',
    personalityDescription:
      'Seorang pekerja keras yang gigih, praktis, dan memiliki stamina eksekusi luar biasa. Ia menetapkan sasaran secara tegas lalu menuntaskannya langkah demi langkah dengan ketekunan dan kesetiaan tinggi terhadap tanggung jawab. Ia tidak mudah goyah oleh rintangan operasional, lebih menyukai tindakan nyata dibanding wacana panjang, serta protektif terhadap tim yang dipercayakan kepadanya. Meski tenang dan membumi, ia bisa menjadi sangat keras kepala saat keyakinan caranya ditantang tanpa bukti nyata.',
    traits: [
      'Gigih & Pantang Menyerah',
      'Berorientasi Hasil Nyata',
      'Tekun & Konsisten',
      'Praktis & Membumi',
      'Tegas namun Stabil',
      'Bertanggung Jawab Penuh',
      'Mandiri & Tangguh',
      'Fokus Menuntaskan Tugas',
      'Loyal pada Target',
    ],
    underPressureTraits: [
      'Keras Kepala',
      'Memikul Semua Beban Sendiri',
      'Sulit Mendelegasikan',
      'Kurang Terbuka pada Cara Baru',
      'Frustrasi pada Rekan yang Lambat',
      'Terkesan Kaku & Serius',
      'Menolak Perubahan Tanpa Bukti',
      'Memendam Ketegangan hingga Meledak',
      'Kurang Komunikatif secara Emosional',
    ],
    suitableProfessions: [
      'IT (Operations & Infrastructure)',
      'Internal Audit Operasional',
      'Logistik',
      'Supply Management',
      'Asset Management',
      'Staff Penagihan Vendor (Collection & Settlement)',
      'Cost Controller',
      'Operations & Project Delivery',
    ],
    recommendedJobLevels: [
      {
        level: 'Staff / Officer',
        titles: [
          'IT Infrastructure / Field Engineer',
          'Internal Audit Operasional Staff',
          'Staff Logistik & Warehouse',
          'Staff Penagihan Vendor (Collection)',
          'Procurement / Supply Officer',
          'Field Asset Officer',
        ],
      },
      {
        level: 'Supervisor / Senior Specialist',
        titles: [
          'IT Project / Infrastructure Supervisor',
          'Internal Audit Operasional Supervisor',
          'Logistics & Warehouse Supervisor',
          'Supply Management Supervisor',
          'Collection & Vendor Billing Lead',
          'Asset Operations Supervisor',
        ],
      },
      {
        level: 'Manager / Dept. Head',
        titles: [
          'IT Operations Manager',
          'Internal Audit Operasional Manager',
          'Supply Chain & Logistics Manager',
          'Operations / Plant Manager',
          'Asset & Facility Manager',
        ],
      },
    ],
    strengths: [
      'Stamina kerja tinggi: mampu menggabungkan inisiatif cepat dengan ketuntasan jangka panjang.',
      'Pemimpin praktis yang membumi, melindungi timnya, dan fokus pada hasil nyata.',
      'Tidak mudah goyah oleh rintangan operasional; tekun menyelesaikan hambatan satu per satu.',
      'Menjaga stabilitas pelaksanaan proyek besar yang memiliki tenggat ketat.',
    ],
    communication: [
      'Sampaikan tujuan akhir secara lugas beserta rencana langkah yang realistis.',
      'Hargai komitmen kerja keras dan pendekatan praktis mereka dalam memecahkan masalah.',
      'Jangan mengubah arah prioritas terlalu sering tanpa alasan bisnis yang jelas.',
      'Berikan kepercayaan penuh untuk mengeksekusi proyek dengan evaluasi berkala.',
    ],
    blindSpots: [
      'Terkadang keras kepala mempertahankan cara kerja yang sudah diyakini efektif.',
      'Kurang antusias terhadap sesi brainstorming panjang tanpa arah eksekusi yang jelas.',
      'Bisa memikul beban terlalu banyak sendiri karena merasa lebih cepat jika dikerjakan langsung.',
      'Perlu meningkatkan delegasi dan keterbukaan terhadap gaya kerja kreatif yang berbeda.',
    ],
  },
  SD: {
    code: 'SD',
    classicalPattern: 'INVESTIGATOR',
    archetype: 'Koordinator Determinan',
    tagline: 'Tenang di permukaan, namun teguh dan gigih mencapai sasaran penting.',
    primary: 'S',
    secondary: 'D',
    overview:
      'Profil SD memadukan kestabilan dan kesabaran S dengan keteguhan tekad D. Mereka cenderung tenang dan kooperatif dalam keseharian, tetapi memiliki ketegasan prinsip yang kuat ketika menghadapi target penting atau melindungi kepentingan tim.',
    personalityDescription:
      'Seorang yang tampak tenang, sabar, dan bersahaja di luar, namun menyimpan tekad kuat dan keteguhan prinsip di dalam. Ia menyukai penyelesaian masalah yang praktis, terukur, dan berkelanjutan tanpa banyak drama. Ia mampu menjaga ketenangan tim sambil terus mendorong pencapaian sasaran penting secara konsisten. Ketika menghadapi hambatan, ia tidak mudah menyerah dan lebih memilih bekerja tekun sampai tuntas, meski kadang mengalami ketegangan batin antara menjaga harmoni dan bersikap tegas.',
    traits: [
      'Tenang & Teguh Prinsip',
      'Gigih & Konsisten',
      'Praktis & Objektif',
      'Dapat Diandalkan',
      'Sabar namun Tegas',
      'Fokus pada Penyelesaian',
      'Loyal & Protektif',
      'Tahan Tekanan',
      'Terukur dalam Bertindak',
    ],
    underPressureTraits: [
      'Keras Kepala secara Halus',
      'Memendam Frustrasi Terlalu Lama',
      'Enggan Mengubah Metode Lama',
      'Kurang Ekspresif',
      'Defensif saat Dipaksa Cepat',
      'Sulit Menerima Arahan Mendadak',
      'Terlalu Hati-hati Memulai Hal Baru',
      'Tegang antara Harmoni & Target',
      'Cenderung Bekerja Sendiri',
    ],
    suitableProfessions: [
      'Internal Audit Operasional & Investigatif',
      'Supply Management',
      'Logistik',
      'Asset Management',
      'Staff Penagihan Vendor',
      'Procurement & Inventory Control',
      'HSE & Quality Operations',
    ],
    recommendedJobLevels: [
      {
        level: 'Staff / Officer',
        titles: [
          'Internal Audit Operasional Staff',
          'Staff Logistik',
          'Supply & Procurement Staff',
          'Staff Penagihan Vendor',
          'Asset Inventory Staff',
        ],
      },
      {
        level: 'Supervisor / Senior Specialist',
        titles: [
          'Internal Audit Operasional Supervisor',
          'Internal Audit Investigatif Specialist',
          'Supply Management Coordinator',
          'Warehouse & Distribution Supervisor',
          'Asset Control Supervisor',
          'Billing & Collection Coordinator',
        ],
      },
      {
        level: 'Manager / Dept. Head',
        titles: [
          'Internal Audit Investigatif Manager',
          'Logistics & Distribution Manager',
          'Procurement & Supply Manager',
          'Operations Coordinator Head',
        ],
      },
    ],
    strengths: [
      'Mampu menjaga ketenangan tim sembari memastikan target tetap bergerak maju.',
      'Sangat gigih dan konsisten menuntaskan misi berat tanpa banyak drama.',
      'Objektif menyeimbangkan kebutuhan harmoni manusia dengan tuntutan pencapaian hasil.',
      'Dapat diandalkan sebagai koordinator operasional yang tegas namun tetap dihormati.',
    ],
    communication: [
      'Sampaikan target dengan jelas disertai alasan yang masuk akal dan jadwal bertahap.',
      'Beri ruang bagi mereka untuk mengeksekusi rencana dengan ritme yang terukur.',
      'Libatkan mereka dalam merumuskan solusi praktis atas kendala lapangan.',
      'Hindari tekanan dadakan yang tidak terencana; hargai konsistensi langkah mereka.',
    ],
    blindSpots: [
      'Bisa mengalami ketegangan internal antara keinginan bergerak cepat dan keinginan menjaga kenyamanan tim.',
      'Terkadang kurang cepat mengomunikasikan rasa frustrasi hingga menumpuk cukup lama.',
      'Enggan mengubah metode kerja secara drastis sebelum melihat bukti keberhasilan nyata.',
      'Perlu menyuarakan ekspektasi dan umpan balik lebih dini secara terbuka.',
    ],
  },
  IC: {
    code: 'IC',
    classicalPattern: 'APPRAISER',
    archetype: 'Inovator Terstruktur',
    tagline: 'Kreatif dan komunikatif, sekaligus peka terhadap kualitas dan kerapian hasil.',
    primary: 'I',
    secondary: 'C',
    overview:
      'Kombinasi unik I dan C menghadirkan pribadi yang mampu menjembatani kreativitas manusiawi dengan ketajaman analisis. Mereka suka menghasilkan ide segar yang menarik, namun tetap peduli agar gagasan tersebut terukur, rapi, dan dapat dipertanggungjawabkan.',
    personalityDescription:
      'Seorang yang kreatif, komunikatif, sekaligus memiliki kepekaan tinggi terhadap standar mutu dan estetika detail. Ia mampu mengolah gagasan atau data yang kompleks menjadi konsep yang menarik, rapi, dan mudah dipahami banyak orang. Ia senang berinteraksi dan tampil meyakinkan, namun juga selalu memeriksa kembali kualitas karyanya agar reputasi profesionalnya terjaga. Terkadang ia mengalami tarik-menarik antara dorongan untuk tampil spontan dan keinginan untuk memastikan segalanya sempurna.',
    traits: [
      'Kreatif & Analitis',
      'Komunikatif & Persuasif',
      'Peka terhadap Estetika & Mutu',
      'Cerdas Mempresentasikan Ide',
      'Adaptif di Berbagai Audiens',
      'Terstruktur dalam Konsep',
      'Peduli Reputasi Profesional',
      'Inovatif',
      'Kritis namun Ramah',
    ],
    underPressureTraits: [
      'Bimbang antara Cepat & Sempurna',
      'Sensitif terhadap Kritik Karya',
      'Terlalu Memikirkan Persepsi Orang',
      'Perfeksionis pada Tampilan',
      'Mudah Cemas saat Persiapan Kurang',
      'Menunda Eksekusi demi Penyempurnaan',
      'Kritis terhadap Diri Sendiri',
      'Defensif saat Ide Dipertanyakan',
      'Kelelahan karena Standar Ganda',
    ],
    suitableProfessions: [
      'IT (Product & Solutions)',
      'People and System Development',
      'Business Development',
      'Financial Planner',
      'Corporate Planning',
      'Product & Brand Strategy',
      'Marketing Analytics',
      'Corporate Communications',
    ],
    recommendedJobLevels: [
      {
        level: 'Staff / Officer',
        titles: [
          'IT Business Analyst / UI-UX Specialist',
          'People and System Development Officer',
          'Business Development Analyst',
          'Financial Planner',
          'Corporate Communications Officer',
          'Marketing Analyst',
        ],
      },
      {
        level: 'Supervisor / Senior Specialist',
        titles: [
          'IT Solution Specialist / Product Owner',
          'People and System Development Specialist',
          'Senior Financial Planner',
          'Corporate Planning Analyst',
          'Brand & Product Strategist',
        ],
      },
      {
        level: 'Manager / Dept. Head',
        titles: [
          'IT Product Manager',
          'People and System Development Manager',
          'Strategic Marketing Manager',
          'Product Planning Manager',
          'Advisory & Wealth Manager',
        ],
      },
    ],
    strengths: [
      'Mampu menerjemahkan data atau konsep teknis yang rumit menjadi presentasi yang menarik.',
      'Kreatif merancang solusi inovatif yang tetap memperhatikan kualitas dan estetika detail.',
      'Adaptif berkomunikasi baik dengan audiens kreatif maupun pemangku kepentingan analitis.',
      'Memiliki kepekaan tinggi terhadap reputasi profesional dan mutu karya.',
    ],
    communication: [
      'Buka ruang untuk eksplorasi gagasan kreatif sekaligus sediakan kerangka data yang jelas.',
      'Apresiasi kecerdasan ide dan ketelitian kualitas yang mereka gabungkan.',
      'Tetapkan standar prioritas agar tidak terjebak antara ingin tampil sempurna dan ingin bergerak cepat.',
      'Gunakan visualisasi atau ringkasan terstruktur saat membahas rencana kerja.',
    ],
    blindSpots: [
      'Kadang bimbang antara bersikap spontan-ekspresif dan bersikap sangat hati-hati-analitis.',
      'Sensitif terhadap kritik terhadap hasil karya yang sudah dirancang dengan sepenuh hati.',
      'Bisa menghabiskan terlalu banyak waktu menyempurnakan tampilan ide sebelum dieksekusi.',
      'Perlu membedakan tahap eksplorasi kreatif dengan tahap evaluasi teknis agar lebih efisien.',
    ],
  },
  CI: {
    code: 'CI',
    classicalPattern: 'ASSESSOR',
    archetype: 'Komunikator Analitis',
    tagline: 'Tajam dalam data dan standar mutu, serta mampu menjelaskannya secara persuasif.',
    primary: 'C',
    secondary: 'I',
    overview:
      'Profil CI memadukan ketelitian dan analisis mendalam C dengan keahlian komunikasi I. Mereka unggul dalam peran konsultasi, edukasi, riset strategis, atau presentasi teknis karena mampu menyampaikan temuan akurat dengan bahasa yang jernih dan meyakinkan.',
    personalityDescription:
      'Seorang analis yang cerdas, teliti, dan mampu menyampaikan gagasan berbasis data secara diplomatis serta meyakinkan. Ia mempersiapkan setiap rencana, riset, dan argumen dengan rapi sebelum tampil di hadapan orang lain. Ia menghargai ketepatan fakta sekaligus penerimaan sosial yang baik, sehingga sangat cocok menjadi konsultan, penilai, maupun jembatan antara tim teknis dan pemangku kepentingan bisnis. Bila tertekan tanpa data yang memadai, ia cenderung ragu-ragu dan terlalu mengkhawatirkan kemungkinan kesalahan.',
    traits: [
      'Analitis & Persuasif',
      'Teliti & Terstruktur',
      'Diplomatis dalam Berbicara',
      'Persiapan Matang',
      'Kredibel Berbasis Data',
      'Jernih Menjelaskan Konsep Rumit',
      'Peka terhadap Standar Kualitas',
      'Objektif namun Santun',
      'Berorientasi Akurasi & Dampak',
    ],
    underPressureTraits: [
      'Cemas jika Data Belum Valid',
      'Terlalu Memikirkan Penilaian Orang',
      'Lambat Memutuskan dalam Situasi Ambigu',
      'Sensitif terhadap Kritik Akurasi',
      'Perfeksionis pada Detail Argumen',
      'Over-Preparing (Terlalu Lama Bersiap)',
      'Defensif secara Halus',
      'Menunda Rilis Hasil Kerja',
      'Stres saat Diminta Spontan',
    ],
    suitableProfessions: [
      'IT',
      'IT Audit',
      'People and System Development',
      'Financial Planner',
      'Finance',
      'Corporate Planning',
      'Legal',
      'Compliance Management',
      'Internal Auditor',
      'Business & Market Research',
    ],
    recommendedJobLevels: [
      {
        level: 'Staff / Officer',
        titles: [
          'IT Business Analyst / IT Consultant',
          'IT Auditor',
          'Internal Audit Manajemen Sistem Officer',
          'Financial Planner',
          'Finance Analyst',
          'Legal & Compliance Analyst',
        ],
      },
      {
        level: 'Supervisor / Senior Specialist',
        titles: [
          'Senior IT Business Analyst',
          'IT Audit & Advisory Specialist',
          'Internal Audit Manajemen Sistem Specialist',
          'People and System Development Specialist',
          'Senior Financial Planner',
          'Senior Corporate Planning Specialist',
          'Legal & Regulatory Advisor',
        ],
      },
      {
        level: 'Manager / Dept. Head',
        titles: [
          'IT Advisory & Audit Manager',
          'Internal Audit Manajemen Sistem Manager',
          'People and System Development Manager',
          'Corporate Planning Manager',
          'Financial Advisory Manager',
          'Legal & Compliance Head',
        ],
      },
    ],
    strengths: [
      'Mampu membangun kredibilitas tinggi melalui argumen yang akurat sekaligus menarik didengar.',
      'Teliti mempersiapkan materi, riset, dan strategi komunikasi sebelum tampil di depan audiens.',
      'Cepat memahami kebutuhan klien secara empatik lalu merumuskannya ke solusi terstruktur.',
      'Menyeimbangkan ketajaman kritis dengan diplomasi yang santun dalam diskusi tim.',
    ],
    communication: [
      'Diskusikan gagasan dengan kombinasi data terukur dan konteks dampak bagi pengguna.',
      'Berikan apresiasi atas kualitas analisis serta kejelasan cara mereka menyampaikannya.',
      'Sediakan informasi yang akurat sejak awal agar mereka percaya diri mempresentasikannya.',
      'Hindari mendorong presentasi atau komitmen publik tanpa waktu persiapan yang memadai.',
    ],
    blindSpots: [
      'Rentan merasa tertekan bila harus mengambil keputusan cepat tanpa validasi data dan penerimaan sosial.',
      'Terkadang terlalu memikirkan persepsi orang lain terhadap akurasi pekerjaannya.',
      'Cenderung memperlambat eksekusi demi memastikan seluruh argumen dan detail tampak sempurna.',
      'Perlu melatih keberanian merilis versi awal yang solid lalu menyempurnakannya secara iteratif.',
    ],
  },
};

export const GOOGLE_APPS_SCRIPT_CODE = `/**
 * Google Apps Script - Webhook Penerima Data DISC MMI FORM A (24 Kotak M/L)
 * Cara pasang:
 * 1. Buka Google Sheets -> Ekstensi -> Apps Script
 * 2. Tempel seluruh kode ini dan simpan proyek
 * 3. Klik Terapkan (Deploy) -> Deployment baru -> Jenis: Aplikasi Web
 * 4. Jalankan sebagai: Saya (Me) | Yang memiliki akses: Siapa saja (Anyone)
 * 5. Salin URL Web App (/exec) lalu tempel di panel Webhook aplikasi ini.
 */
function doPost(e) {
  try {
    var sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
    var data = JSON.parse(e.postData.contents);

    if (data.type === 'TEST_CONNECTION') {
      return ContentService
        .createTextOutput(JSON.stringify({ status: 'ok', message: 'Koneksi webhook aktif' }))
        .setMimeType(ContentService.MimeType.JSON);
    }

    if (sheet.getLastRow() === 0) {
      var headers = [
        'Timestamp', 'ID', 'Nama Lengkap', 'Jenis Kelamin', 'Jabatan / Divisi', 'Tanggal Asesmen',
        'MOST D', 'MOST I', 'MOST S', 'MOST C',
        'LEAST D', 'LEAST I', 'LEAST S', 'LEAST C',
        'CHANGE D', 'CHANGE I', 'CHANGE S', 'CHANGE C',
        'Profil Mask (G1)', 'Profil Core (G2)', 'Profil Mirror (G3)', 'Pola Klasik', 'Arketipe',
        'Rekomendasi Profesi', 'Rekomendasi Level Jabatan'
      ];
      for (var b = 1; b <= 24; b++) {
        headers.push('No' + b + '_M');
        headers.push('No' + b + '_L');
      }
      sheet.appendRow(headers);
    }

    var m = data.mostScores || {};
    var l = data.leastScores || {};
    var c = data.changeScores || {};
    var row = [
      data.timestamp || new Date().toISOString(),
      data.id || '',
      data.participantName || '',
      data.gender || '',
      data.roleDepartment || '',
      data.assessmentDate || '',
      m.D !== undefined ? m.D : '',
      m.I !== undefined ? m.I : '',
      m.S !== undefined ? m.S : '',
      m.C !== undefined ? m.C : '',
      l.D !== undefined ? l.D : '',
      l.I !== undefined ? l.I : '',
      l.S !== undefined ? l.S : '',
      l.C !== undefined ? l.C : '',
      c.D !== undefined ? c.D : '',
      c.I !== undefined ? c.I : '',
      c.S !== undefined ? c.S : '',
      c.C !== undefined ? c.C : '',
      data.publicProfileType || '',
      data.coreProfileType || '',
      data.profileType || '',
      data.classicalPattern || '',
      data.archetype || '',
      data.suitableProfessions || '',
      data.recommendedJobLevels || ''
    ];

    for (var i = 1; i <= 24; i++) {
      var ans = data.answers ? data.answers[i] : null;
      row.push(ans && ans.most !== null && ans.most !== undefined ? ans.most + 1 : '');
      row.push(ans && ans.least !== null && ans.least !== undefined ? ans.least + 1 : '');
    }

    sheet.appendRow(row);

    return ContentService
      .createTextOutput(JSON.stringify({ status: 'success', id: data.id }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService
      .createTextOutput(JSON.stringify({ status: 'error', message: err.toString() }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}`;
