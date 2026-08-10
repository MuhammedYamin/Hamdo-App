// services/surahPageMapping.ts

export interface SurahPageInfo {
  number: number;
  nameTransliterated: string;
  nameArabic: string;
  startPage: number;
}

// Complete 114 Surah Start Pages in Standard 604-Page Madani Mushaf
export const SURAH_START_PAGES: SurahPageInfo[] = [
  { number: 1, nameTransliterated: 'Al-Fatiha', nameArabic: 'الفاتحة', startPage: 1 },
  { number: 2, nameTransliterated: 'Al-Baqarah', nameArabic: 'البقرة', startPage: 2 },
  { number: 3, nameTransliterated: "Ali Imran", nameArabic: 'آل عمران', startPage: 50 },
  { number: 4, nameTransliterated: "An-Nisa'", nameArabic: 'النساء', startPage: 77 },
  { number: 5, nameTransliterated: "Al-Ma'idah", nameArabic: 'المائدة', startPage: 106 },
  { number: 6, nameTransliterated: "Al-An'am", nameArabic: 'الأنعام', startPage: 128 },
  { number: 7, nameTransliterated: "Al-A'raf", nameArabic: 'الأعراف', startPage: 151 },
  { number: 8, nameTransliterated: 'Al-Anfal', nameArabic: 'الأنفال', startPage: 177 },
  { number: 9, nameTransliterated: 'At-Tawbah', nameArabic: 'التوبة', startPage: 187 },
  { number: 10, nameTransliterated: 'Yunus', nameArabic: 'يونس', startPage: 208 },
  { number: 11, nameTransliterated: 'Hud', nameArabic: 'هود', startPage: 221 },
  { number: 12, nameTransliterated: 'Yusuf', nameArabic: 'يوسف', startPage: 235 },
  { number: 13, nameTransliterated: "Ar-Ra'd", nameArabic: 'الرعد', startPage: 249 },
  { number: 14, nameTransliterated: 'Ibrahim', nameArabic: 'إبراهيم', startPage: 255 },
  { number: 15, nameTransliterated: 'Al-Hijr', nameArabic: 'الحجر', startPage: 262 },
  { number: 16, nameTransliterated: 'An-Nahl', nameArabic: 'النحل', startPage: 267 },
  { number: 17, nameTransliterated: "Al-Isra'", nameArabic: 'الإسراء', startPage: 282 },
  { number: 18, nameTransliterated: 'Al-Kahf', nameArabic: 'الكهف', startPage: 293 },
  { number: 19, nameTransliterated: 'Maryam', nameArabic: 'مريم', startPage: 305 },
  { number: 20, nameTransliterated: 'Taha', nameArabic: 'طه', startPage: 312 },
  { number: 21, nameTransliterated: "Al-Anbiya'", nameArabic: 'الأنبياء', startPage: 322 },
  { number: 22, nameTransliterated: 'Al-Hajj', nameArabic: 'الحج', startPage: 332 },
  { number: 23, nameTransliterated: "Al-Mu'minun", nameArabic: 'المؤمنون', startPage: 342 },
  { number: 24, nameTransliterated: 'An-Nur', nameArabic: 'النور', startPage: 350 },
  { number: 25, nameTransliterated: 'Al-Furqan', nameArabic: 'الفرقان', startPage: 359 },
  { number: 26, nameTransliterated: "Ash-Shu'ara'", nameArabic: 'الشعراء', startPage: 367 },
  { number: 27, nameTransliterated: 'An-Naml', nameArabic: 'النمل', startPage: 377 },
  { number: 28, nameTransliterated: 'Al-Qasas', nameArabic: 'القصص', startPage: 385 },
  { number: 29, nameTransliterated: "Al-Ankabut", nameArabic: 'العنكبوت', startPage: 396 },
  { number: 30, nameTransliterated: 'Ar-Rum', nameArabic: 'الروم', startPage: 404 },
  { number: 31, nameTransliterated: 'Luqman', nameArabic: 'لقمان', startPage: 411 },
  { number: 32, nameTransliterated: 'As-Sajdah', nameArabic: 'السجدة', startPage: 415 },
  { number: 33, nameTransliterated: 'Al-Ahzab', nameArabic: 'الأحزاب', startPage: 418 },
  { number: 34, nameTransliterated: "Saba'", nameArabic: 'سبإ', startPage: 428 },
  { number: 35, nameTransliterated: 'Fatir', nameArabic: 'فاطر', startPage: 434 },
  { number: 36, nameTransliterated: 'Ya-Sin', nameArabic: 'يس', startPage: 440 },
  { number: 37, nameTransliterated: 'As-Saffat', nameArabic: 'الصافات', startPage: 446 },
  { number: 38, nameTransliterated: 'Sad', nameArabic: 'ص', startPage: 453 },
  { number: 39, nameTransliterated: 'Az-Zumar', nameArabic: 'الزمر', startPage: 458 },
  { number: 40, nameTransliterated: 'Ghafir', nameArabic: 'غافر', startPage: 467 },
  { number: 41, nameTransliterated: 'Fussilat', nameArabic: 'فصلت', startPage: 477 },
  { number: 42, nameTransliterated: 'Ash-Shura', nameArabic: 'الشورى', startPage: 483 },
  { number: 43, nameTransliterated: 'Az-Zukhruf', nameArabic: 'الزخرف', startPage: 489 },
  { number: 44, nameTransliterated: 'Ad-Dukhan', nameArabic: 'الدخان', startPage: 496 },
  { number: 45, nameTransliterated: 'Al-Jathiyah', nameArabic: 'الجاثية', startPage: 499 },
  { number: 46, nameTransliterated: 'Al-Ahqaf', nameArabic: 'الأحقاف', startPage: 502 },
  { number: 47, nameTransliterated: 'Muhammad', nameArabic: 'محمد', startPage: 507 },
  { number: 48, nameTransliterated: 'Al-Fath', nameArabic: 'الفتح', startPage: 511 },
  { number: 49, nameTransliterated: 'Al-Hujurat', nameArabic: 'الحجرات', startPage: 515 },
  { number: 50, nameTransliterated: 'Qaf', nameArabic: 'ق', startPage: 518 },
  { number: 51, nameTransliterated: 'Adh-Dhariyat', nameArabic: 'الذاريات', startPage: 520 },
  { number: 52, nameTransliterated: 'At-Tur', nameArabic: 'الطور', startPage: 523 },
  { number: 53, nameTransliterated: 'An-Najm', nameArabic: 'النجم', startPage: 526 },
  { number: 54, nameTransliterated: 'Al-Qamar', nameArabic: 'القمر', startPage: 528 },
  { number: 55, nameTransliterated: 'Ar-Rahman', nameArabic: 'الرحمن', startPage: 531 },
  { number: 56, nameTransliterated: "Al-Waqi'ah", nameArabic: 'الواقعة', startPage: 534 },
  { number: 57, nameTransliterated: 'Al-Hadid', nameArabic: 'الحديد', startPage: 537 },
  { number: 58, nameTransliterated: 'Al-Mujadila', nameArabic: 'المجادلة', startPage: 542 },
  { number: 59, nameTransliterated: 'Al-Hashr', nameArabic: 'الحشر', startPage: 545 },
  { number: 60, nameTransliterated: 'Al-Mumtahanah', nameArabic: 'الممتحنة', startPage: 549 },
  { number: 61, nameTransliterated: 'As-Saff', nameArabic: 'الصف', startPage: 551 },
  { number: 62, nameTransliterated: "Al-Jumu'ah", nameArabic: 'الجمعة', startPage: 553 },
  { number: 63, nameTransliterated: 'Al-Munafiqun', nameArabic: 'المنافقون', startPage: 554 },
  { number: 64, nameTransliterated: 'At-Taghabun', nameArabic: 'التغابن', startPage: 556 },
  { number: 65, nameTransliterated: 'At-Talaq', nameArabic: 'الطلاق', startPage: 558 },
  { number: 66, nameTransliterated: 'At-Tahrim', nameArabic: 'التحريم', startPage: 560 },
  { number: 67, nameTransliterated: 'Al-Mulk', nameArabic: 'الملك', startPage: 562 },
  { number: 68, nameTransliterated: 'Al-Qalam', nameArabic: 'القلم', startPage: 564 },
  { number: 69, nameTransliterated: 'Al-Haqqah', nameArabic: 'الحاقة', startPage: 566 },
  { number: 70, nameTransliterated: "Al-Ma'arij", nameArabic: 'المعارج', startPage: 568 },
  { number: 71, nameTransliterated: 'Nuh', nameArabic: 'نوح', startPage: 570 },
  { number: 72, nameTransliterated: 'Al-Jinn', nameArabic: 'الجن', startPage: 572 },
  { number: 73, nameTransliterated: 'Al-Muzzammil', nameArabic: 'المزمل', startPage: 574 },
  { number: 74, nameTransliterated: 'Al-Muddaththir', nameArabic: 'المدثر', startPage: 575 },
  { number: 75, nameTransliterated: 'Al-Qiyamah', nameArabic: 'القيامة', startPage: 577 },
  { number: 76, nameTransliterated: 'Al-Insan', nameArabic: 'الإنسان', startPage: 578 },
  { number: 77, nameTransliterated: 'Al-Mursalat', nameArabic: 'المرسلات', startPage: 580 },
  { number: 78, nameTransliterated: "An-Naba'", nameArabic: 'النبإ', startPage: 582 },
  { number: 79, nameTransliterated: "An-Nazi'at", nameArabic: 'النازعات', startPage: 583 },
  { number: 80, nameTransliterated: "Abasa", nameArabic: 'عبس', startPage: 585 },
  { number: 81, nameTransliterated: 'At-Takwir', nameArabic: 'التكوير', startPage: 586 },
  { number: 82, nameTransliterated: 'Al-Infitar', nameArabic: 'الانفطار', startPage: 587 },
  { number: 83, nameTransliterated: 'Al-Mutaffifin', nameArabic: 'المطففين', startPage: 587 },
  { number: 84, nameTransliterated: 'Al-Inshiqaq', nameArabic: 'الانشقاق', startPage: 589 },
  { number: 85, nameTransliterated: 'Al-Buruj', nameArabic: 'البروج', startPage: 590 },
  { number: 86, nameTransliterated: 'At-Tariq', nameArabic: 'الطارق', startPage: 591 },
  { number: 87, nameTransliterated: "Al-A'la", nameArabic: 'الأعلى', startPage: 591 },
  { number: 88, nameTransliterated: 'Al-Ghashiyah', nameArabic: 'الغاشية', startPage: 592 },
  { number: 89, nameTransliterated: 'Al-Fajr', nameArabic: 'الفجر', startPage: 593 },
  { number: 90, nameTransliterated: 'Al-Balad', nameArabic: 'البلد', startPage: 594 },
  { number: 91, nameTransliterated: 'Ash-Shams', nameArabic: 'الشمس', startPage: 595 },
  { number: 92, nameTransliterated: 'Al-Layl', nameArabic: 'الليل', startPage: 595 },
  { number: 93, nameTransliterated: 'Ad-Duhaa', nameArabic: 'الضحى', startPage: 596 },
  { number: 94, nameTransliterated: 'Ash-Sharh', nameArabic: 'الشرح', startPage: 596 },
  { number: 95, nameTransliterated: 'At-Tin', nameArabic: 'التين', startPage: 597 },
  { number: 96, nameTransliterated: "Al-Alaq", nameArabic: 'العلق', startPage: 597 },
  { number: 97, nameTransliterated: 'Al-Qadr', nameArabic: 'القدر', startPage: 598 },
  { number: 98, nameTransliterated: 'Al-Bayyinah', nameArabic: 'البينة', startPage: 598 },
  { number: 99, nameTransliterated: 'Az-Zalzalah', nameArabic: 'الزلزلة', startPage: 599 },
  { number: 100, nameTransliterated: "Al-Adiyat", nameArabic: 'العاديات', startPage: 599 },
  { number: 101, nameTransliterated: "Al-Qari'ah", nameArabic: 'القارعة', startPage: 600 },
  { number: 102, nameTransliterated: 'At-Takathur', nameArabic: 'التكاثر', startPage: 600 },
  { number: 103, nameTransliterated: "Al-Asr", nameArabic: 'العصر', startPage: 601 },
  { number: 104, nameTransliterated: 'Al-Humazah', nameArabic: 'الهمزة', startPage: 601 },
  { number: 105, nameTransliterated: 'Al-Fil', nameArabic: 'الفيل', startPage: 601 },
  { number: 106, nameTransliterated: 'Quraysh', nameArabic: 'قريش', startPage: 602 },
  { number: 107, nameTransliterated: "Al-Ma'un", nameArabic: 'الماعون', startPage: 602 },
  { number: 108, nameTransliterated: 'Al-Kawthar', nameArabic: 'الكوثر', startPage: 602 },
  { number: 109, nameTransliterated: 'Al-Kafirun', nameArabic: 'الكافرون', startPage: 603 },
  { number: 110, nameTransliterated: 'An-Nasr', nameArabic: 'النصر', startPage: 603 },
  { number: 111, nameTransliterated: 'Al-Masad', nameArabic: 'المسد', startPage: 603 },
  { number: 112, nameTransliterated: 'Al-Ikhlas', nameArabic: 'الإخلاص', startPage: 604 },
  { number: 113, nameTransliterated: 'Al-Falaq', nameArabic: 'الفلق', startPage: 604 },
  { number: 114, nameTransliterated: 'An-Nas', nameArabic: 'الناس', startPage: 604 },
];

/**
 * Returns Surah info for a given Surah number (1 - 114).
 */
export const getSurahByNumber = (surahNumber: number): SurahPageInfo => {
  const safeNumber = Math.max(1, Math.min(114, Math.round(surahNumber)));
  return SURAH_START_PAGES[safeNumber - 1];
};

/**
 * Returns Surah info for a given page in the 604-page Madani Mushaf.
 */
export const getSurahInfoByPage = (page: number): SurahPageInfo => {
  const safePage = Math.max(1, Math.min(604, Math.round(page)));
  for (let i = SURAH_START_PAGES.length - 1; i >= 0; i--) {
    if (safePage >= SURAH_START_PAGES[i].startPage) {
      return SURAH_START_PAGES[i];
    }
  }
  return SURAH_START_PAGES[0];
};

/**
 * Helper if you just need the string transliterated surah name.
 */
export const getSurahNameByPage = (page: number): string => {
  return getSurahInfoByPage(page).nameTransliterated;
};
