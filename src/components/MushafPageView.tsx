import { memo, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  BASMALA_TEXT,
  getRevelationLabel,
  getSurahMeta,
  stripLeadingBasmala,
  toArabicDigits,
} from '../data/quranMeta';
import {
  collectPageMarkerBadges,
  getQuarterStartMarker,
  resolveRubSymbolMarker,
  type MushafMarkerKind,
} from '../data/quranMarkers';
import type { FontScaleMode, QuranAyah } from '../types/quran';
import type { LargeSlide } from '../services/largePagination';
import {
  AyahMedallion,
  FrameDivider,
  MushafDivisionMark,
  MushafSajdaMark,
  PageFrameMarkerBadge,
  SurahHeaderCartouche,
} from './Ornaments';

interface MushafPageViewProps {
  page: number;
  ayahs: QuranAyah[];
  isBookmarkedPage: boolean;
  fontScale: FontScaleMode;
  largeSlide?: LargeSlide;
}

const FONT_SCALE_FACTORS: Record<FontScaleMode, number> = {
  small: 0.78,
  medium: 0.94,
  large: 1.0,
};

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

/** Renders verse text while replacing raw `۞` and `۩` markers with crisp Mushaf ornaments */
function renderAyahTextWithMarkers(
  text: string,
  globalAyahNumber: number,
  hizbQuarter: number,
): ReactNode {
  if (!text.includes('\u06DE') && !text.includes('\u06E9')) {
    return text;
  }

  const parts = text.split(/(\u06DE|\u06E9)/g);
  return parts.map((part, idx) => {
    if (part === '\u06DE') {
      const badge = resolveRubSymbolMarker(globalAyahNumber, hizbQuarter);
      return (
        <MushafDivisionMark
          key={`div-${globalAyahNumber}-${idx}`}
          kind={badge.kind as Exclude<MushafMarkerKind, 'sajda'>}
          label={badge.shortLabel}
        />
      );
    }
    if (part === '\u06E9') {
      return <MushafSajdaMark key={`sajda-${globalAyahNumber}-${idx}`} />;
    }
    return part;
  });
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
  fontScale,
  largeSlide,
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
    const sourceNames = largeSlide
      ? largeSlide.groups.map((g) => g.surahName)
      : groups.map((g) => g.surahName);
    const unique = Array.from(
      new Set(sourceNames.map((n) => n.replace(/^سُورَةُ\s*/u, '').trim())),
    );
    return unique.join(' · ');
  }, [groups, largeSlide]);

  const activeHizbQuarter =
    largeSlide?.groups[0]?.segments[0]?.hizbQuarter ?? ayahs[0]?.hizbQuarter ?? 1;
  const currentHizb = Math.max(1, Math.ceil(activeHizbQuarter / 4));

  const pageMarkers = useMemo(() => {
    if (largeSlide) {
      const items = largeSlide.groups.flatMap((g) =>
        g.segments.map((seg) => ({
          globalAyahNumber: seg.globalAyahNumber,
          hizbQuarter: seg.hizbQuarter,
          text: seg.text,
        })),
      );
      return collectPageMarkerBadges(items);
    }
    return collectPageMarkerBadges(
      ayahs.map((a) => ({
        globalAyahNumber: a.number,
        hizbQuarter: a.hizbQuarter ?? 1,
        text: a.text,
      })),
    );
  }, [ayahs, largeSlide]);

  const isOpeningSpread = page === 1 || page === 2;

  const [renderMetrics, setRenderMetrics] = useState<FitMetrics>(() => ({
    fs: isOpeningSpread ? 28 : 20,
    lh: isOpeningSpread ? 2.35 : 2.3,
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

      // Leave generous vertical breathing room inside border so tall Warsh marks and descenders never clip
      const targetH = Math.max(80, availH - 8);

      if (largeSlide) {
        // Large-print paginated mode: keep big readable font, only clamp gently if a glyph overflows by a few px
        let safeFs = largeSlide.fontPx;
        inner.style.lineHeight = String(largeSlide.lineHeight);
        inner.style.fontSize = `${safeFs}px`;
        while (
          (inner.scrollHeight > targetH || inner.scrollWidth > availW + 2) &&
          safeFs > 20
        ) {
          safeFs = Math.round((safeFs - 0.5) * 10) / 10;
          inner.style.fontSize = `${safeFs}px`;
        }
        const res: FitMetrics = { fs: safeFs, lh: largeSlide.lineHeight };
        setRenderMetrics((prev) =>
          prev.fs === res.fs && prev.lh === res.lh ? prev : res,
        );
        return;
      }

      const cacheKey = `v4:${page}:${Math.round(availW)}:${Math.round(availH)}:${ayahs.length}:${fontScale}`;
      const cached = FIT_CACHE.get(cacheKey);
      if (cached) {
        inner.style.fontSize = `${cached.fs}px`;
        inner.style.lineHeight = String(cached.lh);
        setRenderMetrics((prev) =>
          prev.fs === cached.fs && prev.lh === cached.lh ? prev : cached,
        );
        return;
      }

      const lh = isOpeningSpread ? 2.35 : 2.3;
      let low = 9.5;
      let high = isOpeningSpread ? 46 : 38;
      let best = low;

      inner.style.lineHeight = String(lh);

      // Fast binary search (~8 passes) to find the largest font size that fits inside the frame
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

      // If still slightly tight at min size, tighten line-height gently without allowing diacritics to collide
      let finalLh = lh;
      let maxFitFs = Math.floor(best * 10) / 10;
      inner.style.fontSize = `${maxFitFs}px`;
      if (inner.scrollHeight > targetH) {
        finalLh = 2.05;
        inner.style.lineHeight = String(finalLh);
        while (inner.scrollHeight > targetH && maxFitFs > 9.5) {
          maxFitFs = Math.round((maxFitFs - 0.5) * 10) / 10;
          inner.style.fontSize = `${maxFitFs}px`;
        }
      }

      // Apply user preference (small / medium / large) strictly BELOW maxFitFs so text NEVER overflows!
      const factor = FONT_SCALE_FACTORS[fontScale] ?? 0.89;
      let finalFs = Math.max(10, Math.floor(maxFitFs * factor * 10) / 10);
      inner.style.fontSize = `${finalFs}px`;
      inner.style.lineHeight = String(finalLh);

      // Final hard safety clamp against rounding or ligature expansion
      while (
        (inner.scrollHeight > targetH || inner.scrollWidth > availW + 2) &&
        finalFs > 10
      ) {
        finalFs = Math.round((finalFs - 0.4) * 10) / 10;
        inner.style.fontSize = `${finalFs}px`;
      }

      const result: FitMetrics = { fs: finalFs, lh: finalLh };
      cacheFit(cacheKey, result);
      setRenderMetrics((prev) =>
        prev.fs === result.fs && prev.lh === result.lh ? prev : result,
      );
    };

    measure();

    // Re-measure cleanly once Amiri Quran webfont finishes loading
    if (typeof document !== 'undefined' && document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        if (!disposed) {
          FIT_CACHE.clear();
          measure();
        }
      });
    }

    let resizeTimer: number | null = null;
    const scheduleMeasure = () => {
      if (resizeTimer) window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(measure, 80);
    };

    const ro =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(scheduleMeasure)
        : null;
    if (ro) {
      ro.observe(container);
    } else {
      window.addEventListener('resize', scheduleMeasure);
    }

    return () => {
      disposed = true;
      if (resizeTimer) window.clearTimeout(resizeTimer);
      if (ro) {
        ro.disconnect();
      } else {
        window.removeEventListener('resize', scheduleMeasure);
      }
    };
  }, [isOpeningSpread, page, ayahs.length, fontScale, largeSlide]);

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
        {/* Compact Page Header Metadata & Mushaf Frame Marker Badges */}
        <header
          className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 pb-1 mb-1 border-b text-[11px] sm:text-xs font-amiri shrink-0 pointer-events-none"
          style={{
            borderColor: 'var(--border-hairline)',
            color: 'var(--text-secondary)',
          }}
        >
          <span className="truncate max-w-[65%] sm:max-w-none">سورة {headerSurahNames}</span>
          {pageMarkers.length > 0 && (
            <div className="flex items-center justify-center gap-1 flex-wrap order-3 sm:order-2 w-full sm:w-auto">
              {pageMarkers.map((m) => (
                <PageFrameMarkerBadge
                  key={`${m.kind}-${m.shortLabel}`}
                  kind={m.kind}
                  label={m.label}
                />
              ))}
            </div>
          )}
          <span className="whitespace-nowrap shrink-0 tabular-nums order-2 sm:order-3">
            الحزب {toArabicDigits(currentHizb)}
          </span>
        </header>

        {/* STRICTLY FIXED Quranic Script Body — fills full frame width & height */}
        <div
          ref={frameBodyRef}
          className="flex-1 min-h-0 w-full flex flex-col justify-center overflow-hidden pointer-events-none"
        >
          <div
            ref={textWrapRef}
            className="w-full py-1.5"
            dir="rtl"
            style={{
              fontSize: `${renderMetrics.fs}px`,
              lineHeight: renderMetrics.lh,
            }}
          >
            {largeSlide ? (
              largeSlide.groups.map((group) => {
                const firstSeg = group.segments[0];
                const surahQuarterBadge =
                  group.startsHere && firstSeg
                    ? getQuarterStartMarker(firstSeg.globalAyahNumber)
                    : null;

                return (
                  <section key={`${page}-${largeSlide.slideIndex}-${group.surahNumber}`} className="mb-1.5 last:mb-0">
                    {group.startsHere && (
                      <>
                        <SurahHeaderCartouche
                          name={group.surahName}
                          surahNumber={group.surahNumber}
                          revelationLabel={getRevelationLabel(group.revelationType)}
                          ayahCount={group.ayahCount}
                          divisionLabel={surahQuarterBadge?.label}
                        />
                        {group.surahNumber !== 9 && (
                          <div
                            className="font-quran text-center my-0.5 py-0.5"
                            dir="rtl"
                            style={{
                              fontSize: '0.88em',
                              lineHeight: 2.1,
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
                        isOpeningSpread && largeSlide.totalSlides === 1
                          ? 'text-center'
                          : 'mushaf-text-flow'
                      }`}
                      style={{
                        color: 'var(--text-ink)',
                      }}
                    >
                      {group.segments.map((seg) => (
                        <span key={seg.key}>
                          {renderAyahTextWithMarkers(seg.text, seg.globalAyahNumber, seg.hizbQuarter)}
                          {seg.showMedallion ? (
                            <>
                              <AyahMedallion number={seg.ayahNumberInSurah} />{' '}
                            </>
                          ) : (
                            ' '
                          )}
                        </span>
                      ))}
                    </p>
                  </section>
                );
              })
            ) : (
              groups.map((group) => {
                const firstAyah = group.ayahs[0];
                const surahQuarterBadge =
                  group.startsHere && firstAyah
                    ? getQuarterStartMarker(firstAyah.number)
                    : null;

                return (
                  <section key={`${page}-${group.surahNumber}`} className="mb-1 last:mb-0">
                    {group.startsHere && (
                      <>
                        <SurahHeaderCartouche
                          name={group.surahName}
                          surahNumber={group.surahNumber}
                          revelationLabel={getRevelationLabel(group.revelationType)}
                          ayahCount={group.ayahCount}
                          divisionLabel={surahQuarterBadge?.label}
                        />
                        {group.surahNumber !== 9 && (
                          <div
                            className="font-quran text-center my-0.5 py-0.5"
                            dir="rtl"
                            style={{
                              fontSize: '0.9em',
                              lineHeight: 2.1,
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
                            {renderAyahTextWithMarkers(
                              displayText,
                              ayah.number,
                              ayah.hizbQuarter ?? 1,
                            )}
                            <AyahMedallion number={ayah.numberInSurah} />{' '}
                          </span>
                        );
                      })}
                    </p>
                  </section>
                );
              })
            )}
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
              dir="ltr"
              style={{ color: 'var(--text-muted)' }}
              aria-hidden={!largeSlide || largeSlide.totalSlides <= 1}
            >
              {largeSlide && largeSlide.totalSlides > 1
                ? `${toArabicDigits(largeSlide.slideIndex + 1)} / ${toArabicDigits(largeSlide.totalSlides)}`
                : ''}
            </span>
          </div>
        </footer>
      </div>
    </article>
  );
});
