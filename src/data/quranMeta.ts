import type { HizbMeta, JuzMeta, Reciter, SurahMeta } from '../types/quran';

export const TOTAL_MUSHAF_PAGES = 604;
export const KHATM_DUA_PAGE = 605;
export const MAX_READER_PAGE = KHATM_DUA_PAGE;

export const RECITERS: Reciter[] = [
  {
    id: 'ar.yasserdosari',
    name: 'ياسر الدوسري',
    style: 'مرتل',
    bitrate: 64,
    mp3BaseUrl: 'https://cdn.mp3quran.net/audio/yasser-dosari/r1',
  },
  {
    id: 'ar.alafasy',
    name: 'مشاري راشد العفاسي',
    style: 'مرتل',
    bitrate: 64,
    mp3BaseUrl: 'https://cdn.mp3quran.net/audio/mishary-alafasy/r1',
  },
  {
    id: 'ar.husary',
    name: 'محمود خليل الحصري',
    style: 'مرتل',
    bitrate: 64,
    mp3BaseUrl: 'https://cdn.mp3quran.net/audio/mahmoud-husary/r1',
  },
  {
    id: 'ar.minshawi',
    name: 'محمد صديق المنشاوي',
    style: 'مرتل',
    bitrate: 64,
    mp3BaseUrl: 'https://cdn.mp3quran.net/audio/muhammad-minshawi/r1',
  },
  {
    id: 'ar.abdulbasitmurattal',
    name: 'عبد الباسط عبد الصمد',
    style: 'مرتل',
    bitrate: 64,
    mp3BaseUrl: 'https://cdn.mp3quran.net/audio/abdulbasit-abdulsamad/r3',
  },
  {
    id: 'ar.mahermuaiqly',
    name: 'ماهر المعيقلي',
    style: 'مرتل',
    bitrate: 64,
    mp3BaseUrl: 'https://cdn.mp3quran.net/audio/maher-muaiqly/r1',
  },
  {
    id: 'ar.sudais',
    name: 'عبد الرحمن السديس',
    style: 'مرتل',
    bitrate: 64,
    mp3BaseUrl: 'https://cdn.mp3quran.net/audio/abdulrahman-sudais/r1',
  },
  {
    id: 'ar.hudhaify',
    name: 'علي بن عبد الرحمن الحذيفي',
    style: 'مرتل',
    bitrate: 64,
    mp3BaseUrl: 'https://cdn.mp3quran.net/audio/ali-hudhaifi/r1',
  },
  {
    id: 'ar.khalidaljalil',
    name: 'خالد الجليل',
    style: 'مرتل',
    bitrate: 128,
    mp3BaseUrl: 'https://cdn.mp3quran.net/audio/khalid-jalil/r1',
  },
];

/** Complete 114 Surahs with standard Madani Mushaf (604-page) starting pages */
export const SURAHS_META: SurahMeta[] = [
  { number: 1, name: 'الفاتحة', englishName: 'Al-Fatihah', ayahCount: 7, revelationType: 'Meccan', startPage: 1, juz: 1 },
  { number: 2, name: 'البقرة', englishName: 'Al-Baqarah', ayahCount: 285, revelationType: 'Medinan', startPage: 2, juz: 1 },
  { number: 3, name: 'آل عمران', englishName: 'Aal-E-Imran', ayahCount: 200, revelationType: 'Medinan', startPage: 50, juz: 3 },
  { number: 4, name: 'النساء', englishName: 'An-Nisa', ayahCount: 175, revelationType: 'Medinan', startPage: 77, juz: 4 },
  { number: 5, name: 'المائدة', englishName: 'Al-Maidah', ayahCount: 122, revelationType: 'Medinan', startPage: 106, juz: 6 },
  { number: 6, name: 'الأنعام', englishName: 'Al-Anam', ayahCount: 167, revelationType: 'Meccan', startPage: 128, juz: 7 },
  { number: 7, name: 'الأعراف', englishName: 'Al-Araf', ayahCount: 206, revelationType: 'Meccan', startPage: 151, juz: 8 },
  { number: 8, name: 'الأنفال', englishName: 'Al-Anfal', ayahCount: 76, revelationType: 'Medinan', startPage: 177, juz: 9 },
  { number: 9, name: 'التوبة', englishName: 'At-Tawbah', ayahCount: 130, revelationType: 'Medinan', startPage: 187, juz: 10 },
  { number: 10, name: 'يونس', englishName: 'Yunus', ayahCount: 109, revelationType: 'Meccan', startPage: 208, juz: 11 },
  { number: 11, name: 'هود', englishName: 'Hud', ayahCount: 121, revelationType: 'Meccan', startPage: 221, juz: 11 },
  { number: 12, name: 'يوسف', englishName: 'Yusuf', ayahCount: 111, revelationType: 'Meccan', startPage: 235, juz: 12 },
  { number: 13, name: 'الرعد', englishName: 'Ar-Rad', ayahCount: 44, revelationType: 'Medinan', startPage: 249, juz: 13 },
  { number: 14, name: 'إبراهيم', englishName: 'Ibrahim', ayahCount: 54, revelationType: 'Meccan', startPage: 255, juz: 13 },
  { number: 15, name: 'الحجر', englishName: 'Al-Hijr', ayahCount: 99, revelationType: 'Meccan', startPage: 262, juz: 14 },
  { number: 16, name: 'النحل', englishName: 'An-Nahl', ayahCount: 128, revelationType: 'Meccan', startPage: 267, juz: 14 },
  { number: 17, name: 'الإسراء', englishName: 'Al-Isra', ayahCount: 110, revelationType: 'Meccan', startPage: 282, juz: 15 },
  { number: 18, name: 'الكهف', englishName: 'Al-Kahf', ayahCount: 105, revelationType: 'Meccan', startPage: 293, juz: 15 },
  { number: 19, name: 'مريم', englishName: 'Maryam', ayahCount: 99, revelationType: 'Meccan', startPage: 305, juz: 16 },
  { number: 20, name: 'طه', englishName: 'Ta-Ha', ayahCount: 134, revelationType: 'Meccan', startPage: 312, juz: 16 },
  { number: 21, name: 'الأنبياء', englishName: 'Al-Anbiya', ayahCount: 111, revelationType: 'Meccan', startPage: 322, juz: 17 },
  { number: 22, name: 'الحج', englishName: 'Al-Hajj', ayahCount: 76, revelationType: 'Medinan', startPage: 332, juz: 17 },
  { number: 23, name: 'المؤمنون', englishName: 'Al-Muminun', ayahCount: 119, revelationType: 'Meccan', startPage: 342, juz: 18 },
  { number: 24, name: 'النور', englishName: 'An-Nur', ayahCount: 62, revelationType: 'Medinan', startPage: 350, juz: 18 },
  { number: 25, name: 'الفرقان', englishName: 'Al-Furqan', ayahCount: 77, revelationType: 'Meccan', startPage: 359, juz: 18 },
  { number: 26, name: 'الشعراء', englishName: 'Ash-Shuara', ayahCount: 226, revelationType: 'Meccan', startPage: 367, juz: 19 },
  { number: 27, name: 'النمل', englishName: 'An-Naml', ayahCount: 95, revelationType: 'Meccan', startPage: 377, juz: 19 },
  { number: 28, name: 'القصص', englishName: 'Al-Qasas', ayahCount: 88, revelationType: 'Meccan', startPage: 385, juz: 20 },
  { number: 29, name: 'العنكبوت', englishName: 'Al-Ankabut', ayahCount: 69, revelationType: 'Meccan', startPage: 396, juz: 20 },
  { number: 30, name: 'الروم', englishName: 'Ar-Rum', ayahCount: 59, revelationType: 'Meccan', startPage: 404, juz: 21 },
  { number: 31, name: 'لقمان', englishName: 'Luqman', ayahCount: 33, revelationType: 'Meccan', startPage: 411, juz: 21 },
  { number: 32, name: 'السجدة', englishName: 'As-Sajdah', ayahCount: 30, revelationType: 'Meccan', startPage: 415, juz: 21 },
  { number: 33, name: 'الأحزاب', englishName: 'Al-Ahzab', ayahCount: 73, revelationType: 'Medinan', startPage: 418, juz: 21 },
  { number: 34, name: 'سبأ', englishName: 'Saba', ayahCount: 54, revelationType: 'Meccan', startPage: 428, juz: 22 },
  { number: 35, name: 'فاطر', englishName: 'Fatir', ayahCount: 46, revelationType: 'Meccan', startPage: 434, juz: 22 },
  { number: 36, name: 'يس', englishName: 'Ya-Sin', ayahCount: 82, revelationType: 'Meccan', startPage: 440, juz: 22 },
  { number: 37, name: 'الصافات', englishName: 'As-Saffat', ayahCount: 182, revelationType: 'Meccan', startPage: 446, juz: 23 },
  { number: 38, name: 'ص', englishName: 'Sad', ayahCount: 86, revelationType: 'Meccan', startPage: 453, juz: 23 },
  { number: 39, name: 'الزمر', englishName: 'Az-Zumar', ayahCount: 72, revelationType: 'Meccan', startPage: 458, juz: 23 },
  { number: 40, name: 'غافر', englishName: 'Ghafir', ayahCount: 84, revelationType: 'Meccan', startPage: 467, juz: 24 },
  { number: 41, name: 'فصلت', englishName: 'Fussilat', ayahCount: 53, revelationType: 'Meccan', startPage: 477, juz: 24 },
  { number: 42, name: 'الشورى', englishName: 'Ash-Shura', ayahCount: 50, revelationType: 'Meccan', startPage: 483, juz: 25 },
  { number: 43, name: 'الزخرف', englishName: 'Az-Zukhruf', ayahCount: 89, revelationType: 'Meccan', startPage: 489, juz: 25 },
  { number: 44, name: 'الدخان', englishName: 'Ad-Dukhan', ayahCount: 56, revelationType: 'Meccan', startPage: 496, juz: 25 },
  { number: 45, name: 'الجاثية', englishName: 'Al-Jathiyah', ayahCount: 36, revelationType: 'Meccan', startPage: 499, juz: 25 },
  { number: 46, name: 'الأحقاف', englishName: 'Al-Ahqaf', ayahCount: 34, revelationType: 'Meccan', startPage: 502, juz: 26 },
  { number: 47, name: 'محمد', englishName: 'Muhammad', ayahCount: 39, revelationType: 'Medinan', startPage: 507, juz: 26 },
  { number: 48, name: 'الفتح', englishName: 'Al-Fath', ayahCount: 29, revelationType: 'Medinan', startPage: 511, juz: 26 },
  { number: 49, name: 'الحجرات', englishName: 'Al-Hujurat', ayahCount: 18, revelationType: 'Medinan', startPage: 515, juz: 26 },
  { number: 50, name: 'ق', englishName: 'Qaf', ayahCount: 45, revelationType: 'Meccan', startPage: 518, juz: 26 },
  { number: 51, name: 'الذاريات', englishName: 'Adh-Dhariyat', ayahCount: 60, revelationType: 'Meccan', startPage: 520, juz: 26 },
  { number: 52, name: 'الطور', englishName: 'At-Tur', ayahCount: 47, revelationType: 'Meccan', startPage: 523, juz: 27 },
  { number: 53, name: 'النجم', englishName: 'An-Najm', ayahCount: 61, revelationType: 'Meccan', startPage: 526, juz: 27 },
  { number: 54, name: 'القمر', englishName: 'Al-Qamar', ayahCount: 55, revelationType: 'Meccan', startPage: 528, juz: 27 },
  { number: 55, name: 'الرحمن', englishName: 'Ar-Rahman', ayahCount: 77, revelationType: 'Medinan', startPage: 531, juz: 27 },
  { number: 56, name: 'الواقعة', englishName: 'Al-Waqiah', ayahCount: 99, revelationType: 'Meccan', startPage: 534, juz: 27 },
  { number: 57, name: 'الحديد', englishName: 'Al-Hadid', ayahCount: 28, revelationType: 'Medinan', startPage: 537, juz: 27 },
  { number: 58, name: 'المجادلة', englishName: 'Al-Mujadila', ayahCount: 21, revelationType: 'Medinan', startPage: 542, juz: 28 },
  { number: 59, name: 'الحشر', englishName: 'Al-Hashr', ayahCount: 24, revelationType: 'Medinan', startPage: 545, juz: 28 },
  { number: 60, name: 'الممتحنة', englishName: 'Al-Mumtahanah', ayahCount: 13, revelationType: 'Medinan', startPage: 549, juz: 28 },
  { number: 61, name: 'الصف', englishName: 'As-Saff', ayahCount: 14, revelationType: 'Medinan', startPage: 551, juz: 28 },
  { number: 62, name: 'الجمعة', englishName: 'Al-Jumuah', ayahCount: 11, revelationType: 'Medinan', startPage: 553, juz: 28 },
  { number: 63, name: 'المنافقون', englishName: 'Al-Munafiqun', ayahCount: 11, revelationType: 'Medinan', startPage: 554, juz: 28 },
  { number: 64, name: 'التغابن', englishName: 'At-Taghabun', ayahCount: 18, revelationType: 'Medinan', startPage: 556, juz: 28 },
  { number: 65, name: 'الطلاق', englishName: 'At-Talaq', ayahCount: 12, revelationType: 'Medinan', startPage: 558, juz: 28 },
  { number: 66, name: 'التحريم', englishName: 'At-Tahrim', ayahCount: 12, revelationType: 'Medinan', startPage: 560, juz: 28 },
  { number: 67, name: 'الملك', englishName: 'Al-Mulk', ayahCount: 31, revelationType: 'Meccan', startPage: 562, juz: 29 },
  { number: 68, name: 'القلم', englishName: 'Al-Qalam', ayahCount: 52, revelationType: 'Meccan', startPage: 564, juz: 29 },
  { number: 69, name: 'الحاقة', englishName: 'Al-Haqqah', ayahCount: 52, revelationType: 'Meccan', startPage: 566, juz: 29 },
  { number: 70, name: 'المعارج', englishName: 'Al-Maarij', ayahCount: 44, revelationType: 'Meccan', startPage: 568, juz: 29 },
  { number: 71, name: 'نوح', englishName: 'Nuh', ayahCount: 30, revelationType: 'Meccan', startPage: 570, juz: 29 },
  { number: 72, name: 'الجن', englishName: 'Al-Jinn', ayahCount: 28, revelationType: 'Meccan', startPage: 572, juz: 29 },
  { number: 73, name: 'المزمل', englishName: 'Al-Muzzammil', ayahCount: 18, revelationType: 'Meccan', startPage: 574, juz: 29 },
  { number: 74, name: 'المدثر', englishName: 'Al-Muddaththir', ayahCount: 55, revelationType: 'Meccan', startPage: 575, juz: 29 },
  { number: 75, name: 'القيامة', englishName: 'Al-Qiyamah', ayahCount: 39, revelationType: 'Meccan', startPage: 577, juz: 29 },
  { number: 76, name: 'الإنسان', englishName: 'Al-Insan', ayahCount: 31, revelationType: 'Medinan', startPage: 578, juz: 29 },
  { number: 77, name: 'المرسلات', englishName: 'Al-Mursalat', ayahCount: 50, revelationType: 'Meccan', startPage: 580, juz: 29 },
  { number: 78, name: 'النبأ', englishName: 'An-Naba', ayahCount: 40, revelationType: 'Meccan', startPage: 582, juz: 30 },
  { number: 79, name: 'النازعات', englishName: 'An-Naziat', ayahCount: 45, revelationType: 'Meccan', startPage: 583, juz: 30 },
  { number: 80, name: 'عبس', englishName: 'Abasa', ayahCount: 42, revelationType: 'Meccan', startPage: 585, juz: 30 },
  { number: 81, name: 'التكوير', englishName: 'At-Takwir', ayahCount: 29, revelationType: 'Meccan', startPage: 586, juz: 30 },
  { number: 82, name: 'الانفطار', englishName: 'Al-Infitar', ayahCount: 19, revelationType: 'Meccan', startPage: 587, juz: 30 },
  { number: 83, name: 'المطففين', englishName: 'Al-Mutaffifin', ayahCount: 36, revelationType: 'Meccan', startPage: 587, juz: 30 },
  { number: 84, name: 'الانشقاق', englishName: 'Al-Inshiqaq', ayahCount: 25, revelationType: 'Meccan', startPage: 589, juz: 30 },
  { number: 85, name: 'البروج', englishName: 'Al-Buruj', ayahCount: 22, revelationType: 'Meccan', startPage: 590, juz: 30 },
  { number: 86, name: 'الطارق', englishName: 'At-Tariq', ayahCount: 17, revelationType: 'Meccan', startPage: 591, juz: 30 },
  { number: 87, name: 'الأعلى', englishName: 'Al-Ala', ayahCount: 19, revelationType: 'Meccan', startPage: 591, juz: 30 },
  { number: 88, name: 'الغاشية', englishName: 'Al-Ghashiyah', ayahCount: 26, revelationType: 'Meccan', startPage: 592, juz: 30 },
  { number: 89, name: 'الفجر', englishName: 'Al-Fajr', ayahCount: 32, revelationType: 'Meccan', startPage: 593, juz: 30 },
  { number: 90, name: 'البلد', englishName: 'Al-Balad', ayahCount: 20, revelationType: 'Meccan', startPage: 594, juz: 30 },
  { number: 91, name: 'الشمس', englishName: 'Ash-Shams', ayahCount: 15, revelationType: 'Meccan', startPage: 595, juz: 30 },
  { number: 92, name: 'الليل', englishName: 'Al-Layl', ayahCount: 21, revelationType: 'Meccan', startPage: 595, juz: 30 },
  { number: 93, name: 'الضحى', englishName: 'Ad-Duha', ayahCount: 11, revelationType: 'Meccan', startPage: 596, juz: 30 },
  { number: 94, name: 'الشرح', englishName: 'Ash-Sharh', ayahCount: 8, revelationType: 'Meccan', startPage: 596, juz: 30 },
  { number: 95, name: 'التين', englishName: 'At-Tin', ayahCount: 8, revelationType: 'Meccan', startPage: 597, juz: 30 },
  { number: 96, name: 'العلق', englishName: 'Al-Alaq', ayahCount: 20, revelationType: 'Meccan', startPage: 597, juz: 30 },
  { number: 97, name: 'القدر', englishName: 'Al-Qadr', ayahCount: 5, revelationType: 'Meccan', startPage: 598, juz: 30 },
  { number: 98, name: 'البينة', englishName: 'Al-Bayyinah', ayahCount: 8, revelationType: 'Medinan', startPage: 598, juz: 30 },
  { number: 99, name: 'الزلزلة', englishName: 'Az-Zalzalah', ayahCount: 9, revelationType: 'Medinan', startPage: 599, juz: 30 },
  { number: 100, name: 'العاديات', englishName: 'Al-Adiyat', ayahCount: 11, revelationType: 'Meccan', startPage: 599, juz: 30 },
  { number: 101, name: 'القارعة', englishName: 'Al-Qariah', ayahCount: 10, revelationType: 'Meccan', startPage: 600, juz: 30 },
  { number: 102, name: 'التكاثر', englishName: 'At-Takathur', ayahCount: 8, revelationType: 'Meccan', startPage: 600, juz: 30 },
  { number: 103, name: 'العصر', englishName: 'Al-Asr', ayahCount: 3, revelationType: 'Meccan', startPage: 601, juz: 30 },
  { number: 104, name: 'الهمزة', englishName: 'Al-Humazah', ayahCount: 9, revelationType: 'Meccan', startPage: 601, juz: 30 },
  { number: 105, name: 'الفيل', englishName: 'Al-Fil', ayahCount: 5, revelationType: 'Meccan', startPage: 601, juz: 30 },
  { number: 106, name: 'قريش', englishName: 'Quraysh', ayahCount: 5, revelationType: 'Meccan', startPage: 602, juz: 30 },
  { number: 107, name: 'الماعون', englishName: 'Al-Maun', ayahCount: 6, revelationType: 'Meccan', startPage: 602, juz: 30 },
  { number: 108, name: 'الكوثر', englishName: 'Al-Kawthar', ayahCount: 3, revelationType: 'Meccan', startPage: 602, juz: 30 },
  { number: 109, name: 'الكافرون', englishName: 'Al-Kafirun', ayahCount: 6, revelationType: 'Meccan', startPage: 603, juz: 30 },
  { number: 110, name: 'النصر', englishName: 'An-Nasr', ayahCount: 3, revelationType: 'Medinan', startPage: 603, juz: 30 },
  { number: 111, name: 'المسد', englishName: 'Al-Masad', ayahCount: 5, revelationType: 'Meccan', startPage: 603, juz: 30 },
  { number: 112, name: 'الإخلاص', englishName: 'Al-Ikhlas', ayahCount: 4, revelationType: 'Meccan', startPage: 604, juz: 30 },
  { number: 113, name: 'الفلق', englishName: 'Al-Falaq', ayahCount: 5, revelationType: 'Meccan', startPage: 604, juz: 30 },
  { number: 114, name: 'الناس', englishName: 'An-Nas', ayahCount: 6, revelationType: 'Meccan', startPage: 604, juz: 30 },
];

export const JUZ_META: JuzMeta[] = [
  { number: 1, name: 'الجزء الأول', startPage: 1, startSurah: 1, startAyah: 1 },
  { number: 2, name: 'الجزء الثاني', startPage: 11, startSurah: 2, startAyah: 75 },
  { number: 3, name: 'الجزء الثالث', startPage: 22, startSurah: 2, startAyah: 141 },
  { number: 4, name: 'الجزء الرابع', startPage: 32, startSurah: 2, startAyah: 201 },
  { number: 5, name: 'الجزء الخامس', startPage: 42, startSurah: 2, startAyah: 251 },
  { number: 6, name: 'الجزء السادس', startPage: 51, startSurah: 3, startAyah: 15 },
  { number: 7, name: 'الجزء السابع', startPage: 62, startSurah: 3, startAyah: 91 },
  { number: 8, name: 'الجزء الثامن', startPage: 72, startSurah: 3, startAyah: 171 },
  { number: 9, name: 'الجزء التاسع', startPage: 82, startSurah: 4, startAyah: 24 },
  { number: 10, name: 'الجزء العاشر', startPage: 92, startSurah: 4, startAyah: 86 },
  { number: 11, name: 'الجزء الحادي عشر', startPage: 102, startSurah: 4, startAyah: 147 },
  { number: 12, name: 'الجزء الثاني عشر', startPage: 111, startSurah: 5, startAyah: 25 },
  { number: 13, name: 'الجزء الثالث عشر', startPage: 121, startSurah: 5, startAyah: 84 },
  { number: 14, name: 'الجزء الرابع عشر', startPage: 132, startSurah: 6, startAyah: 37 },
  { number: 15, name: 'الجزء الخامس عشر', startPage: 142, startSurah: 6, startAyah: 112 },
  { number: 16, name: 'الجزء السادس عشر', startPage: 151, startSurah: 7, startAyah: 4 },
  { number: 17, name: 'الجزء السابع عشر', startPage: 162, startSurah: 7, startAyah: 87 },
  { number: 18, name: 'الجزء الثامن عشر', startPage: 173, startSurah: 7, startAyah: 171 },
  { number: 19, name: 'الجزء التاسع عشر', startPage: 182, startSurah: 8, startAyah: 41 },
  { number: 20, name: 'الجزء العشرون', startPage: 192, startSurah: 9, startAyah: 34 },
  { number: 21, name: 'الجزء الحادي والعشرون', startPage: 201, startSurah: 9, startAyah: 94 },
  { number: 22, name: 'الجزء الثاني والعشرون', startPage: 212, startSurah: 10, startAyah: 26 },
  { number: 23, name: 'الجزء الثالث والعشرون', startPage: 222, startSurah: 11, startAyah: 6 },
  { number: 24, name: 'الجزء الرابع والعشرون', startPage: 231, startSurah: 11, startAyah: 83 },
  { number: 25, name: 'الجزء الخامس والعشرون', startPage: 242, startSurah: 12, startAyah: 53 },
  { number: 26, name: 'الجزء السادس والعشرون', startPage: 252, startSurah: 13, startAyah: 21 },
  { number: 27, name: 'الجزء السابع والعشرون', startPage: 262, startSurah: 15, startAyah: 1 },
  { number: 28, name: 'الجزء الثامن والعشرون', startPage: 272, startSurah: 16, startAyah: 51 },
  { number: 29, name: 'الجزء التاسع والعشرون', startPage: 282, startSurah: 17, startAyah: 1 },
  { number: 30, name: 'الجزء الثلاثون', startPage: 292, startSurah: 17, startAyah: 99 },
];

/** Complete 60 Hizbs matching the bundled offline Madani Mushaf (604 pages) */
export const HIZB_META: HizbMeta[] = [
  { number: 1, name: 'الحزب الأول', startPage: 1, startSurah: 1, startAyah: 1 },
  { number: 2, name: 'الحزب الثاني', startPage: 11, startSurah: 2, startAyah: 75 },
  { number: 3, name: 'الحزب الثالث', startPage: 22, startSurah: 2, startAyah: 141 },
  { number: 4, name: 'الحزب الرابع', startPage: 32, startSurah: 2, startAyah: 201 },
  { number: 5, name: 'الحزب الخامس', startPage: 42, startSurah: 2, startAyah: 251 },
  { number: 6, name: 'الحزب السادس', startPage: 51, startSurah: 3, startAyah: 15 },
  { number: 7, name: 'الحزب السابع', startPage: 62, startSurah: 3, startAyah: 91 },
  { number: 8, name: 'الحزب الثامن', startPage: 72, startSurah: 3, startAyah: 171 },
  { number: 9, name: 'الحزب التاسع', startPage: 82, startSurah: 4, startAyah: 24 },
  { number: 10, name: 'الحزب العاشر', startPage: 92, startSurah: 4, startAyah: 86 },
  { number: 11, name: 'الحزب الحادي عشر', startPage: 102, startSurah: 4, startAyah: 147 },
  { number: 12, name: 'الحزب الثاني عشر', startPage: 111, startSurah: 5, startAyah: 25 },
  { number: 13, name: 'الحزب الثالث عشر', startPage: 121, startSurah: 5, startAyah: 84 },
  { number: 14, name: 'الحزب الرابع عشر', startPage: 132, startSurah: 6, startAyah: 37 },
  { number: 15, name: 'الحزب الخامس عشر', startPage: 142, startSurah: 6, startAyah: 112 },
  { number: 16, name: 'الحزب السادس عشر', startPage: 151, startSurah: 7, startAyah: 4 },
  { number: 17, name: 'الحزب السابع عشر', startPage: 162, startSurah: 7, startAyah: 87 },
  { number: 18, name: 'الحزب الثامن عشر', startPage: 173, startSurah: 7, startAyah: 171 },
  { number: 19, name: 'الحزب التاسع عشر', startPage: 182, startSurah: 8, startAyah: 41 },
  { number: 20, name: 'الحزب العشرون', startPage: 192, startSurah: 9, startAyah: 34 },
  { number: 21, name: 'الحزب الحادي والعشرون', startPage: 201, startSurah: 9, startAyah: 94 },
  { number: 22, name: 'الحزب الثاني والعشرون', startPage: 212, startSurah: 10, startAyah: 26 },
  { number: 23, name: 'الحزب الثالث والعشرون', startPage: 222, startSurah: 11, startAyah: 6 },
  { number: 24, name: 'الحزب الرابع والعشرون', startPage: 231, startSurah: 11, startAyah: 83 },
  { number: 25, name: 'الحزب الخامس والعشرون', startPage: 242, startSurah: 12, startAyah: 53 },
  { number: 26, name: 'الحزب السادس والعشرون', startPage: 252, startSurah: 13, startAyah: 21 },
  { number: 27, name: 'الحزب السابع والعشرون', startPage: 262, startSurah: 15, startAyah: 1 },
  { number: 28, name: 'الحزب الثامن والعشرون', startPage: 272, startSurah: 16, startAyah: 51 },
  { number: 29, name: 'الحزب التاسع والعشرون', startPage: 282, startSurah: 17, startAyah: 1 },
  { number: 30, name: 'الحزب الثلاثون', startPage: 292, startSurah: 17, startAyah: 99 },
  { number: 31, name: 'الحزب الحادي والثلاثون', startPage: 302, startSurah: 18, startAyah: 74 },
  { number: 32, name: 'الحزب الثاني والثلاثون', startPage: 312, startSurah: 20, startAyah: 1 },
  { number: 33, name: 'الحزب الثالث والثلاثون', startPage: 322, startSurah: 21, startAyah: 1 },
  { number: 34, name: 'الحزب الرابع والثلاثون', startPage: 332, startSurah: 22, startAyah: 1 },
  { number: 35, name: 'الحزب الخامس والثلاثون', startPage: 342, startSurah: 23, startAyah: 1 },
  { number: 36, name: 'الحزب السادس والثلاثون', startPage: 352, startSurah: 24, startAyah: 21 },
  { number: 37, name: 'الحزب السابع والثلاثون', startPage: 362, startSurah: 25, startAyah: 21 },
  { number: 38, name: 'الحزب الثامن والثلاثون', startPage: 371, startSurah: 26, startAyah: 111 },
  { number: 39, name: 'الحزب التاسع والثلاثون', startPage: 382, startSurah: 27, startAyah: 58 },
  { number: 40, name: 'الحزب الأربعون', startPage: 392, startSurah: 28, startAyah: 51 },
  { number: 41, name: 'الحزب الحادي والأربعون', startPage: 402, startSurah: 29, startAyah: 46 },
  { number: 42, name: 'الحزب الثاني والأربعون', startPage: 413, startSurah: 31, startAyah: 21 },
  { number: 43, name: 'الحزب الثالث والأربعون', startPage: 422, startSurah: 33, startAyah: 31 },
  { number: 44, name: 'الحزب الرابع والأربعون', startPage: 431, startSurah: 34, startAyah: 24 },
  { number: 45, name: 'الحزب الخامس والأربعون', startPage: 442, startSurah: 36, startAyah: 27 },
  { number: 46, name: 'الحزب السادس والأربعون', startPage: 451, startSurah: 37, startAyah: 145 },
  { number: 47, name: 'الحزب السابع والأربعون', startPage: 462, startSurah: 39, startAyah: 31 },
  { number: 48, name: 'الحزب الثامن والأربعون', startPage: 472, startSurah: 40, startAyah: 41 },
  { number: 49, name: 'الحزب التاسع والأربعون', startPage: 482, startSurah: 41, startAyah: 46 },
  { number: 50, name: 'الحزب الخمسون', startPage: 491, startSurah: 43, startAyah: 23 },
  { number: 51, name: 'الحزب الحادي والخمسون', startPage: 502, startSurah: 46, startAyah: 1 },
  { number: 52, name: 'الحزب الثاني والخمسون', startPage: 513, startSurah: 48, startAyah: 18 },
  { number: 53, name: 'الحزب الثالث والخمسون', startPage: 522, startSurah: 51, startAyah: 31 },
  { number: 54, name: 'الحزب الرابع والخمسون', startPage: 531, startSurah: 55, startAyah: 1 },
  { number: 55, name: 'الحزب الخامس والخمسون', startPage: 542, startSurah: 58, startAyah: 1 },
  { number: 56, name: 'الحزب السادس والخمسون', startPage: 553, startSurah: 62, startAyah: 1 },
  { number: 57, name: 'الحزب السابع والخمسون', startPage: 562, startSurah: 67, startAyah: 1 },
  { number: 58, name: 'الحزب الثامن والخمسون', startPage: 572, startSurah: 72, startAyah: 1 },
  { number: 59, name: 'الحزب التاسع والخمسون', startPage: 582, startSurah: 78, startAyah: 1 },
  { number: 60, name: 'الحزب الستون', startPage: 591, startSurah: 87, startAyah: 1 },
];

export function getHizbForPage(page: number): number {
  let active = 1;
  for (const h of HIZB_META) {
    if (page >= h.startPage) active = h.number;
    else break;
  }
  return active;
}

export function toArabicDigits(num: number | string): string {
  return String(num);
}

export function getSurahMeta(surahNumber: number): SurahMeta | undefined {
  return SURAHS_META.find((s) => s.number === surahNumber);
}

export function getRevelationLabel(type: 'Meccan' | 'Medinan'): string {
  return type === 'Meccan' ? 'مكية' : 'مدنية';
}

/** Normalize Arabic text for forgiving search (strips tashkeel & unifies alef/ya/ta marbuta) */
export function normalizeArabic(text: string): string {
  return text
    .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640\u200C-\u200F]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/[ىے]/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/\s+/g, ' ')
    .trim();
}

export const BASMALA_TEXT = 'بِسْمِ اِ۬للَّهِ اِ۬لرَّحْمَٰنِ اِ۬لرَّحِيمِ';

/**
 * Strip leading Basmala from the first ayah of Surahs other than Al-Fatihah (1) and At-Tawbah (9),
 * in case an online fallback edition prefixes ayah 1 with the Basmala.
 */
export function stripLeadingBasmala(text: string, surahNumber: number, numberInSurah: number): string {
  if (surahNumber === 1 || surahNumber === 9 || numberInSurah !== 1) {
    return text;
  }
  const trimmed = text.trim();
  const candidates = [
    'بِسْمِ اِ۬للَّهِ اِ۬لرَّحْمَٰنِ اِ۬لرَّحِيمِ',
    'بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ',
    'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ',
    'بِسْمِ اللهِ الرَّحْمٰنِ الرَّحِيْمِ',
  ];
  for (const b of candidates) {
    if (trimmed.startsWith(b)) {
      return trimmed.slice(b.length).trim();
    }
  }
  // Fallback: match the first 4 words if they normalize to "بسم الله الرحمن الرحيم"
  const parts = trimmed.split(/\s+/);
  if (parts.length > 4) {
    const firstFour = normalizeArabic(parts.slice(0, 4).join(' '));
    if (firstFour === 'بسم الله الرحمن الرحيم') {
      return parts.slice(4).join(' ').trim();
    }
  }
  return trimmed;
}
