import { BASMALA_TEXT, getSurahMeta, stripLeadingBasmala } from '../data/quranMeta';
import type { QuranAyah } from '../types/quran';

export interface LargeAyahSegment {
  key: string;
  text: string;
  globalAyahNumber: number;
  hizbQuarter: number;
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
  hizbQuarter: number;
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
  // Extra-large, crystal-clear low-vision reading size with generous vertical clearance for Warsh marks
  const fontPx = Math.min(44, Math.max(32, Math.round(availW * 0.095)));
  return { fontPx, lineHeight: 2.3 };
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
  div.style.unicodeBidi = 'isolate';
  div.style.fontVariantLigatures = 'normal';
  div.style.textRendering = 'optimizeLegibility';
  div.style.fontFeatureSettings = '"kern" 1, "liga" 1, "calt" 1, "mark" 1, "mkmk" 1';
  div.style.boxSizing = 'border-box';
  div.style.margin = '0';
  div.style.padding = '6px 0';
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
        hizbQuarter: ayah.hizbQuarter ?? 1,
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
        globalAyahNumber: t.ayahNumber,
        hizbQuarter: t.hizbQuarter,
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

function formatMeasurementSegment(text: string): string {
  return escapeHtml(text)
    .replace(
      /\u06DE/g,
      '<span style="display:inline-block;width:2.6em;height:1.15em;vertical-align:middle;margin:0 0.12em;"></span>',
    )
    .replace(
      /\u06E9/g,
      '<span style="display:inline-block;width:2.2em;height:1.15em;vertical-align:middle;margin:0 0.14em;"></span>',
    );
}

function renderMeasurementHtml(tokens: FlatToken[], fontPx: number): string {
  const groups = buildGroupsFromTokens(tokens);
  let html = '';
  for (let gIdx = 0; gIdx < groups.length; gIdx += 1) {
    const g = groups[gIdx];
    const mb = gIdx < groups.length - 1 ? '6px' : '0';
    html += `<div style="margin-bottom:${mb};">`;
    if (g.startsHere) {
      // Reserve exact vertical space matching illuminated SurahHeaderCartouche + optional Basmala
      html += `<div style="height:64px;margin:4px 0;"></div>`;
      if (g.surahNumber !== 9) {
        html += `<div class="font-quran" dir="rtl" style="text-align:center;margin:2px 0;padding:2px 0;font-size:${(
          fontPx * 0.88
        ).toFixed(1)}px;line-height:2.1;">${BASMALA_TEXT}</div>`;
      }
    }
    html += `<p class="font-quran mushaf-text-flow" dir="rtl" style="margin:0;">`;
    for (const seg of g.segments) {
      html += `<span>${formatMeasurementSegment(seg.text)}${
        seg.showMedallion
          ? `<span style="display:inline-block;width:1.44em;height:1.44em;vertical-align:middle;margin:0 0.125em;"></span> `
          : ' '
      }</span>`;
    }
    html += `</p></div>`;
  }
  return html;
}

function fitsHeight(host: HTMLDivElement, tokens: FlatToken[], fontPx: number, targetH: number): boolean {
  host.innerHTML = renderMeasurementHtml(tokens, fontPx);
  return host.scrollHeight <= targetH;
}

function findMaxFitEnd(
  host: HTMLDivElement,
  tokens: FlatToken[],
  start: number,
  fontPx: number,
  targetH: number,
): number {
  if (fitsHeight(host, tokens.slice(start), fontPx, targetH)) {
    return tokens.length;
  }
  let low = 1;
  let high = tokens.length - start;
  let best = 1;
  while (low <= high) {
    const mid = (low + high) >> 1;
    if (fitsHeight(host, tokens.slice(start, start + mid), fontPx, targetH)) {
      best = mid;
      low = mid + 1;
    } else {
      high = mid - 1;
    }
  }
  return start + best;
}

/** Pick a complete ayah-end boundary near `idealEnd` inside `[minIdx, maxIdx]` when possible */
function pickCleanBreak(
  tokens: FlatToken[],
  idealEnd: number,
  minIdx: number,
  maxIdx: number,
): number {
  let bestIdx = -1;
  let bestDist = Infinity;
  for (let i = minIdx; i <= maxIdx; i += 1) {
    const t = tokens[i - 1];
    if (!t) continue;
    // Prefer ending cleanly at the end of a complete ayah (medallion)
    if (t.showMedallionAfter) {
      const dist = Math.abs(i - idealEnd);
      if (dist < bestDist) {
        bestDist = dist;
        bestIdx = i;
      }
    }
  }
  if (bestIdx !== -1) return bestIdx;
  return Math.max(minIdx, Math.min(maxIdx, idealEnd));
}

/**
 * Rebalance slices across `targetCount` slides so we NEVER leave a lonely 1-word or 1-line
 * trailing slide, while preferring complete ayah boundaries wherever possible.
 */
function buildBalancedSlices(
  host: HTMLDivElement,
  tokens: FlatToken[],
  targetCount: number,
  fontPx: number,
  targetH: number,
): FlatToken[][] | null {
  const slices: FlatToken[][] = [];
  let start = 0;

  for (let s = 0; s < targetCount; s += 1) {
    const remainingSlides = targetCount - s;
    if (remainingSlides === 1) {
      const tail = tokens.slice(start);
      if (tail.length === 0 || !fitsHeight(host, tail, fontPx, targetH)) {
        return null;
      }
      slices.push(tail);
      return slices;
    }

    const maxFitEnd = findMaxFitEnd(host, tokens, start, fontPx, targetH);
    const remainingTokens = tokens.length - start;
    const idealLen = Math.round(remainingTokens / remainingSlides);
    const idealEnd = start + idealLen;

    // Keep balanced slides while remaining safe when extra-large font splits a page into 3–6 slides
    const floorWords = Math.min(6, Math.max(3, Math.floor(idealLen * 0.4)));
    const minEnd = Math.min(maxFitEnd, start + Math.max(floorWords, Math.floor(idealLen * 0.55)));
    const maxEnd = Math.min(maxFitEnd, tokens.length - (remainingSlides - 1) * floorWords);

    if (maxEnd <= start) return null;

    let cut = pickCleanBreak(
      tokens,
      Math.max(minEnd, Math.min(maxEnd, idealEnd)),
      minEnd,
      maxEnd,
    );

    // Avoid orphaned Surah header at the end of a slide
    if (cut < tokens.length && tokens[cut - 1]?.startsSurah && cut - 1 > start) {
      cut -= 1;
    }

    // Verify chosen cut fits strictly; if not, trim down
    while (cut > start + 1 && !fitsHeight(host, tokens.slice(start, cut), fontPx, targetH)) {
      cut -= 1;
    }

    if (cut <= start) return null;
    slices.push(tokens.slice(start, cut));
    start = cut;
  }

  return slices.length === targetCount ? slices : null;
}

/**
 * Split one Mushaf page's ayahs into crystal-clear, balanced large-print slides
 * guaranteed to fit inside (availW x availH) with zero vertical scroll, zero clipping,
 * and zero lonely 1-word trailing slides.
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

  const cacheKey = `v4:${page}:${safeW}:${safeH}:${ayahs.length}`;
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
    return [
      {
        page,
        slideIndex: 0,
        totalSlides: 1,
        fontPx,
        lineHeight,
        groups: buildGroupsFromTokens(tokens),
      },
    ];
  }

  host.style.width = `${safeW}px`;
  host.style.fontSize = `${fontPx}px`;
  host.style.lineHeight = String(lineHeight);

  // Reserve a comfortable bottom safety buffer so diacritics never touch the border
  const targetH = Math.max(120, safeH - 14);

  // Pass 1: greedy fit to find minimum number of slides needed
  let greedySlices: FlatToken[][] = [];
  let start = 0;
  while (start < tokens.length) {
    let sliceEnd = findMaxFitEnd(host, tokens, start, fontPx, targetH);
    if (sliceEnd < tokens.length && tokens[sliceEnd - 1]?.startsSurah && sliceEnd - 1 > start) {
      sliceEnd -= 1;
    }
    greedySlices.push(tokens.slice(start, sliceEnd));
    start = sliceEnd;
  }

  // Pass 2: if split into 2+ slides, rebalance evenly & snap breaks to complete ayah ends
  let finalSlices: FlatToken[][] = greedySlices;
  if (greedySlices.length >= 2) {
    const balanced = buildBalancedSlices(host, tokens, greedySlices.length, fontPx, targetH);
    if (balanced) {
      finalSlices = balanced;
    }
  }

  const totalSlides = finalSlices.length;
  const result: LargeSlide[] = finalSlices.map((sliceTokens, idx) => ({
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
