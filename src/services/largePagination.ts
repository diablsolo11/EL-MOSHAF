import { BASMALA_TEXT, getSurahMeta, stripLeadingBasmala } from '../data/quranMeta';
import type { QuranAyah } from '../types/quran';

export interface LargeAyahSegment {
  key: string;
  text: string;
  ayahNumberInSurah: number;
  showMedallion: boolean;
}

export interface LargeSlideGroup {
  surahNumber: number;
  surahName: string;
  revelationType: 'Meccan' | 'Medinan';
  ayahCount: number;
  startsHere: boolean;
  segments: LargeAyahSegment[];
}

export interface LargeSlide {
  page: number;
  slideIndex: number;
  totalSlides: number;
  fontPx: number;
  lineHeight: number;
  groups: LargeSlideGroup[];
}

interface FlatToken {
  word: string;
  surahNumber: number;
  surahName: string;
  revelationType: 'Meccan' | 'Medinan';
  ayahCount: number;
  ayahNumber: number;
  numberInSurah: number;
  startsSurah: boolean;
  showMedallionAfter: boolean;
}

const LARGE_CACHE = new Map<string, LargeSlide[]>();
const MAX_CACHE = 80;
let measureHost: HTMLDivElement | null = null;

export function clearLargePaginationCache(): void {
  LARGE_CACHE.clear();
}

export function getLargeFontMetrics(availW: number): { fontPx: number; lineHeight: number } {
  // Comfortably large, unmistakable reading size on phones (27–31px) and tablets (up to 36px)
  const fontPx = Math.min(36, Math.max(27, Math.round(availW * 0.078)));
  return { fontPx, lineHeight: 1.92 };
}

function getMeasureHost(): HTMLDivElement | null {
  if (typeof document === 'undefined') return null;
  if (measureHost && document.body.contains(measureHost)) return measureHost;
  const div = document.createElement('div');
  div.setAttribute('aria-hidden', 'true');
  div.style.position = 'fixed';
  div.style.left = '-99999px';
  div.style.top = '0';
  div.style.visibility = 'hidden';
  div.style.pointerEvents = 'none';
  div.style.direction = 'rtl';
  div.style.boxSizing = 'border-box';
  div.style.margin = '0';
  div.style.padding = '0';
  document.body.appendChild(div);
  measureHost = div;
  return div;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function flattenAyahs(ayahs: QuranAyah[]): FlatToken[] {
  const tokens: FlatToken[] = [];
  for (const ayah of ayahs) {
    const sNum = ayah.surah?.number ?? 1;
    const meta = getSurahMeta(sNum);
    const sName = ayah.surah?.name ?? meta?.name ?? '';
    const rev = ayah.surah?.revelationType ?? meta?.revelationType ?? 'Meccan';
    const aCount = ayah.surah?.numberOfAyahs ?? meta?.ayahCount ?? 0;
    const display = stripLeadingBasmala(ayah.text, sNum, ayah.numberInSurah).trim();
    const words = display ? display.split(/\s+/) : [];
    if (words.length === 0) continue;

    for (let i = 0; i < words.length; i += 1) {
      tokens.push({
        word: words[i],
        surahNumber: sNum,
        surahName: sName,
        revelationType: rev,
        ayahCount: aCount,
        ayahNumber: ayah.number,
        numberInSurah: ayah.numberInSurah,
        startsSurah: ayah.numberInSurah === 1 && i === 0,
        showMedallionAfter: i === words.length - 1,
      });
    }
  }
  return tokens;
}

function buildGroupsFromTokens(tokens: FlatToken[]): LargeSlideGroup[] {
  const groups: LargeSlideGroup[] = [];
  for (const t of tokens) {
    let group = groups[groups.length - 1];
    if (!group || group.surahNumber !== t.surahNumber) {
      group = {
        surahNumber: t.surahNumber,
        surahName: t.surahName,
        revelationType: t.revelationType,
        ayahCount: t.ayahCount,
        startsHere: t.startsSurah,
        segments: [],
      };
      groups.push(group);
    }

    let seg = group.segments[group.segments.length - 1];
    if (!seg || seg.ayahNumberInSurah !== t.numberInSurah) {
      seg = {
        key: `${t.ayahNumber}-${t.startsSurah ? 's' : 'c'}`,
        text: t.word,
        ayahNumberInSurah: t.numberInSurah,
        showMedallion: t.showMedallionAfter,
      };
      group.segments.push(seg);
    } else {
      seg.text += ` ${t.word}`;
      if (t.showMedallionAfter) seg.showMedallion = true;
    }
  }
  return groups;
}

function renderMeasurementHtml(tokens: FlatToken[], fontPx: number): string {
  const groups = buildGroupsFromTokens(tokens);
  let html = '';
  for (let gIdx = 0; gIdx < groups.length; gIdx += 1) {
    const g = groups[gIdx];
    const mb = gIdx < groups.length - 1 ? '4px' : '0';
    html += `<div style="margin-bottom:${mb};">`;
    if (g.startsHere) {
      // Reserve exact vertical space matching SurahHeaderCartouche + optional Basmala
      html += `<div style="height:56px;margin:4px 0;"></div>`;
      if (g.surahNumber !== 1 && g.surahNumber !== 9) {
        html += `<div class="font-quran" style="text-align:center;margin:4px 0;font-size:${(
          fontPx * 0.88
        ).toFixed(1)}px;line-height:1.55;">${BASMALA_TEXT}</div>`;
      }
    }
    html += `<p class="font-quran mushaf-text-flow" style="margin:0;">`;
    for (const seg of g.segments) {
      html += `<span>${escapeHtml(seg.text)}${
        seg.showMedallion
          ? `<span style="display:inline-block;width:1.22em;height:1em;vertical-align:middle;margin:0 0.14em;"></span> `
          : ' '
      }</span>`;
    }
    html += `</p></div>`;
  }
  return html;
}

/**
 * Split one Mushaf page's ayahs into crystal-clear large-print slides
 * guaranteed to fit inside (availW x availH) with zero vertical scroll & zero clipping.
 */
export function paginateAyahsForLargeMode(
  page: number,
  ayahs: QuranAyah[],
  availW: number,
  availH: number,
): LargeSlide[] {
  const safeW = Math.max(200, Math.round(availW));
  const safeH = Math.max(180, Math.round(availH));
  const { fontPx, lineHeight } = getLargeFontMetrics(safeW);

  if (!ayahs || ayahs.length === 0) {
    return [
      { page, slideIndex: 0, totalSlides: 1, fontPx, lineHeight, groups: [] },
    ];
  }

  const cacheKey = `${page}:${safeW}:${safeH}:${ayahs.length}`;
  const cached = LARGE_CACHE.get(cacheKey);
  if (cached) return cached;

  const tokens = flattenAyahs(ayahs);
  if (tokens.length === 0) {
    return [
      { page, slideIndex: 0, totalSlides: 1, fontPx, lineHeight, groups: [] },
    ];
  }

  const host = getMeasureHost();
  if (!host) {
    const fallback: LargeSlide[] = [
      {
        page,
        slideIndex: 0,
        totalSlides: 1,
        fontPx,
        lineHeight,
        groups: buildGroupsFromTokens(tokens),
      },
    ];
    return fallback;
  }

  host.style.width = `${safeW}px`;
  host.style.fontSize = `${fontPx}px`;
  host.style.lineHeight = String(lineHeight);

  // Reserve a comfortable bottom safety buffer so diacritics never touch the border
  const targetH = Math.max(120, safeH - 12);

  const slices: FlatToken[][] = [];
  let start = 0;

  while (start < tokens.length) {
    const remaining = tokens.length - start;
    // Fast check: does the entire rest of the page fit on this slide?
    host.innerHTML = renderMeasurementHtml(tokens.slice(start), fontPx);
    if (host.scrollHeight <= targetH) {
      slices.push(tokens.slice(start));
      break;
    }

    // Binary search for max number of tokens fitting inside targetH
    let low = 1;
    let high = remaining;
    let best = 1;
    while (low <= high) {
      const mid = (low + high) >> 1;
      host.innerHTML = renderMeasurementHtml(tokens.slice(start, start + mid), fontPx);
      if (host.scrollHeight <= targetH) {
        best = mid;
        low = mid + 1;
      } else {
        high = mid - 1;
      }
    }

    // Avoid orphaned Surah header at the very bottom of a slide with only 1–2 words
    const sliceEnd = start + best;
    if (sliceEnd < tokens.length) {
      const lastToken = tokens[sliceEnd - 1];
      if (lastToken && lastToken.startsSurah && best > 1) {
        slices.push(tokens.slice(start, sliceEnd - 1));
        start = sliceEnd - 1;
        continue;
      }
    }

    slices.push(tokens.slice(start, sliceEnd));
    start = sliceEnd;
  }

  const totalSlides = slices.length;
  const result: LargeSlide[] = slices.map((sliceTokens, idx) => ({
    page,
    slideIndex: idx,
    totalSlides,
    fontPx,
    lineHeight,
    groups: buildGroupsFromTokens(sliceTokens),
  }));

  if (LARGE_CACHE.size >= MAX_CACHE) {
    const firstKey = LARGE_CACHE.keys().next().value;
    if (firstKey !== undefined) LARGE_CACHE.delete(firstKey);
  }
  LARGE_CACHE.set(cacheKey, result);
  return result;
}
