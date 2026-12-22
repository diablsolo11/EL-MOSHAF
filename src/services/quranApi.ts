import type { QuranAyah } from '../types/quran';

const API_BASE = 'https://api.alquran.cloud/v1';

const pageCache = new Map<number, QuranAyah[]>();
const surahCache = new Map<
  number,
  {
    ayahs: QuranAyah[];
    name: string;
    englishName: string;
    revelationType: 'Meccan' | 'Medinan';
    numberOfAyahs: number;
  }
>();
const tafsirCache = new Map<number, string>();
const pageTafsirCache = new Map<number, Record<number, string>>();

/** Compact bundled offline Quran JSON shape generated in public/data/quran-pages.json */
interface OfflineQuranData {
  s: Record<string, [string, number, number]>; // [name, 0=Meccan|1=Medinan, ayahCount]
  p: Record<string, Array<[number, number, number, number, number, string]>>; // [globalNum, numInSurah, surahNum, juz, hizbQuarter, text]
}

let offlineDataPromise: Promise<OfflineQuranData | null> | null = null;
let offlineDataCache: OfflineQuranData | null = null;

function loadOfflineQuran(): Promise<OfflineQuranData | null> {
  if (offlineDataCache) return Promise.resolve(offlineDataCache);
  if (offlineDataPromise) return offlineDataPromise;

  offlineDataPromise = fetch('/data/quran-pages.json')
    .then((res) => {
      if (!res.ok) return null;
      return res.json() as Promise<OfflineQuranData>;
    })
    .then((data) => {
      if (data && data.p && data.s) {
        offlineDataCache = data;
        return data;
      }
      return null;
    })
    .catch(() => null);

  return offlineDataPromise;
}

function hydrateOfflinePage(data: OfflineQuranData, page: number): QuranAyah[] {
  const rows = data.p[String(page)];
  if (!rows || rows.length === 0) return [];
  return rows.map(([number, numberInSurah, surahNum, juz, hizbQuarter, text]) => {
    const meta = data.s[String(surahNum)];
    return {
      number,
      text,
      numberInSurah,
      juz,
      manzil: 1,
      page,
      ruku: 1,
      hizbQuarter,
      sajda: false,
      surah: meta
        ? {
            number: surahNum,
            name: meta[0],
            englishName: '',
            englishNameTranslation: '',
            revelationType: meta[1] === 0 ? 'Meccan' : 'Medinan',
            numberOfAyahs: meta[2],
          }
        : undefined,
    };
  });
}

function readSessionJson<T>(key: string): T | null {
  try {
    const raw = sessionStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function writeSessionJson<T>(key: string, value: T): void {
  try {
    sessionStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

export async function fetchMushafPage(page: number, signal?: AbortSignal): Promise<QuranAyah[]> {
  const safePage = Math.max(1, Math.min(604, Math.floor(page)));

  if (pageCache.has(safePage)) {
    return pageCache.get(safePage)!;
  }

  // 1. Primary source: 100% OFFLINE bundled full Quran (instant 0ms after first load!)
  const offline = await loadOfflineQuran();
  if (offline) {
    const hydrated = hydrateOfflinePage(offline, safePage);
    if (hydrated.length > 0) {
      pageCache.set(safePage, hydrated);
      return hydrated;
    }
  }

  // 2. Session cache fallback
  const cachedSession = readSessionJson<QuranAyah[]>(`mushaf_page_${safePage}`);
  if (cachedSession && cachedSession.length > 0) {
    pageCache.set(safePage, cachedSession);
    return cachedSession;
  }

  // 3. Online API fallback only if local offline bundle is unavailable
  const res = await fetch(`${API_BASE}/page/${safePage}/quran-uthmani`, { signal });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }
  const json = await res.json();
  const ayahs = (json?.data?.ayahs ?? []) as QuranAyah[];
  if (ayahs.length === 0) {
    throw new Error('Empty page response');
  }
  pageCache.set(safePage, ayahs);
  writeSessionJson(`mushaf_page_${safePage}`, ayahs);
  return ayahs;
}

export async function fetchSurah(surahNumber: number, signal?: AbortSignal) {
  const safeNum = Math.max(1, Math.min(114, Math.floor(surahNumber)));

  if (surahCache.has(safeNum)) {
    return surahCache.get(safeNum)!;
  }

  const offline = await loadOfflineQuran();
  if (offline && offline.s[String(safeNum)]) {
    const meta = offline.s[String(safeNum)];
    const ayahs: QuranAyah[] = [];
    for (let p = 1; p <= 604; p += 1) {
      const rows = offline.p[String(p)];
      if (!rows) continue;
      for (const row of rows) {
        if (row[2] === safeNum) {
          ayahs.push({
            number: row[0],
            text: row[5],
            numberInSurah: row[1],
            juz: row[3],
            manzil: 1,
            page: p,
            ruku: 1,
            hizbQuarter: row[4],
            sajda: false,
            surah: {
              number: safeNum,
              name: meta[0],
              englishName: '',
              englishNameTranslation: '',
              revelationType: meta[1] === 0 ? 'Meccan' : 'Medinan',
              numberOfAyahs: meta[2],
            },
          });
        }
      }
    }
    if (ayahs.length > 0) {
      const payload = {
        ayahs,
        name: meta[0],
        englishName: '',
        revelationType: (meta[1] === 0 ? 'Meccan' : 'Medinan') as 'Meccan' | 'Medinan',
        numberOfAyahs: meta[2],
      };
      surahCache.set(safeNum, payload);
      return payload;
    }
  }

  const cacheKey = `mushaf_surah_${safeNum}`;
  const cachedSession = readSessionJson<{
    ayahs: QuranAyah[];
    name: string;
    englishName: string;
    revelationType: 'Meccan' | 'Medinan';
    numberOfAyahs: number;
  }>(cacheKey);
  if (cachedSession && cachedSession.ayahs.length > 0) {
    surahCache.set(safeNum, cachedSession);
    return cachedSession;
  }

  const res = await fetch(`${API_BASE}/surah/${safeNum}/quran-uthmani`, { signal });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }
  const json = await res.json();
  const data = json?.data;
  const ayahs: QuranAyah[] = (data?.ayahs ?? []).map((a: QuranAyah) => ({
    ...a,
    surah: {
      number: data.number,
      name: data.name,
      englishName: data.englishName,
      englishNameTranslation: data.englishNameTranslation,
      revelationType: data.revelationType,
      numberOfAyahs: data.numberOfAyahs,
    },
  }));

  const payload = {
    ayahs,
    name: data.name as string,
    englishName: data.englishName as string,
    revelationType: data.revelationType as 'Meccan' | 'Medinan',
    numberOfAyahs: data.numberOfAyahs as number,
  };

  surahCache.set(safeNum, payload);
  writeSessionJson(cacheKey, payload);
  return payload;
}

export async function fetchAyahTafsir(
  globalAyahNumber: number,
  signal?: AbortSignal,
): Promise<string> {
  if (tafsirCache.has(globalAyahNumber)) {
    return tafsirCache.get(globalAyahNumber)!;
  }

  const res = await fetch(`${API_BASE}/ayah/${globalAyahNumber}/ar.muyassar`, { signal });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }
  const json = await res.json();
  const text = (json?.data?.text ?? '') as string;
  if (text) {
    tafsirCache.set(globalAyahNumber, text);
  }
  return text;
}

export async function fetchPageTafsirMap(
  page: number,
  signal?: AbortSignal,
): Promise<Record<number, string>> {
  if (pageTafsirCache.has(page)) {
    return pageTafsirCache.get(page)!;
  }
  const res = await fetch(`${API_BASE}/page/${page}/ar.muyassar`, { signal });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }
  const json = await res.json();
  const ayahs = (json?.data?.ayahs ?? []) as Array<{ number: number; text: string }>;
  const map: Record<number, string> = {};
  for (const a of ayahs) {
    map[a.number] = a.text;
    tafsirCache.set(a.number, a.text);
  }
  pageTafsirCache.set(page, map);
  return map;
}
