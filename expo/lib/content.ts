export interface Doa {
  id: string;
  title: string;
  when: string;
  arabic: string;
  latin: string;
  meaning: string;
}

export const DOA: Doa[] = [
  {
    id: "safar",
    title: "Doa naik kendaraan",
    when: "Saat berangkat dari rumah atau naik pesawat",
    arabic: "سُبْحَانَ الَّذِي سَخَّرَ لَنَا هَذَا وَمَا كُنَّا لَهُ مُقْرِنِينَ وَإِنَّا إِلَى رَبِّنَا لَمُنْقَلِبُونَ",
    latin: "Subhânalladzî sakhkhara lanâ hâdzâ wa mâ kunnâ lahû muqrinîn, wa innâ ilâ rabbinâ lamunqalibûn.",
    meaning: "Mahasuci Allah yang telah menundukkan ini bagi kami, padahal kami tidak mampu menguasainya, dan kepada Tuhan kamilah kami kembali.",
  },
  {
    id: "niat",
    title: "Niat umrah",
    when: "Di miqat, setelah mengenakan ihram",
    arabic: "لَبَّيْكَ اللَّهُمَّ عُمْرَةً",
    latin: "Labbaika Allâhumma ‘umratan.",
    meaning: "Aku penuhi panggilan-Mu ya Allah untuk berumrah.",
  },
  {
    id: "talbiyah",
    title: "Talbiyah",
    when: "Sejak ihram sampai memulai thawaf",
    arabic: "لَبَّيْكَ اللَّهُمَّ لَبَّيْكَ، لَبَّيْكَ لَا شَرِيكَ لَكَ لَبَّيْكَ، إِنَّ الْحَمْدَ وَالنِّعْمَةَ لَكَ وَالْمُلْكَ، لَا شَرِيكَ لَكَ",
    latin: "Labbaik Allâhumma labbaik, labbaika lâ syarîka laka labbaik, innal hamda wan ni‘mata laka wal mulk, lâ syarîka lak.",
    meaning: "Aku penuhi panggilan-Mu ya Allah. Tiada sekutu bagi-Mu. Segala puji, nikmat dan kerajaan adalah milik-Mu, tiada sekutu bagi-Mu.",
  },
  {
    id: "masjid",
    title: "Doa masuk masjid",
    when: "Saat memasuki Masjidil Haram atau Masjid Nabawi",
    arabic: "اللَّهُمَّ افْتَحْ لِي أَبْوَابَ رَحْمَتِكَ",
    latin: "Allâhummaftah lî abwâba rahmatik.",
    meaning: "Ya Allah, bukakanlah untukku pintu-pintu rahmat-Mu.",
  },
  {
    id: "rukun",
    title: "Doa di antara Rukun Yamani dan Hajar Aswad",
    when: "Di setiap putaran thawaf",
    arabic: "رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ",
    latin: "Rabbanâ âtinâ fid-dunyâ hasanah, wa fil-âkhirati hasanah, wa qinâ ‘adzâban-nâr.",
    meaning: "Ya Tuhan kami, berilah kami kebaikan di dunia dan kebaikan di akhirat, dan lindungilah kami dari azab neraka.",
  },
  {
    id: "shafa",
    title: "Bacaan saat naik Bukit Shafa",
    when: "Memulai sa’i",
    arabic: "إِنَّ الصَّفَا وَالْمَرْوَةَ مِنْ شَعَائِرِ اللَّهِ",
    latin: "Innash-shafâ wal-marwata min sya‘â’irillâh.",
    meaning: "Sesungguhnya Shafa dan Marwah termasuk syiar-syiar Allah.",
  },
  {
    id: "zamzam",
    title: "Doa minum air zamzam",
    when: "Setelah thawaf",
    arabic: "اللَّهُمَّ إِنِّي أَسْأَلُكَ عِلْمًا نَافِعًا وَرِزْقًا وَاسِعًا وَشِفَاءً مِنْ كُلِّ دَاءٍ",
    latin: "Allâhumma innî as’aluka ‘ilman nâfi‘an, wa rizqan wâsi‘an, wa syifâ’an min kulli dâ’.",
    meaning: "Ya Allah, aku memohon kepada-Mu ilmu yang bermanfaat, rezeki yang luas, dan kesembuhan dari segala penyakit.",
  },
];

export interface Dzikir {
  id: string;
  title: string;
  arabic: string;
  latin: string;
  target: number;
}

export const DZIKIR: Dzikir[] = [
  { id: "tasbih", title: "Tasbih", arabic: "سُبْحَانَ اللَّهِ", latin: "Subhânallâh", target: 33 },
  { id: "tahmid", title: "Tahmid", arabic: "الْحَمْدُ لِلَّهِ", latin: "Alhamdulillâh", target: 33 },
  { id: "takbir", title: "Takbir", arabic: "اللَّهُ أَكْبَرُ", latin: "Allâhu akbar", target: 33 },
  { id: "tahlil", title: "Tahlil", arabic: "لَا إِلَهَ إِلَّا اللَّهُ", latin: "Lâ ilâha illallâh", target: 100 },
  { id: "istighfar", title: "Istighfar", arabic: "أَسْتَغْفِرُ اللَّهَ", latin: "Astaghfirullâh", target: 100 },
  { id: "shalawat", title: "Shalawat", arabic: "اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ", latin: "Allâhumma shalli ‘alâ Muhammad", target: 100 },
];

export interface ManasikStep {
  title: string;
  place: string;
  detail: string[];
}

export const MANASIK: ManasikStep[] = [
  {
    title: "Ihram dan niat",
    place: "Miqat",
    detail: [
      "Mandi, memakai wewangian di badan, lalu mengenakan pakaian ihram.",
      "Berniat umrah dengan mengucap “Labbaika Allâhumma ‘umratan”.",
      "Sejak niat, berlaku larangan ihram sampai tahallul.",
    ],
  },
  {
    title: "Talbiyah",
    place: "Perjalanan menuju Makkah",
    detail: ["Memperbanyak talbiyah sepanjang perjalanan.", "Talbiyah berhenti ketika hendak memulai thawaf."],
  },
  {
    title: "Thawaf",
    place: "Masjidil Haram",
    detail: [
      "Mengelilingi Ka’bah tujuh putaran, dimulai dan diakhiri sejajar Hajar Aswad, Ka’bah di sebelah kiri.",
      "Dalam keadaan suci dari hadas.",
      "Di antara Rukun Yamani dan Hajar Aswad membaca “Rabbanâ âtinâ fid-dunyâ hasanah…”.",
    ],
  },
  {
    title: "Shalat dua rakaat",
    place: "Di belakang Maqam Ibrahim",
    detail: ["Shalat sunnah thawaf dua rakaat, bila padat boleh di tempat lain di dalam masjid.", "Lalu minum air zamzam dan berdoa."],
  },
  {
    title: "Sa’i",
    place: "Shafa dan Marwah",
    detail: [
      "Berjalan tujuh kali antara Shafa dan Marwah, dimulai dari Shafa dan berakhir di Marwah.",
      "Laki-laki berlari kecil di antara dua tanda lampu hijau.",
    ],
  },
  {
    title: "Tahallul",
    place: "Marwah",
    detail: ["Mencukur atau memendekkan rambut.", "Dengan tahallul, rangkaian umrah selesai dan larangan ihram berakhir."],
  },
];
