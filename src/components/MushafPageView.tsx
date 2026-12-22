import { memo, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  BASMALA_TEXT,
  getRevelationLabel,
  getSurahMeta,
  stripLeadingBasmala,
  toArabicDigits,
} from '../data/quranMeta';
import type { QuranAyah } from '../types/quran';
import { AyahMedallion, FrameDivider, SurahHeaderCartouche } from './Ornaments';

interface MushafPageViewProps {
  page: number;
  ayahs: QuranAyah[];
  isBookmarkedPage: boolean;
  isSurahPlaying: boolean;
}

interface SurahGroup {
  surahNumber: number;
  surahName: string;
  revelationType: 'Meccan' | 'Medinan';
  ayahCount: number;
  startsHere: boolean;
  ayahs: QuranAyah[];
}

interface FitMetrics {
  fs: number;
  lh: number;
}

/** Cache exact fitted font sizes per page & container dimensions so swiping back/forth is 0ms */
const FIT_CACHE = new Map<string, FitMetrics>();
const MAX_CACHE_ENTRIES = 120;

function cacheFit(key: string, value: FitMetrics) {
  if (FIT_CACHE.size >= MAX_CACHE_ENTRIES) {
    const firstKey = FIT_CACHE.keys().next().value;
    if (firstKey !== undefined) FIT_CACHE.delete(firstKey);
  }
  FIT_CACHE.set(key, value);
}

/**
 * Strictly FIXED, zero-scroll, full-frame Mushaf page.
 * - Maximizes Quranic font size automatically via fast binary search so text fills the entire frame clearly.
 * - Cached layout metrics keep swipes buttery smooth even on older phones.
 * - Text NEVER scrolls vertically (`overflow: hidden`).
 */
export const MushafPageView = memo(function MushafPageView({
  page,
  ayahs,
  isBookmarkedPage,
  isSurahPlaying,
}: MushafPageViewProps) {
  const frameBodyRef = useRef<HTMLDivElement | null>(null);
  const textWrapRef = useRef<HTMLDivElement | null>(null);

  const groups = useMemo<SurahGroup[]>(() => {
    const out: SurahGroup[] = [];
    for (const ayah of ayahs) {
      const sNum = ayah.surah?.number ?? 1;
      const meta = getSurahMeta(sNum);
      let current = out[out.length - 1];
      if (!current || current.surahNumber !== sNum) {
        current = {
          surahNumber: sNum,
          surahName: ayah.surah?.name ?? meta?.name ?? '',
          revelationType: ayah.surah?.revelationType ?? meta?.revelationType ?? 'Meccan',
          ayahCount: ayah.surah?.numberOfAyahs ?? meta?.ayahCount ?? 0,
          startsHere: ayah.numberInSurah === 1,
          ayahs: [],
        };
        out.push(current);
      }
      current.ayahs.push(ayah);
    }
    return out;
  }, [ayahs]);

  const headerSurahNames = useMemo(() => {
    const unique = Array.from(
      new Set(groups.map((g) => g.surahName.replace(/^سُورَةُ\s*/u, '').trim())),
    );
    return unique.join(' · ');
  }, [groups]);

  const currentJuz = ayahs[0]?.juz ?? 1;
  const isOpeningSpread = page === 1 || page === 2;

  const [renderMetrics, setRenderMetrics] = useState<FitMetrics>(() => ({
    fs: isOpeningSpread ? 30 : 22,
    lh: isOpeningSpread ? 2.15 : 1.78,
  }));

  useLayoutEffect(() => {
    const container = frameBodyRef.current;
    const inner = textWrapRef.current;
    if (!container || !inner) return;

    let disposed = false;

    const measure = () => {
      if (disposed) return;
      const availH = container.clientHeight;
      const availW = container.clientWidth;
      if (availH <= 0 || availW <= 0) return;

      // Leave tiny safety breathing room inside border so descenders/diacritics never clip
      const targetH = Math.max(80, availH - 4);
      const cacheKey = `${page}:${Math.round(availW)}:${Math.round(availH)}:${ayahs.length}`;
      const cached = FIT_CACHE.get(cacheKey);
      if (cached) {
        inner.style.fontSize = `${cached.fs}px`;
        inner.style.lineHeight = String(cached.lh);
        setRenderMetrics((prev) =>
          prev.fs === cached.fs && prev.lh === cached.lh ? prev : cached,
        );
        return;
      }

      const lh = isOpeningSpread ? 2.15 : 1.78;
      let low = 11;
      let high = isOpeningSpread ? 48 : 40;
      let best = low;

      inner.style.lineHeight = String(lh);

      // Fast binary search (~7 passes) to find the largest font size that fills the entire frame cleanly
      for (let i = 0; i < 8; i += 1) {
        const mid = (low + high) / 2;
        inner.style.fontSize = `${mid.toFixed(1)}px`;
        if (inner.scrollHeight <= targetH && inner.scrollWidth <= availW + 2) {
          best = mid;
          low = mid;
        } else {
          high = mid;
        }
      }

      // If still slightly tight at min size, tighten line-height gently
      let finalLh = lh;
      let finalFs = Math.floor(best * 10) / 10;
      inner.style.fontSize = `${finalFs}px`;
      if (inner.scrollHeight > targetH) {
        finalLh = 1.56;
        inner.style.lineHeight = String(finalLh);
        while (inner.scrollHeight > targetH && finalFs > 10) {
          finalFs = Math.round((finalFs - 0.5) * 10) / 10;
          inner.style.fontSize = `${finalFs}px`;
        }
      }

      const result: FitMetrics = { fs: finalFs, lh: finalLh };
      inner.style.fontSize = `${result.fs}px`;
      inner.style.lineHeight = String(result.lh);
      cacheFit(cacheKey, result);
      setRenderMetrics((prev) =>
        prev.fs === result.fs && prev.lh === result.lh ? prev : result,
      );
    };

    measure();

    // Re-measure cleanly once Amiri Quran webfont finishes loading
    if (typeof document !== 'undefined' && document.fonts?.ready) {
      document.fonts.ready.then(() => {
        if (!disposed) {
          FIT_CACHE.clear();
          measure();
        }
      });
    }

    let resizeTimer: number | null = null;
    const ro =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            if (resizeTimer) window.clearTimeout(resizeTimer);
            resizeTimer = window.setTimeout(measure, 80);
          })
        : null;
    ro?.observe(container);

    return () => {
      disposed = true;
      if (resizeTimer) window.clearTimeout(resizeTimer);
      ro?.disconnect();
    };
  }, [isOpeningSpread, page, ayahs.length]);

  return (
    <article
      className="mushaf-sheet relative mx-auto w-full h-full max-w-[860px] rounded-sm border p-1 sm:p-2 select-none overflow-hidden"
      style={{
        borderColor: 'var(--border-hairline)',
        WebkitUserSelect: 'none',
        userSelect: 'none',
        WebkitTouchCallout: 'none',
        WebkitTapHighlightColor: 'transparent',
        touchAction: 'none',
      }}
    >
      {/* Classical Bookmark Ribbon draping from top-left edge when saved */}
      {isBookmarkedPage && (
        <div
          className="absolute top-0 left-5 sm:left-8 z-20 pointer-events-none"
          aria-label="الصفحة محفوظة بالعلامة"
        >
          <svg viewBox="0 0 28 54" className="w-5 h-9 sm:w-6 sm:h-11">
            <path
              d="M0 0 H28 V52 L14 41 L0 52 Z"
              fill="var(--accent-brass)"
              opacity="0.94"
            />
            <path
              d="M4 0 V46 M24 0 V46"
              stroke="rgba(255,255,255,0.28)"
              strokeWidth="0.9"
            />
          </svg>
        </div>
      )}

      {/* Inner double-hairline manuscript frame — fills screen edge-to-edge cleanly */}
      <div
        className="border rounded-sm px-2 sm:px-5 py-1.5 sm:py-2.5 h-full flex flex-col justify-between overflow-hidden"
        style={{ borderColor: 'var(--border-frame)' }}
      >
        {/* Compact Page Header Metadata */}
        <header
          className="flex items-center justify-between gap-4 pb-1 mb-1 border-b text-[11px] sm:text-xs font-amiri shrink-0 pointer-events-none"
          style={{
            borderColor: 'var(--border-hairline)',
            color: 'var(--text-secondary)',
          }}
        >
          <span className="truncate">سورة {headerSurahNames}</span>
          <span className="whitespace-nowrap shrink-0 tabular-nums">
            الجزء {toArabicDigits(currentJuz)}
          </span>
        </header>

        {/* STRICTLY FIXED Quranic Script Body — fills full frame width & height */}
        <div
          ref={frameBodyRef}
          className="flex-1 min-h-0 w-full flex flex-col justify-center overflow-hidden pointer-events-none"
        >
          <div
            ref={textWrapRef}
            className="w-full"
            style={{
              fontSize: `${renderMetrics.fs}px`,
              lineHeight: renderMetrics.lh,
            }}
          >
            {groups.map((group) => (
              <section key={`${page}-${group.surahNumber}`} className="mb-1 last:mb-0">
                {group.startsHere && (
                  <>
                    <SurahHeaderCartouche
                      name={group.surahName}
                      surahNumber={group.surahNumber}
                      revelationLabel={getRevelationLabel(group.revelationType)}
                      ayahCount={group.ayahCount}
                    />
                    {group.surahNumber !== 1 && group.surahNumber !== 9 && (
                      <div
                        className="font-quran text-center my-1"
                        style={{
                          fontSize: '0.9em',
                          lineHeight: 1.55,
                          color: 'var(--text-ink)',
                        }}
                      >
                        {BASMALA_TEXT}
                      </div>
                    )}
                  </>
                )}

                <p
                  className={`font-quran ${
                    isOpeningSpread ? 'text-center' : 'mushaf-text-flow'
                  }`}
                  style={{
                    color: 'var(--text-ink)',
                  }}
                >
                  {group.ayahs.map((ayah) => {
                    const displayText = stripLeadingBasmala(
                      ayah.text,
                      group.surahNumber,
                      ayah.numberInSurah,
                    );

                    return (
                      <span key={ayah.number}>
                        {displayText}
                        <AyahMedallion
                          number={ayah.numberInSurah}
                          isPlaying={isSurahPlaying}
                        />{' '}
                      </span>
                    );
                  })}
                </p>
              </section>
            ))}
          </div>
        </div>

        {/* Minimal Compact Page Footer */}
        <footer className="mt-1 pt-0.5 shrink-0 pointer-events-none">
          <FrameDivider />
          <div className="flex items-center justify-between gap-4 text-[10px] sm:text-xs">
            <span
              className="w-16 text-right tabular-nums"
              style={{ color: isBookmarkedPage ? 'var(--accent-brass)' : 'var(--text-muted)' }}
            >
              {isBookmarkedPage ? 'العلامة' : ''}
            </span>

            <div
              className="font-amiri font-bold text-xs sm:text-sm tabular-nums"
              style={{ color: 'var(--text-ink)' }}
              aria-label={`صفحة ${page}`}
            >
              {toArabicDigits(page)}
            </div>

            <span
              className="w-16 text-left tabular-nums"
              style={{ color: 'var(--text-muted)' }}
            >
              حزب {toArabicDigits(Math.ceil((ayahs[0]?.hizbQuarter ?? 1) / 4))}
            </span>
          </div>
        </footer>
      </div>
    </article>
  );
});
