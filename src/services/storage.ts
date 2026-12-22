import type { BookmarkItem, LastReadState, ReaderSettings, SavedBookmark } from '../types/quran';

const KEYS = {
  settings: 'mushaf_settings_v1',
  bookmarks: 'mushaf_bookmarks_v1',
  savedBookmark: 'mushaf_saved_bookmark_v1',
  lastRead: 'mushaf_last_read_v1',
  readPages: 'mushaf_read_pages_v1',
};

export const DEFAULT_SETTINGS: ReaderSettings = {
  theme: 'parchment',
  readingMode: 'page',
  fontSize: 28,
  reciterId: 'ar.alafasy',
  showInlineTranslation: false,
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
  return { ...DEFAULT_SETTINGS, ...safeRead<Partial<ReaderSettings>>(KEYS.settings, {}) };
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
