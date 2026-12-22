import type { QuranAyah } from '../types/quran';
import { RECITERS } from '../data/quranMeta';

const API_BASE = 'https://api.alquran.cloud/v1';

const pageCache = new Map<number, QuranAyah[]>();
const surahCache = new Map<number, { ayahs: QuranAyah[]; name: string; englishName: string; revelationType: 'Meccan' | 'Medinan'; numberOfAyahs: number }>();
const tafsirCache = new Map<number, string>();
const pageTafsirCache = new Map<number, Record<number, string>>();

const AL_FATIHAH_FALLBACK: QuranAyah[] = [
  {
    number: 1,
    text: 'بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ',
    numberInSurah: 1,
    juz: 1,
    manzil: 1,
    page: 1,
    ruku: 1,
    hizbQuarter: 1,
    sajda: false,
    surah: {
      number: 1,
      name: 'سُورَةُ ٱلْفَاتِحَةِ',
      englishName: 'Al-Faatiha',
      englishNameTranslation: 'The Opening',
      revelationType: 'Meccan',
      numberOfAyahs: 7,
    },
  },
  {
    number: 2,
    text: 'ٱلْحَمْدُ لِلَّهِ رَبِّ ٱلْعَٰلَمِينَ',
    numberInSurah: 2,
    juz: 1,
    manzil: 1,
    page: 1,
    ruku: 1,
    hizbQuarter: 1,
    sajda: false,
    surah: {
      number: 1,
      name: 'سُورَةُ ٱلْفَاتِحَةِ',
      englishName: 'Al-Faatiha',
      englishNameTranslation: 'The Opening',
      revelationType: 'Meccan',
      numberOfAyahs: 7,
    },
  },
  {
    number: 3,
    text: 'ٱلرَّحْمَٰنِ ٱلرَّحِيمِ',
    numberInSurah: 3,
    juz: 1,
    manzil: 1,
    page: 1,
    ruku: 1,
    hizbQuarter: 1,
    sajda: false,
    surah: {
      number: 1,
      name: 'سُورَةُ ٱلْفَاتِحَةِ',
      englishName: 'Al-Faatiha',
      englishNameTranslation: 'The Opening',
      revelationType: 'Meccan',
      numberOfAyahs: 7,
    },
  },
  {
    number: 4,
    text: 'مَٰلِكِ يَوْمِ ٱلدِّينِ',
    numberInSurah: 4,
    juz: 1,
    manzil: 1,
    page: 1,
    ruku: 1,
    hizbQuarter: 1,
    sajda: false,
    surah: {
      number: 1,
      name: 'سُورَةُ ٱلْفَاتِحَةِ',
      englishName: 'Al-Faatiha',
      englishNameTranslation: 'The Opening',
      revelationType: 'Meccan',
      numberOfAyahs: 7,
    },
  },
  {
    number: 5,
    text: 'إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ',
    numberInSurah: 5,
    juz: 1,
    manzil: 1,
    page: 1,
    ruku: 1,
    hizbQuarter: 1,
    sajda: false,
    surah: {
      number: 1,
      name: 'سُورَةُ ٱلْفَاتِحَةِ',
      englishName: 'Al-Faatiha',
      englishNameTranslation: 'The Opening',
      revelationType: 'Meccan',
      numberOfAyahs: 7,
    },
  },
  {
    number: 6,
    text: 'ٱهْدِنَا ٱلصِّرَٰطَ ٱلْمُسْتَقِيمَ',
    numberInSurah: 6,
    juz: 1,
    manzil: 1,
    page: 1,
    ruku: 1,
    hizbQuarter: 1,
    sajda: false,
    surah: {
      number: 1,
      name: 'سُورَةُ ٱلْفَاتِحَةِ',
      englishName: 'Al-Faatiha',
      englishNameTranslation: 'The Opening',
      revelationType: 'Meccan',
      numberOfAyahs: 7,
    },
  },
  {
    number: 7,
    text: 'صِرَٰطَ ٱلَّذِينَ أَنْعَمْتَ عَلَيْهِمْ غَيْرِ ٱلْمَغْضُوبِ عَلَيْهِمْ وَلَا ٱلضَّآلِّينَ',
    numberInSurah: 7,
    juz: 1,
    manzil: 1,
    page: 1,
    ruku: 1,
    hizbQuarter: 1,
    sajda: false,
    surah: {
      number: 1,
      name: 'سُورَةُ ٱلْفَاتِحَةِ',
      englishName: 'Al-Faatiha',
      englishNameTranslation: 'The Opening',
      revelationType: 'Meccan',
      numberOfAyahs: 7,
    },
  },
];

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

  const cachedSession = readSessionJson<QuranAyah[]>(`mushaf_page_${safePage}`);
  if (cachedSession && cachedSession.length > 0) {
    pageCache.set(safePage, cachedSession);
    return cachedSession;
  }

  try {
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
  } catch (err) {
    if (safePage === 1) {
      return AL_FATIHAH_FALLBACK;
    }
    throw err;
  }
}

export async function fetchSurah(surahNumber: number, signal?: AbortSignal) {
  const safeNum = Math.max(1, Math.min(114, Math.floor(surahNumber)));

  if (surahCache.has(safeNum)) {
    return surahCache.get(safeNum)!;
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

  try {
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
  } catch (err) {
    if (safeNum === 1) {
      return {
        ayahs: AL_FATIHAH_FALLBACK,
        name: 'سُورَةُ ٱلْفَاتِحَةِ',
        englishName: 'Al-Faatiha',
        revelationType: 'Meccan' as const,
        numberOfAyahs: 7,
      };
    }
    throw err;
  }
}

export async function fetchAyahTafsir(globalAyahNumber: number, signal?: AbortSignal): Promise<string> {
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

export async function fetchPageTafsirMap(page: number, signal?: AbortSignal): Promise<Record<number, string>> {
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

export function getSurahAudioUrl(surahNumber: number, reciterId: string): string {
  const safeNum = Math.max(1, Math.min(114, Math.floor(surahNumber)));
  const padded = String(safeNum).padStart(3, '0');
  const reciter = RECITERS.find((r) => r.id === reciterId) ?? RECITERS[0];
  return `${reciter.mp3BaseUrl}/${padded}.mp3`;
}
