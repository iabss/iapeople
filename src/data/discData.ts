import type { DiscDimension, DiscProfileInsight, DiscQuestion, ProfileCode } from '../types/disc';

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
    shortDesc: 'Berorientasi pada hasil, tegas mengambil keputusan, menyukai tantangan dan kendali atas target.',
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
    shortDesc: 'Antusias, komunikatif, persuasif, serta cepat membangun relasi dan energi positif dalam tim.',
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
    shortDesc: 'Sabar, konsisten, suportif, dapat diandalkan, dan menjaga keharmonisan ritme kerja tim.',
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
    shortDesc: 'Analitis, sistematis, teliti pada detail, dan mengutamakan standar kualitas serta akurasi data.',
    hex: '#4F46E5', // Indigo 600
    lightBg: 'bg-indigo-50/70',
    textClass: 'text-indigo-700',
    barClass: 'bg-indigo-600',
    borderClass: 'border-indigo-200',
  },
};

export const DIMENSION_ORDER: DiscDimension[] = ['D', 'I', 'S', 'C'];

export const LIKERT_SCALE = [
  { value: 1, label: 'Sangat Tidak Menggambarkan Saya', shortLabel: 'Sangat Tidak Sesuai' },
  { value: 2, label: 'Kurang Menggambarkan Saya', shortLabel: 'Kurang Sesuai' },
  { value: 3, label: 'Cukup Menggambarkan Saya', shortLabel: 'Cukup Sesuai' },
  { value: 4, label: 'Sangat Menggambarkan Saya', shortLabel: 'Sangat Sesuai' },
] as const;

// 32 pernyataan perilaku kerja seimbang (8 D, 8 I, 8 S, 8 C) dengan urutan diacak deterministik
export const DISC_QUESTIONS: DiscQuestion[] = [
  {
    id: 1,
    dimension: 'D',
    statement: 'Saya cepat mengambil keputusan tegas ketika tim menghadapi situasi mendesak atau jalan buntu.',
  },
  {
    id: 2,
    dimension: 'S',
    statement: 'Saya lebih nyaman bekerja dalam ritme yang stabil dengan alur kerja yang jelas dan terprediksi.',
  },
  {
    id: 3,
    dimension: 'I',
    statement: 'Saya mudah mencairkan suasana dan membangun keakraban dengan rekan kerja atau klien baru.',
  },
  {
    id: 4,
    dimension: 'C',
    statement: 'Saya selalu memeriksa ulang data, angka, dan detail dokumen sebelum menyerahkan hasil pekerjaan.',
  },
  {
    id: 5,
    dimension: 'I',
    statement: 'Saya antusias menyampaikan ide di depan umum dan mampu memotivasi orang lain agar bersemangat.',
  },
  {
    id: 6,
    dimension: 'D',
    statement: 'Saya tertantang oleh target yang ambisius dan terdorong untuk melampaui standar pencapaian.',
  },
  {
    id: 7,
    dimension: 'C',
    statement: 'Saya membutuhkan informasi yang lengkap dan bukti objektif sebelum menyetujui suatu rencana.',
  },
  {
    id: 8,
    dimension: 'S',
    statement: 'Saya bersedia mendengarkan keluh kesah rekan kerja dengan sabar tanpa langsung menghakimi.',
  },
  {
    id: 9,
    dimension: 'C',
    statement: 'Saya menyusun rencana kerja secara terstruktur, bertahap, dan mengikuti prosedur yang berlaku.',
  },
  {
    id: 10,
    dimension: 'D',
    statement: 'Saya terbiasa menyampaikan pendapat secara langsung ke inti persoalan tanpa bertele-tele.',
  },
  {
    id: 11,
    dimension: 'S',
    statement: 'Saya berusaha menjaga keharmonisan tim dan menghindari konflik terbuka yang tidak perlu.',
  },
  {
    id: 12,
    dimension: 'I',
    statement: 'Saya mendapatkan energi tambahan saat berdiskusi kelompok dan bertukar gagasan secara kolaboratif.',
  },
  {
    id: 13,
    dimension: 'S',
    statement: 'Saya konsisten menyelesaikan tugas rutin hingga tuntas meskipun memerlukan kesabaran tinggi.',
  },
  {
    id: 14,
    dimension: 'C',
    statement: 'Saya cepat menyadari ketidaksesuaian, kesalahan kecil, atau celah logika dalam suatu laporan.',
  },
  {
    id: 15,
    dimension: 'D',
    statement: 'Saya berani mengambil alih kendali proyek ketika belum ada pihak yang memimpin arah kerja.',
  },
  {
    id: 16,
    dimension: 'I',
    statement: 'Saya optimistis melihat peluang di balik masalah dan senang menyebarkan semangat positif.',
  },
  {
    id: 17,
    dimension: 'D',
    statement: 'Saya lebih memfokuskan perhatian pada hasil akhir yang konkret daripada proses administratif yang panjang.',
  },
  {
    id: 18,
    dimension: 'I',
    statement: 'Saya cenderung menggunakan pendekatan persuasif dan bercerita untuk meyakinkan pihak lain.',
  },
  {
    id: 19,
    dimension: 'C',
    statement: 'Saya menjaga standar kualitas kerja yang tinggi dan merasa tidak puas jika hasil masih kurang rapi.',
  },
  {
    id: 20,
    dimension: 'S',
    statement: 'Saya membutuhkan waktu adaptasi ketika terjadi perubahan mendadak pada kebijakan atau struktur kerja.',
  },
  {
    id: 21,
    dimension: 'I',
    statement: 'Saya senang memperluas jaringan relasi dan aktif menjaga komunikasi dengan berbagai divisi.',
  },
  {
    id: 22,
    dimension: 'C',
    statement: 'Saya mempertimbangkan potensi risiko secara cermat sebelum memutuskan langkah operasional baru.',
  },
  {
    id: 23,
    dimension: 'D',
    statement: 'Saya tetap tenang dan tegas menghadapi penolakan atau perdebatan sengit dalam rapat.',
  },
  {
    id: 24,
    dimension: 'S',
    statement: 'Rekan kerja mengenal saya sebagai pribadi yang loyal, dapat diandalkan, dan tidak mudah panik.',
  },
  {
    id: 25,
    dimension: 'C',
    statement: 'Saya lebih menyukai komunikasi tertulis yang terperinci dan terdokumentasi dengan rapi.',
  },
  {
    id: 26,
    dimension: 'S',
    statement: 'Saya lebih memilih bekerja sama secara suportif di belakang layar daripada bersaing secara agresif.',
  },
  {
    id: 27,
    dimension: 'D',
    statement: 'Saya tidak ragu mendorong perubahan cepat bila cara kerja lama terbukti tidak lagi efektif.',
  },
  {
    id: 28,
    dimension: 'I',
    statement: 'Saya spontan dalam mengekspresikan apresiasi dan merayakan keberhasilan bersama tim.',
  },
  {
    id: 29,
    dimension: 'S',
    statement: 'Saya menghargai kesepakatan bersama dan selalu mempertimbangkan dampak keputusan terhadap perasaan tim.',
  },
  {
    id: 30,
    dimension: 'D',
    statement: 'Saya memiliki dorongan kompetitif yang kuat untuk menjadi yang terdepan dalam pencapaian kinerja.',
  },
  {
    id: 31,
    dimension: 'I',
    statement: 'Saya cepat terinspirasi oleh gagasan kreatif dan senang mencoba pendekatan baru yang lebih segar.',
  },
  {
    id: 32,
    dimension: 'C',
    statement: 'Saya bersikap objektif dan memisahkan fakta terukur dari emosi pribadi saat mengevaluasi masalah.',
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
    archetype: 'Komandan Eksekutor',
    tagline: 'Tegas, berorientasi hasil, dan cepat mengambil keputusan strategis.',
    primary: 'D',
    overview:
      'Individu dengan profil D murni memiliki dorongan kuat untuk mencapai hasil nyata dalam waktu singkat. Mereka nyaman memegang kendali, menyukai tantangan berisiko terukur, dan mampu memecah kebuntuan secara lugas.',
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
    archetype: 'Inspirator Antusias',
    tagline: 'Komunikatif, optimistis, dan magnet energi kolaborasi tim.',
    primary: 'I',
    overview:
      'Individu dengan profil I murni unggul dalam membangun hubungan interpersonal, menyebarkan optimisme, dan menggerakkan orang lain melalui komunikasi yang hangat dan persuasif. Mereka berkembang pesat di lingkungan kerja yang dinamis dan kolaboratif.',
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
    archetype: 'Penjaga Kestabilan',
    tagline: 'Konsisten, suportif, setia pada proses, dan perekat harmoni tim.',
    primary: 'S',
    overview:
      'Individu dengan profil S murni adalah tulang punggung operasional yang tenang, sabar, dan dapat diandalkan. Mereka mengutamakan kerja sama yang tulus, konsistensi jangka panjang, serta lingkungan kerja yang saling menghormati.',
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
    archetype: 'Arsitek Presisi',
    tagline: 'Analitis, sistematis, objektif, dan penjaga standar mutu tinggi.',
    primary: 'C',
    overview:
      'Individu dengan profil C murni mengandalkan logika, akurasi data, dan kerangka sistematis dalam setiap pekerjaan. Mereka sangat menghargai kualitas, kepatuhan pada standar, serta keputusan yang dapat dipertanggungjawabkan secara objektif.',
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
    archetype: 'Penggerak Visioner',
    tagline: 'Berani memimpin perubahan sambil menginspirasi orang di sekitarnya.',
    primary: 'D',
    secondary: 'I',
    overview:
      'Kombinasi D dominan dan I kuat menghasilkan pemimpin yang dinamis, ambisius, dan karismatik. Mereka tidak hanya menetapkan target tinggi, tetapi juga mampu meyakinkan dan membakar semangat tim untuk bergerak cepat menuju visi besar.',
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
    archetype: 'Katalisator Persuasif',
    tagline: 'Enerjik, berpengaruh, dan gesit mengubah relasi menjadi hasil nyata.',
    primary: 'I',
    secondary: 'D',
    overview:
      'Profil ID memadukan daya tarik sosial yang tinggi dengan dorongan pencapaian yang kuat. Mereka sangat efektif memimpin proyek kolaboratif, pengembangan bisnis, atau kampanye yang menuntut kombinasi persuasi hangat dan eksekusi cepat.',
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
    archetype: 'Strategis Determinan',
    tagline: 'Tegas, berbasis data, dan menuntut keunggulan hasil serta ketepatan.',
    primary: 'D',
    secondary: 'C',
    overview:
      'Kombinasi D dan C melahirkan pemecah masalah yang sangat tajam, independen, dan berstandar tinggi. Mereka menggabungkan keberanian eksekusi cepat dengan ketajaman analisis kritis untuk mencapai hasil yang efektif dan presisi.',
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
    archetype: 'Analis Pengambil Keputusan',
    tagline: 'Objektif, rasional, tegas setelah data terverifikasi secara menyeluruh.',
    primary: 'C',
    secondary: 'D',
    overview:
      'Profil CD memprioritaskan ketepatan analisis sebagai landasan tindakan tegas. Mereka tidak gegabah mengambil risiko, namun begitu fakta dan perhitungan terbukti valid, mereka mampu mendorong implementasi dengan ketegasan tinggi.',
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
    archetype: 'Fasilitator Harmonis',
    tagline: 'Hangat, mudah didekati, dan piawai membangun tim yang solid.',
    primary: 'I',
    secondary: 'S',
    overview:
      'Individu IS menggabungkan kehangatan sosial I dengan kesabaran serta kepedulian S. Mereka sangat unggul dalam membangun kepercayaan jangka panjang, melayani pelanggan, dan menciptakan budaya kerja yang inklusif dan saling mendukung.',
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
    archetype: 'Pendukung Kolaboratif',
    tagline: 'Sabar, ramah, setia mendampingi tim dengan energi positif yang menenangkan.',
    primary: 'S',
    secondary: 'I',
    overview:
      'Profil SI adalah pribadi yang tenang sekaligus hangat. Mereka memadukan keandalan kerja yang konsisten dengan kemampuan menjalin hubungan akrab, menjadikan mereka mitra kerja yang sangat dipercaya dan menenangkan dalam proyek tim.',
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
    archetype: 'Penjaga Kualitas Andal',
    tagline: 'Tenang, cermat, konsisten mengikuti prosedur, dan teliti pada setiap detail.',
    primary: 'S',
    secondary: 'C',
    overview:
      'Kombinasi S dan C menghasilkan profesional yang sangat teratur, sabar, dan dapat diandalkan dalam menjaga stabilitas sekaligus akurasi. Mereka unggul dalam pekerjaan yang menuntut ketelitian berkelanjutan, dokumentasi rapi, dan minim kesalahan.',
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
    archetype: 'Spesialis Sistematis',
    tagline: 'Teliti, terencana, sabar menyempurnakan sistem hingga mencapai presisi.',
    primary: 'C',
    secondary: 'S',
    overview:
      'Profil CS menggabungkan standar ketelitian tinggi C dengan ketekunan stabil S. Mereka adalah ahli di bidangnya yang bekerja secara metodis, tenang, dan bertanggung jawab penuh terhadap keakuratan setiap keluaran kerja.',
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
    archetype: 'Eksekutor Tangguh',
    tagline: 'Fokus pada hasil sekaligus tekun menuntaskan pekerjaan hingga selesai.',
    primary: 'D',
    secondary: 'S',
    overview:
      'Profil DS memadukan dorongan hasil tegas dari D dengan daya tahan dan ketekunan S. Mereka adalah pelaksana yang kuat—mampu menentukan arah secara tegas, lalu bekerja secara konsisten dan pantang menyerah sampai target benar-benar tercapai.',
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
    archetype: 'Koordinator Determinan',
    tagline: 'Tenang di permukaan, namun teguh dan gigih mencapai sasaran penting.',
    primary: 'S',
    secondary: 'D',
    overview:
      'Profil SD memadukan kestabilan dan kesabaran S dengan keteguhan tekad D. Mereka cenderung tenang dan kooperatif dalam keseharian, tetapi memiliki ketegasan prinsip yang kuat ketika menghadapi target penting atau melindungi kepentingan tim.',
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
    archetype: 'Inovator Terstruktur',
    tagline: 'Kreatif dan komunikatif, sekaligus peka terhadap kualitas dan kerapian hasil.',
    primary: 'I',
    secondary: 'C',
    overview:
      'Kombinasi unik I dan C menghadirkan pribadi yang mampu menjembatani kreativitas manusiawi dengan ketajaman analisis. Mereka suka menghasilkan ide segar yang menarik, namun tetap peduli agar gagasan tersebut terukur, rapi, dan dapat dipertanggungjawabkan.',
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
    archetype: 'Komunikator Analitis',
    tagline: 'Tajam dalam data dan standar mutu, serta mampu menjelaskannya secara persuasif.',
    primary: 'C',
    secondary: 'I',
    overview:
      'Profil CI memadukan ketelitian dan analisis mendalam C dengan keahlian komunikasi I. Mereka unggul dalam peran konsultasi, edukasi, riset strategis, atau presentasi teknis karena mampu menyampaikan temuan akurat dengan bahasa yang jernih dan meyakinkan.',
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
 * Google Apps Script - Webhook Penerima Data DISC Behavioral Assessment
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

    // Abaikan ping uji koneksi dari penulisan baris data
    if (data.type === 'TEST_CONNECTION') {
      return ContentService
        .createTextOutput(JSON.stringify({ status: 'ok', message: 'Koneksi webhook aktif' }))
        .setMimeType(ContentService.MimeType.JSON);
    }

    // Buat header otomatis jika sheet masih kosong
    if (sheet.getLastRow() === 0) {
      var headers = [
        'Timestamp', 'ID', 'Nama Lengkap', 'Jabatan / Divisi', 'Tanggal Asesmen',
        'Skor D', 'Skor I', 'Skor S', 'Skor C', 'Tipe Profil', 'Arketipe'
      ];
      for (var q = 1; q <= 32; q++) {
        headers.push('Q' + q);
      }
      sheet.appendRow(headers);
    }

    var row = [
      data.timestamp || new Date().toISOString(),
      data.id || '',
      data.participantName || '',
      data.roleDepartment || '',
      data.assessmentDate || '',
      data.scores ? data.scores.D : '',
      data.scores ? data.scores.I : '',
      data.scores ? data.scores.S : '',
      data.scores ? data.scores.C : '',
      data.profileType || '',
      data.archetype || ''
    ];

    for (var i = 1; i <= 32; i++) {
      row.push(data.answers ? (data.answers[i] || '') : '');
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
