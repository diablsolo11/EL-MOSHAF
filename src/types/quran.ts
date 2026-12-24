export type ThemeMode = 'system' | 'parchment' | 'sepia' | 'night';

export type FontScaleMode = 'small' | 'medium' | 'large';

export type ReadingMode = 'page' | 'surah';

export type RevelationType = 'Meccan' | 'Medinan';

export interface SurahMeta {
  number: number;
  name: string;
  englishName: string;
  ayahCount: number;
  revelationType: RevelationType;
  startPage: number;
  juz: number;
}

export interface JuzMeta {
  number: number;
  name: string;
  startPage: number;
  startSurah: number;
  startAyah: number;
}

export interface HizbMeta {
  number: number;
  name: string;
  startPage: number;
  startSurah: number;
  startAyah: number;
}

export interface Reciter {
  id: string;
  name: string;
  style: string;
  bitrate: number;
  mp3BaseUrl: string;
}

export interface QuranAyah {
  /** Global ayah number across the entire Quran (1..6236) */
  number: number;
  text: string;
  numberInSurah: number;
  juz: number;
  manzil: number;
  page: number;
  ruku: number;
  hizbQuarter: number;
  sajda: boolean | { id: number; recommended: boolean; obligatory: boolean };
  surah?: {
    number: number;
    name: string;
    englishName: string;
    englishNameTranslation: string;
    revelationType: RevelationType;
    numberOfAyahs: number;
  };
}

export interface SavedBookmark {
  page: number;
  subPage?: number;
  surahNumber: number;
  surahName: string;
  updatedAt: number;
}

export interface BookmarkItem {
  id: string;
  surahNumber: number;
  surahName: string;
  ayahNumber: number;
  numberInSurah: number;
  page: number;
  textSnippet: string;
  note?: string;
  createdAt: number;
}

export interface LastReadState {
  page: number;
  subPage?: number;
  surahNumber: number;
  surahName: string;
  ayahNumber?: number;
  numberInSurah?: number;
  updatedAt: number;
}

export interface ReaderSettings {
  theme: ThemeMode;
  readingMode: ReadingMode;
  fontSize: number; // legacy field retained for stored settings compatibility
  fontScale: FontScaleMode;
  reciterId: string;
  showInlineTranslation: boolean;
}

export interface ReminderItem {
  enabled: boolean;
  hour: number; // 0..23
  minute: number; // 0..59
  autoFajr?: boolean;
}

export interface RemindersConfig {
  kahfFriday: ReminderItem;
  dailyWird: ReminderItem;
  afterFajr: ReminderItem;
}

export type MorningReciterId = 'ar.yasserdosari' | 'ar.mahermuaiqly' | 'ar.sudais' | 'ar.khalidaljalil';

export interface MorningQuranConfig {
  enabled: boolean;
  hour: number; // 0..23
  minute: number; // 0..59
  durationMinutes: number; // 15 | 30 | 45 | 60
  reciterId: MorningReciterId;
  resumeSurah: number; // 1..114 (independent from reading page)
  resumePositionMs: number; // milliseconds inside resumeSurah
  lastPlayedDate?: string; // YYYY-MM-DD for web foreground scheduler
}
