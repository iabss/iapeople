import type { PeopleStrengthProfile, ProfileCode } from '../types/disc';

// Peta Kelebihan terhadap People (Kekuatan Interpersonal, Peran Tim & Gaya Kepemimpinan) untuk 16 Profil DISC
export const PEOPLE_STRENGTH_PROFILES: Record<ProfileCode, PeopleStrengthProfile> = {
  D: {
    headline: 'Pengarah Tegas yang Mendorong Kemandirian & Akuntabilitas Tim',
    teamRole: 'Driver & Pengambil Keputusan Utama',
    leadershipStyle: 'Kepemimpinan Direktif & Berorientasi Target',
    peopleStrengths: [
      'Memberikan kejelasan arah, prioritas, dan target nyata sehingga tim tidak bingung di tengah situasi krisis atau ketidakpastian.',
      'Berani membela kepentingan tim di level manajemen dan menyingkirkan hambatan birokrasi agar anggota tim dapat bergerak cepat.',
      'Mendorong orang lain keluar dari zona nyaman, membangun rasa percaya diri, serta menumbuhkan budaya akuntabilitas tinggi.',
      'Menyampaikan ekspektasi dan umpan balik secara jujur, lugas, dan transparan tanpa agenda tersembunyi.',
    ],
    idealEnvironment:
      'Tim yang mandiri, kompeten, cepat tanggap, serta menghargai komunikasi langsung tanpa basa-basi.',
    motivationDrivers: [
      'Otonomi penuh dalam memimpin target menantang',
      'Penghargaan atas hasil nyata dan kecepatan eksekusi',
      'Rekan tim yang responsif, profesional, dan berorientasi solusi',
    ],
  },
  I: {
    headline: 'Pembangun Relasi Hangat & Magnet Semangat Kolaborasi Tim',
    teamRole: 'Connector, Motivator & Pembangkit Energi',
    leadershipStyle: 'Kepemimpinan Inspiratif & Partisipatif',
    peopleStrengths: [
      'Cepat mencairkan suasana, membangun kedekatan tulus lintas divisi, dan membuat anggota baru langsung merasa diterima.',
      'Piawai membangkitkan semangat serta optimisme tim ketika menghadapi kelelahan, perubahan, atau target berat.',
      'Menjadi jembatan komunikasi yang persuasif antara tim internal, klien, mitra bisnis, maupun manajemen puncak.',
      'Aktif memberikan apresiasi terbuka yang membuat kontribusi setiap orang terasa dihargai dan terlihat.',
    ],
    idealEnvironment:
      'Lingkungan kerja kolaboratif, terbuka terhadap ide kreatif, penuh interaksi sosial, dan merayakan pencapaian bersama.',
    motivationDrivers: [
      'Pengakuan sosial dan apresiasi atas kontribusi interpersonal',
      'Kebebasan berkolaborasi dan bertukar gagasan lintas tim',
      'Suasana kerja yang ramah, dinamis, dan saling menyemangati',
    ],
  },
  S: {
    headline: 'Perekat Harmoni, Pendengar Empatik & Penopang Setia Tim',
    teamRole: 'Anchor, Pendukung & Penjaga Keharmonisan',
    leadershipStyle: 'Kepemimpinan Suportif & Melayani (Servant Leadership)',
    peopleStrengths: [
      'Menjadi pendengar aktif yang sabar dan tulus sehingga rekan kerja merasa aman menyampaikan kendala maupun ide tanpa takut dihakimi.',
      'Menjaga kekompakan, kestabilan emosi, serta rasa saling percaya di dalam tim secara konsisten dalam jangka panjang.',
      'Siap membantu rekan kerja yang sedang kewalahan secara nyata tanpa mengharapkan sorotan atau pujian berlebihan.',
      'Efektif meredakan gesekan interpersonal melalui pendekatan yang tenang, adil, dan penuh empati.',
    ],
    idealEnvironment:
      'Tim yang saling menghormati, kompak, memiliki pembagian peran jelas, dan mengutamakan kerja sama tulus.',
    motivationDrivers: [
      'Kepercayaan jangka panjang dan keharmonisan hubungan tim',
      'Rasa aman psikologis serta apresiasi tulus atas loyalitas',
      'Kejelasan arah perubahan dengan komunikasi yang santun',
    ],
  },
  C: {
    headline: 'Penjaga Objektivitas, Keadilan Standar & Mentor Ketelitian Tim',
    teamRole: 'Quality Guardian & Penasihat Analitis',
    leadershipStyle: 'Kepemimpinan Berbasis Standar, Data & Keteladanan Mutu',
    peopleStrengths: [
      'Memperlakukan setiap orang secara objektif dan adil berdasarkan fakta kinerja, bukan favoritisme atau tekanan emosional.',
      'Melindungi tim dan organisasi dari kesalahan fatal melalui pemeriksaan detail, panduan kerja jelas, dan mitigasi risiko dini.',
      'Mampu membimbing rekan kerja memahami prosedur, logika teknis, dan standar kualitas secara terstruktur dan sabar.',
      'Menjaga kerahasiaan, integritas informasi, serta konsistensi komitmen sehingga sangat dipercaya dalam urusan sensitif.',
    ],
    idealEnvironment:
      'Tim yang menghargai profesionalisme, kejelasan standar mutu, diskusi berbasis data, dan saling menghormati ruang fokus.',
    motivationDrivers: [
      'Kepercayaan atas keahlian teknis dan integritas analisisnya',
      'Ekspektasi kerja yang jelas, logis, dan terukur',
      'Rekan kerja yang disiplin memenuhi standar kualitas bersama',
    ],
  },
  DI: {
    headline: 'Pemimpin Karismatik yang Menyatukan Visi, Energi & Aksi Cepat',
    teamRole: 'Visionary Mobilizer & Penggerak Perubahan',
    leadershipStyle: 'Kepemimpinan Transformasional & Karismatik',
    peopleStrengths: [
      'Mampu menjual visi besar sekaligus membakar semangat tim agar bergerak cepat dan percaya diri menghadapi tantangan baru.',
      'Cepat menggalang dukungan lintas fungsi maupun eksternal melalui perpaduan ketegasan target dan pesona komunikasi.',
      'Memberdayakan talenta potensial dengan tantangan nyata agar cepat berkembang menjadi pemimpin berikutnya.',
      'Tangkas membalikkan suasana pesimistis tim menjadi energi positif yang fokus pada peluang dan solusi.',
    ],
    idealEnvironment:
      'Tim yang ambisius, dinamis, terbuka pada inovasi, serta memiliki ritme eksekusi cepat dan kolaboratif.',
    motivationDrivers: [
      'Ruang memimpin inisiatif strategis berdampak luas',
      'Pengakuan atas keberhasilan tim meraih terobosan besar',
      'Kolaborasi bersama orang-orang berenergi tinggi dan progresif',
    ],
  },
  ID: {
    headline: 'Katalisator Persuasif yang Menghidupkan Jaringan & Semangat Tim',
    teamRole: 'Influencer, Negosiator & Penggerak Kemitraan',
    leadershipStyle: 'Kepemimpinan Persuasif & Berorientasi Peluang',
    peopleStrengths: [
      'Sangat piawai membangun kepercayaan cepat dengan berbagai karakter orang sekaligus mengarahkan diskusi menuju kesepakatan konkret.',
      'Mampu memotivasi tim lewat pendekatan personal yang hangat namun tetap menjaga momentum pencapaian target.',
      'Aktif membuka jejaring kerja sama lintas unit, klien, maupun vendor yang menguntungkan pertumbuhan tim.',
      'Menciptakan suasana kerja yang hidup, optimistis, dan mendorong orang lain berani mengemukakan terobosan kreatif.',
    ],
    idealEnvironment:
      'Lingkungan kerja progresif, komunikatif, memberi ruang negosiasi dan kreativitas, serta menghargai inisiatif.',
    motivationDrivers: [
      'Pengaruh positif dalam meyakinkan dan menggerakkan orang lain',
      'Target menantang yang disertai kebebasan berinteraksi',
      'Apresiasi terbuka dan peluang memperluas jejaring strategis',
    ],
  },
  DC: {
    headline: 'Mentor Strategis yang Mengangkat Standar Kompetensi & Kinerja Tim',
    teamRole: 'Strategic Architect & Problem Solver Utama',
    leadershipStyle: 'Kepemimpinan Meritokratis & Berbasis Keunggulan',
    peopleStrengths: [
      'Mendorong tim berpikir tajam, terstruktur, dan kritis sehingga kualitas keputusan serta kompetensi anggota meningkat pesat.',
      'Memberikan arahan strategis yang sangat jelas antara sasaran bisnis, logika eksekusi, dan tolok ukur keberhasilan.',
      'Objektif menilai kinerja orang berdasarkan kapabilitas dan hasil nyata tanpa bias politik kantor.',
      'Tegas melindungi integritas sistem kerja sehingga tim bekerja lebih efisien dan tidak terjebak pekerjaan sia-sia.',
    ],
    idealEnvironment:
      'Tim berkinerja tinggi yang rasional, menghargai kompetensi nyata, serta terbuka terhadap evaluasi objektif.',
    motivationDrivers: [
      'Tantangan pemecahan masalah kompleks bernilai strategis',
      'Otonomi merancang sistem kerja yang efisien dan unggul',
      'Bekerja bersama rekan yang cakap, jujur, dan berbasis data',
    ],
  },
  CD: {
    headline: 'Penasihat Objektif yang Tegas Menjaga Integritas & Kejelasan Tim',
    teamRole: 'Objective Advisor & Penjaga Tata Kelola',
    leadershipStyle: 'Kepemimpinan Analitis & Tegas Berbasis Fakta',
    peopleStrengths: [
      'Memberikan perspektif jernih, rasional, dan bebas emosi ketika tim menghadapi dilema keputusan berisiko tinggi.',
      'Tegas mempertahankan aturan yang adil sehingga setiap anggota tim terlindungi dari ketidakpastian maupun kesalahan prosedur.',
      'Membantu rekan kerja menyusun argumen, rencana mitigasi risiko, dan standar kerja yang solid dan dapat dipertanggungjawabkan.',
      'Menjadi figur kredibel yang dihormati karena ketepatan analisis sekaligus konsistensi dalam memegang komitmen.',
    ],
    idealEnvironment:
      'Lingkungan kerja profesional, terstruktur, menghormati analisis mendalam, serta mengutamakan akuntabilitas fakta.',
    motivationDrivers: [
      'Kepercayaan terhadap ketajaman analisis dan objektivitasnya',
      'Wewenang memastikan kepatuhan mutu dan efisiensi sistem',
      'Komunikasi yang jernih, terencana, dan saling menghargai',
    ],
  },
  IS: {
    headline: 'Fasilitator Empatik yang Membangun Rasa Aman & Loyalitas Tim',
    teamRole: 'People Champion, Mentor & Pembangun Budaya',
    leadershipStyle: 'Kepemimpinan Humanis & Kolaboratif',
    peopleStrengths: [
      'Sangat peka membaca perasaan, kebutuhan, dan dinamika personal anggota tim sehingga cepat mencegah konflik tersembunyi.',
      'Menciptakan iklim kerja yang hangat, inklusif, dan penuh empati sehingga retensi serta keterlibatan tim tetap tinggi.',
      'Piawai mendampingi, melatih, dan membangkitkan kepercayaan diri rekan kerja yang sedang beradaptasi atau tertekan.',
      'Menjadi penghubung sosial yang tulus antara tim operasional, manajemen, maupun pelanggan untuk menjaga relasi jangka panjang.',
    ],
    idealEnvironment:
      'Budaya kerja kekeluargaan yang sehat, kolaboratif, komunikatif, dan menempatkan kesejahteraan manusia sebagai prioritas.',
    motivationDrivers: [
      'Melihat orang lain bertumbuh, nyaman, dan merasa dihargai',
      'Hubungan kerja yang tulus, suportif, dan bebas intrik',
      'Pengakuan atas perannya membangun kekompakan dan layanan prima',
    ],
  },
  SI: {
    headline: 'Pendamping Andal yang Menenangkan Tim dengan Kehangatan Tulus',
    teamRole: 'Trusted Partner & Mediator Harmoni',
    leadershipStyle: 'Kepemimpinan Kooperatif & Pendampingan Persuasif',
    peopleStrengths: [
      'Membangun kepercayaan mendalam secara alami karena konsistensi sikap ramah, sabar, dan selalu menepati janji.',
      'Sangat sabar membimbing karyawan baru maupun rekan lintas divisi hingga benar-benar memahami alur kerja tanpa tekanan.',
      'Mampu menjadi penengah diplomatis yang mendengarkan semua pihak secara adil saat terjadi perbedaan pendapat.',
      'Menjaga kesinambungan relasi baik dengan klien, vendor, dan rekan internal sehingga kerja sama berjalan mulus.',
    ],
    idealEnvironment:
      'Tim yang stabil, saling mendukung, menghargai kerja sama jangka panjang, dan berkomunikasi dengan santun.',
    motivationDrivers: [
      'Kepercayaan dan penghargaan atas kesetiaan mendukung tim',
      'Suasana kolaborasi yang damai, akrab, dan saling membantu',
      'Keterlibatan sejak awal dalam rencana kerja bersama',
    ],
  },
  SC: {
    headline: 'Penopang Teliti yang Memberi Rasa Tenang & Kepastian bagi Tim',
    teamRole: 'Reliable Specialist & Penjaga Konsistensi',
    leadershipStyle: 'Kepemimpinan Terstruktur, Tenang & Suportif',
    peopleStrengths: [
      'Memberikan rasa aman kepada rekan dan atasan karena setiap pekerjaan yang dipercayakan selalu selesai rapi, akurat, dan tepat waktu.',
      'Menyusun dokumentasi, SOP, dan pencatatan sistematis yang memudahkan seluruh anggota tim bekerja tanpa kebingungan.',
      'Tetap tenang, sabar, dan tidak reaktif saat rekan lain panik menghadapi tenggat atau audit mendadak.',
      'Setia mendukung keberhasilan tim di balik layar serta teliti mengantisipasi celah kesalahan sebelum merugikan tim.',
    ],
    idealEnvironment:
      'Tim yang tertib, konsisten, menghargai ketelitian, dan memberi kejelasan panduan serta waktu adaptasi yang wajar.',
    motivationDrivers: [
      'Kejelasan peran, prosedur kerja, dan ekspektasi mutu',
      'Lingkungan stabil yang menghargai dedikasi dan ketelitian',
      'Kepercayaan jangka panjang sebagai tumpuan keakuratan tim',
    ],
  },
  CS: {
    headline: 'Rujukan Keahlian yang Sabar Menjaga Presisi & Keandalan Tim',
    teamRole: 'Subject Matter Expert & Pendamping Teknis',
    leadershipStyle: 'Kepemimpinan Metodis, Adil & Berbasis Kualitas',
    peopleStrengths: [
      'Menjadi narasumber tepercaya bagi rekan kerja yang membutuhkan panduan teknis akurat, terstruktur, dan dapat diandalkan.',
      'Membantu tim bekerja lebih tenang dan terencana karena risiko, jadwal, serta detail data telah dipetakan secara rapi.',
      'Menjaga hubungan kerja yang santun, objektif, dan profesional tanpa drama atau emosi berlebihan.',
      'Tekun mendampingi penyempurnaan proses kerja tim hingga standar kepatuhan dan akurasi benar-benar tercapai.',
    ],
    idealEnvironment:
      'Tim profesional yang menghargai kualitas tinggi, perencanaan matang, stabilitas ritme kerja, dan diskusi tenang berbasis bukti.',
    motivationDrivers: [
      'Kesempatan menghasilkan karya presisi dan minim kesalahan',
      'Penghargaan atas keahlian teknis serta ketekunan kerja',
      'Stabilitas peran dan waktu persiapan yang memadai',
    ],
  },
  DS: {
    headline: 'Pelindung Tim yang Membumi, Tegas & Konsisten Menuntaskan Misi',
    teamRole: 'Execution Leader & Penjaga Ketuntasan Tim',
    leadershipStyle: 'Kepemimpinan Praktis, Protektif & Lead-by-Example',
    peopleStrengths: [
      'Memimpin lewat teladan kerja nyata di lapangan—tidak hanya memberi perintah, tetapi ikut memastikan hambatan tim terselesaikan.',
      'Sangat protektif dan loyal terhadap timnya, siap berdiri di garis depan saat tim menghadapi tekanan operasional berat.',
      'Menghadirkan perpaduan langka antara ketegasan menjaga target dan ketenangan menjaga ritme kerja jangka panjang.',
      'Membantu tim tetap fokus pada langkah konkret yang realistis daripada terseret wacana berlarut-larut.',
    ],
    idealEnvironment:
      'Tim operasional yang solid, menghargai kerja nyata, konsisten pada komitmen, dan saling menjaga loyalitas.',
    motivationDrivers: [
      'Kepercayaan penuh untuk mengeksekusi proyek sampai tuntas',
      'Rekan tim yang jujur, tangguh, dan konsisten pada hasil',
      'Pengakuan atas kontribusi nyata dan daya tahan tim',
    ],
  },
  SD: {
    headline: 'Koordinator Tenang yang Menyeimbangkan Harmoni & Keteguhan Target',
    teamRole: 'Steady Coordinator & Penjaga Stabilitas Target',
    leadershipStyle: 'Kepemimpinan Tenang, Konsisten & Teguh Prinsip',
    peopleStrengths: [
      'Mampu mengarahkan tim mencapai target sulit dengan pendekatan tenang dan penuh hormat sehingga tidak memicu resistensi.',
      'Menyeimbangkan empati terhadap kapasitas anggota tim dengan keteguhan menjaga standar komitmen kerja.',
      'Menjadi sosok yang menenangkan sekaligus tegas saat tim harus menyelesaikan sengketa operasional atau tenggat kritis.',
      'Menumbuhkan rasa percaya karena sikapnya yang konsisten, adil, dan tidak mudah panik di bawah tekanan.',
    ],
    idealEnvironment:
      'Tim yang menghargai stabilitas, kejelasan sasaran bertahap, saling menghormati, dan konsistensi eksekusi.',
    motivationDrivers: [
      'Sasaran jelas yang dapat dicapai melalui langkah terukur',
      'Hubungan kerja harmonis yang tetap berorientasi tuntas',
      'Penghargaan atas ketekunan dan stabilitas kepemimpinannya',
    ],
  },
  IC: {
    headline: 'Jembatan Kreatif-Analitis yang Menginspirasi Kualitas Tinggi',
    teamRole: 'Creative Communicator & Quality Strategist',
    leadershipStyle: 'Kepemimpinan Visioner-Kreatif yang Peduli Mutu',
    peopleStrengths: [
      'Luwes menjembatani komunikasi antara tim kreatif/bisnis dengan tim teknis/analitis karena memahami bahasa kedua sisi.',
      'Mampu mempresentasikan ide dan temuan data rumit secara menarik, meyakinkan, dan mudah dicerna oleh berbagai audiens.',
      'Mendorong tim menghasilkan inovasi yang tidak hanya memikat secara visual/konsep, tetapi juga rapi dan bermutu tinggi.',
      'Memberikan masukan perbaikan secara ramah, diplomatis, dan konstruktif sehingga mudah diterima rekan kerja.',
    ],
    idealEnvironment:
      'Tim lintas fungsi yang inovatif, komunikatif, sekaligus menjunjung tinggi kualitas hasil dan reputasi profesional.',
    motivationDrivers: [
      'Apresiasi atas gagasan orisinal yang terukur dan berkualitas',
      'Kesempatan tampil mempresentasikan solusi kepada pemangku kepentingan',
      'Kolaborasi kreatif dengan standar profesional yang jelas',
    ],
  },
  CI: {
    headline: 'Komunikator Kredibel yang Meyakinkan Orang Melalui Fakta & Diplomasi',
    teamRole: 'Consultative Advisor & Penghubung Stakeholder',
    leadershipStyle: 'Kepemimpinan Konsultatif & Berbasis Kredibilitas',
    peopleStrengths: [
      'Membangun kepercayaan kuat dengan klien, auditor, maupun manajemen lewat penjelasan berbasis data yang jernih dan santun.',
      'Mampu menerjemahkan aturan, angka keuangan, atau analisis risiko rumit menjadi rekomendasi praktis yang dipahami tim non-teknis.',
      'Menyampaikan kritik atau koreksi standar secara diplomatis sehingga orang lain terdorong memperbaiki mutu tanpa merasa diserang.',
      'Peka terhadap kebutuhan pemangku kepentingan sekaligus disiplin memastikan setiap janji tim didukung data valid.',
    ],
    idealEnvironment:
      'Tim konsultatif dan profesional yang menghargai persiapan matang, kejelasan data, serta komunikasi yang elegan.',
    motivationDrivers: [
      'Kepercayaan sebagai konsultan/penasihat yang kredibel',
      'Kesempatan menyampaikan gagasan terstruktur secara persuasif',
      'Apresiasi atas ketepatan analisis sekaligus kecakapan diplomasi',
    ],
  },
};
