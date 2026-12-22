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
  fontSize: number;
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

/**
 * Strictly FIXED, zero-scroll Mushaf page.
 * - Text NEVER scrolls up or down (`overflow: hidden`).
 * - Auto-calculates exact fit so every single word fits cleanly inside the locked frame.
 * - User font slider visibly shrinks/grows text cleanly within the fixed page bounds.
 */
export const MushafPageView = memo(function MushafPageView({
  page,
  ayahs,
  fontSize,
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

  const [renderMetrics, setRenderMetrics] = useState<{ fs: number; lh: number }>({
    fs: isOpeningSpread ? fontSize + 4 : Math.min(fontSize, 22),
    lh: isOpeningSpread ? 2.3 : 1.92,
  });

  useLayoutEffect(() => {
    const container = frameBodyRef.current;
    const inner = textWrapRef.current;
    if (!container || !inner) return;

    const availH = container.clientHeight;
    if (availH <= 0) return;

    // Target size directly follows user's slider preference
    let fs = isOpeningSpread ? fontSize + 6 : fontSize;
    let lh = isOpeningSpread ? 2.35 : 2.02;

    inner.style.fontSize = `${fs}px`;
    inner.style.lineHeight = String(lh);

    // If larger than the fixed frame height, fit strictly inside with ZERO vertical overflow
    let guard = 0;
    while (inner.scrollHeight > availH && guard < 60) {
      if (lh > 1.62 && guard % 2 === 0) {
        lh = Number((lh - 0.06).toFixed(2));
      } else if (fs > 10.5) {
        fs = Number((fs - 0.5).toFixed(1));
      } else if (lh > 1.4) {
        lh = Number((lh - 0.05).toFixed(2));
      } else {
        break;
      }
      inner.style.fontSize = `${fs}px`;
      inner.style.lineHeight = String(lh);
      guard += 1;
    }

    setRenderMetrics({ fs, lh });
  }, [fontSize, isOpeningSpread, page, ayahs.length]);

  return (
    <article
      className="mushaf-sheet relative mx-auto w-full h-full max-w-[820px] rounded-sm border p-2 sm:p-3.5 transition-colors select-none overflow-hidden"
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
          className="absolute top-0 left-6 sm:left-10 z-20 pointer-events-none"
          aria-label="الصفحة محفوظة بالعلامة"
        >
          <svg viewBox="0 0 28 54" className="w-5 h-10 sm:w-6 sm:h-12 drop-shadow-sm">
            <path
              d="M0 0 H28 V52 L14 41 L0 52 Z"
              fill="var(--accent-brass)"
              opacity="0.92"
            />
            <path
              d="M4 0 V46 M24 0 V46"
              stroke="rgba(255,255,255,0.28)"
              strokeWidth="0.9"
            />
          </svg>
        </div>
      )}

      {/* Inner double-hairline manuscript frame — strictly locked */}
      <div
        className="border rounded-sm px-3.5 sm:px-8 md:px-10 py-3 sm:py-5 h-full flex flex-col justify-between overflow-hidden"
        style={{ borderColor: 'var(--border-frame)' }}
      >
        {/* Page Header Metadata */}
        <header
          className="flex items-center justify-between gap-4 pb-2 mb-2 border-b text-xs sm:text-sm font-amiri shrink-0 pointer-events-none"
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

        {/* STRICTLY FIXED Quranic Script Body — NO vertical scrolling ever */}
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
              <section key={`${page}-${group.surahNumber}`} className="mb-1.5 last:mb-0">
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
                        className="font-quran text-center my-1.5"
                        style={{
                          fontSize: `${Math.max(14, Math.round(renderMetrics.fs * 0.92))}px`,
                          lineHeight: 1.65,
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

        {/* Minimal Page Footer */}
        <footer className="mt-2 pt-1 shrink-0 pointer-events-none">
          <FrameDivider />
          <div className="flex items-center justify-between gap-4 text-[11px] sm:text-xs">
            <span
              className="w-20 text-right tabular-nums"
              style={{ color: isBookmarkedPage ? 'var(--accent-brass)' : 'var(--text-muted)' }}
            >
              {isBookmarkedPage ? 'العلامة' : ''}
            </span>

            <div
              className="font-amiri font-bold text-sm sm:text-base tabular-nums"
              style={{ color: 'var(--text-ink)' }}
              aria-label={`صفحة ${page}`}
            >
              {toArabicDigits(page)}
            </div>

            <span
              className="w-20 text-left tabular-nums"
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
