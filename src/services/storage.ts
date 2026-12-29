import type {
  BookmarkItem,
  LastReadState,
  MorningQuranConfig,
  ReaderSettings,
  RemindersConfig,
  SavedBookmark,
} from '../types/quran';
import { calculateAfterFajrReminder } from './fajrTime';

const KEYS = {
  settings: 'mushaf_settings_v1',
  bookmarks: 'mushaf_bookmarks_v1',
  savedBookmark: 'mushaf_saved_bookmark_v1',
  lastRead: 'mushaf_last_read_v1',
  readPages: 'mushaf_read_pages_v1',
  reminders: 'mushaf_reminders_v1',
  lastReminderFired: 'mushaf_reminders_fired_v1',
  remindersPromptSeen: 'mushaf_reminders_prompt_seen_v1',
  morningQuran: 'mushaf_morning_quran_v2',
  morningQuranLegacy: 'mushaf_morning_quran_v1',
};

export const DEFAULT_SETTINGS: ReaderSettings = {
  theme: 'system',
  readingMode: 'page',
  fontSize: 22,
  fontScale: 'medium',
  reciterId: 'ar.yasserdosari',
  showInlineTranslation: false,
};

const initialFajr = calculateAfterFajrReminder();

export const DEFAULT_REMINDERS: RemindersConfig = {
  kahfFriday: { enabled: false, hour: 9, minute: 0 },
  dailyWird: { enabled: false, hour: 20, minute: 0 },
  afterFajr: {
    enabled: false,
    hour: initialFajr.hour,
    minute: initialFajr.minute,
    autoFajr: true,
  },
};

export const DEFAULT_MORNING_QURAN: MorningQuranConfig = {
  enabled: true,
  hour: 8,
  minute: 0,
  durationMinutes: 30,
  reciterId: 'ar.yasserdosari',
  resumeSurah: 1,
  resumePositionMs: 0,
};

function safeRead<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWrite<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore quota or privacy mode errors
  }
}

export function loadSettings(): ReaderSettings {
  const merged = { ...DEFAULT_SETTINGS, ...safeRead<Partial<ReaderSettings>>(KEYS.settings, {}) };
  if (merged.fontScale !== 'small' && merged.fontScale !== 'medium' && merged.fontScale !== 'large') {
    merged.fontScale = 'medium';
  }
  return merged;
}

export function saveSettings(settings: ReaderSettings): void {
  safeWrite(KEYS.settings, settings);
}

export function loadBookmarks(): BookmarkItem[] {
  return safeRead<BookmarkItem[]>(KEYS.bookmarks, []);
}

export function saveBookmarks(bookmarks: BookmarkItem[]): void {
  safeWrite(KEYS.bookmarks, bookmarks);
}

export function loadSavedBookmark(): SavedBookmark | null {
  return safeRead<SavedBookmark | null>(KEYS.savedBookmark, null);
}

export function saveSavedBookmark(bookmark: SavedBookmark | null): void {
  safeWrite(KEYS.savedBookmark, bookmark);
}

export function loadLastRead(): LastReadState | null {
  return safeRead<LastReadState | null>(KEYS.lastRead, null);
}

export function saveLastRead(state: LastReadState): void {
  safeWrite(KEYS.lastRead, state);
}

export function loadReadPages(): number[] {
  return safeRead<number[]>(KEYS.readPages, []);
}

export function saveReadPages(pages: number[]): void {
  safeWrite(KEYS.readPages, Array.from(new Set(pages)).sort((a, b) => a - b));
}

export function loadReminders(): RemindersConfig {
  const saved = safeRead<Partial<RemindersConfig>>(KEYS.reminders, {});
  const auto = saved.afterFajr?.autoFajr !== false;
  const fajrToday = calculateAfterFajrReminder();
  return {
    kahfFriday: { ...DEFAULT_REMINDERS.kahfFriday, ...(saved.kahfFriday ?? {}) },
    dailyWird: { ...DEFAULT_REMINDERS.dailyWird, ...(saved.dailyWird ?? {}) },
    afterFajr: auto
      ? {
          enabled: saved.afterFajr?.enabled ?? false,
          hour: fajrToday.hour,
          minute: fajrToday.minute,
          autoFajr: true,
        }
      : {
          ...DEFAULT_REMINDERS.afterFajr,
          ...(saved.afterFajr ?? {}),
          autoFajr: false,
        },
  };
}

export function saveReminders(config: RemindersConfig): void {
  safeWrite(KEYS.reminders, config);
}

export function loadLastFiredMap(): Record<string, string> {
  return safeRead<Record<string, string>>(KEYS.lastReminderFired, {});
}

export function saveLastFiredMap(map: Record<string, string>): void {
  safeWrite(KEYS.lastReminderFired, map);
}

export function loadRemindersPromptSeen(): boolean {
  return safeRead<boolean>(KEYS.remindersPromptSeen, false);
}

export function saveRemindersPromptSeen(seen: boolean): void {
  safeWrite(KEYS.remindersPromptSeen, seen);
}

export function loadMorningQuran(): MorningQuranConfig {
  const hasV2 = (() => {
    try {
      return localStorage.getItem(KEYS.morningQuran) !== null;
    } catch {
      return false;
    }
  })();

  const saved = hasV2
    ? safeRead<Partial<MorningQuranConfig>>(KEYS.morningQuran, {})
    : safeRead<Partial<MorningQuranConfig>>(KEYS.morningQuranLegacy, {});

  const reciterId =
    saved.reciterId === 'ar.mahermuaiqly'
      ? 'ar.mahermuaiqly'
      : saved.reciterId === 'ar.sudais'
        ? 'ar.sudais'
        : saved.reciterId === 'ar.khalidaljalil'
          ? 'ar.khalidaljalil'
          : 'ar.yasserdosari';
  const resumeSurah =
    typeof saved.resumeSurah === 'number' && Number.isFinite(saved.resumeSurah)
      ? Math.max(1, Math.min(114, Math.floor(saved.resumeSurah)))
      : DEFAULT_MORNING_QURAN.resumeSurah;
  const resumePositionMs =
    typeof saved.resumePositionMs === 'number' && Number.isFinite(saved.resumePositionMs)
      ? Math.max(0, Math.floor(saved.resumePositionMs))
      : 0;

  const hour =
    typeof saved.hour === 'number' && Number.isFinite(saved.hour)
      ? Math.max(0, Math.min(23, Math.floor(saved.hour)))
      : DEFAULT_MORNING_QURAN.hour;
  const minute =
    typeof saved.minute === 'number' && Number.isFinite(saved.minute)
      ? Math.max(0, Math.min(59, Math.floor(saved.minute)))
      : DEFAULT_MORNING_QURAN.minute;
  const durationMinutes =
    typeof saved.durationMinutes === 'number' && Number.isFinite(saved.durationMinutes)
      ? Math.max(5, Math.min(180, Math.floor(saved.durationMinutes)))
      : DEFAULT_MORNING_QURAN.durationMinutes;

  return {
    enabled: hasV2 ? saved.enabled !== false : true,
    hour,
    minute,
    durationMinutes,
    reciterId,
    resumeSurah,
    resumePositionMs,
    lastPlayedDate: typeof saved.lastPlayedDate === 'string' ? saved.lastPlayedDate : undefined,
  };
}

export function saveMorningQuran(config: MorningQuranConfig): void {
  safeWrite(KEYS.morningQuran, {
    ...config,
    hour: Math.max(0, Math.min(23, Math.floor(config.hour ?? 8))),
    minute: Math.max(0, Math.min(59, Math.floor(config.minute ?? 0))),
    durationMinutes: Math.max(5, Math.min(180, Math.floor(config.durationMinutes ?? 30))),
  });
}
