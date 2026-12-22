import { useMemo } from 'react';
import {
  BASMALA_TEXT,
  getRevelationLabel,
  getSurahMeta,
  stripLeadingBasmala,
  toArabicDigits,
} from '../data/quranMeta';
import type { BookmarkItem, QuranAyah } from '../types/quran';
import { AyahMedallion, FrameDivider, SurahHeaderCartouche } from './Ornaments';

interface MushafPageViewProps {
  page: number;
  ayahs: QuranAyah[];
  fontSize: number;
  selectedAyahNumber: number | null;
  playingAyahNumber: number | null;
  bookmarks: BookmarkItem[];
  isBookmarkedPage: boolean;
  onSelectAyah: (ayah: QuranAyah) => void;
  tafsirMap?: Record<number, string>;
  showInlineTafsir: boolean;
}

interface SurahGroup {
  surahNumber: number;
  surahName: string;
  revelationType: 'Meccan' | 'Medinan';
  ayahCount: number;
  startsHere: boolean;
  ayahs: QuranAyah[];
}

export function MushafPageView({
  page,
  ayahs,
  fontSize,
  selectedAyahNumber,
  playingAyahNumber,
  bookmarks,
  isBookmarkedPage,
  onSelectAyah,
  tafsirMap,
  showInlineTafsir,
}: MushafPageViewProps) {
  const bookmarkedSet = useMemo(
    () => new Set(bookmarks.map((b) => b.ayahNumber)),
    [bookmarks],
  );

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

  return (
    <article
      className="mushaf-sheet relative mx-auto w-full max-w-[820px] rounded-sm border p-2.5 sm:p-4 transition-colors select-none"
      style={{ borderColor: 'var(--border-hairline)' }}
    >
      {/* Classical Bookmark Ribbon draping from top-left edge when saved */}
      {isBookmarkedPage && (
        <div
          className="absolute top-0 left-7 sm:left-10 z-20 pointer-events-none"
          aria-label="الصفحة محفوظة بالعلامة"
        >
          <svg viewBox="0 0 28 54" className="w-6 h-12 sm:w-7 sm:h-14 drop-shadow-sm">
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

      {/* Inner double-hairline manuscript frame */}
      <div
        className="border rounded-sm px-4 sm:px-9 md:px-12 py-5 sm:py-8 flex flex-col justify-between min-h-[calc(100svh-2.5rem)] sm:min-h-[calc(100svh-4rem)]"
        style={{ borderColor: 'var(--border-frame)' }}
      >
        {/* Page Header Metadata */}
        <header
          className="flex items-center justify-between gap-4 pb-2.5 mb-3 border-b text-xs sm:text-sm font-amiri"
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

        {/* Main Quranic Script Body */}
        <div
          className={`flex-1 flex flex-col ${
            isOpeningSpread ? 'justify-center py-4 sm:py-8' : 'justify-start py-1'
          }`}
        >
          {groups.map((group) => (
            <section key={`${page}-${group.surahNumber}`} className="mb-3 last:mb-0">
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
                      className="font-quran text-center my-3 sm:my-4"
                      style={{
                        fontSize: `${Math.max(20, Math.round(fontSize * 0.9))}px`,
                        color: 'var(--text-ink)',
                      }}
                    >
                      {BASMALA_TEXT}
                    </div>
                  )}
                </>
              )}

              {showInlineTafsir ? (
                <div className="divide-y" style={{ borderColor: 'var(--border-hairline)' }}>
                  {group.ayahs.map((ayah) => {
                    const displayText = stripLeadingBasmala(
                      ayah.text,
                      group.surahNumber,
                      ayah.numberInSurah,
                    );
                    const isPlaying = playingAyahNumber === ayah.number;
                    const isSelected = selectedAyahNumber === ayah.number;
                    const isBookmarked = bookmarkedSet.has(ayah.number);
                    return (
                      <div
                        key={ayah.number}
                        id={`ayah-${ayah.number}`}
                        className="py-3.5 px-1.5 rounded-sm transition-colors"
                        style={{
                          borderColor: 'var(--border-hairline)',
                          backgroundColor: isPlaying
                            ? 'var(--highlight-ayah)'
                            : isSelected
                              ? 'var(--highlight-ayah-strong)'
                              : 'transparent',
                        }}
                      >
                        <p
                          className="font-quran text-right leading-[2.3]"
                          style={{
                            fontSize: `${fontSize}px`,
                            color: 'var(--text-ink)',
                          }}
                        >
                          {displayText}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onSelectAyah(ayah);
                            }}
                            className="inline-flex align-middle cursor-pointer focus-visible:outline-none"
                            aria-label={`خيارات وتفسير الآية ${ayah.numberInSurah}`}
                          >
                            <AyahMedallion
                              number={ayah.numberInSurah}
                              isBookmarked={isBookmarked}
                              isPlaying={isPlaying}
                            />
                          </button>
                        </p>
                        {tafsirMap?.[ayah.number] && (
                          <p
                            className="text-xs sm:text-sm leading-relaxed mt-2 font-ui"
                            style={{ color: 'var(--text-secondary)' }}
                          >
                            {tafsirMap[ayah.number]}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p
                  className={`font-quran ${
                    isOpeningSpread ? 'text-center' : 'mushaf-text-flow'
                  }`}
                  style={{
                    fontSize: `${isOpeningSpread ? Math.round(fontSize * 1.1) : fontSize}px`,
                    lineHeight: isOpeningSpread ? 2.55 : 2.38,
                    color: 'var(--text-ink)',
                  }}
                >
                  {group.ayahs.map((ayah) => {
                    const displayText = stripLeadingBasmala(
                      ayah.text,
                      group.surahNumber,
                      ayah.numberInSurah,
                    );
                    const isPlaying = playingAyahNumber === ayah.number;
                    const isSelected = selectedAyahNumber === ayah.number;
                    const isBookmarked = bookmarkedSet.has(ayah.number);

                    return (
                      <span
                        key={ayah.number}
                        id={`ayah-${ayah.number}`}
                        data-active={isSelected ? 'true' : undefined}
                        data-playing={isPlaying ? 'true' : undefined}
                        className="rounded-sm transition-colors"
                        style={{
                          backgroundColor: isPlaying
                            ? 'var(--highlight-ayah)'
                            : isSelected
                              ? 'var(--highlight-ayah-strong)'
                              : undefined,
                        }}
                      >
                        {displayText}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectAyah(ayah);
                          }}
                          className="inline-flex align-middle cursor-pointer focus-visible:outline-none hover:scale-105 transition-transform"
                          aria-label={`خيارات وتفسير الآية ${ayah.numberInSurah}`}
                        >
                          <AyahMedallion
                            number={ayah.numberInSurah}
                            isBookmarked={isBookmarked}
                            isPlaying={isPlaying}
                          />
                        </button>{' '}
                      </span>
                    );
                  })}
                </p>
              )}
            </section>
          ))}
        </div>

        {/* Minimal Page Footer */}
        <footer className="mt-4 pt-2">
          <FrameDivider />
          <div className="flex items-center justify-between gap-4 text-xs">
            <span
              className="w-20 text-right tabular-nums"
              style={{ color: 'var(--text-muted)' }}
            >
              {isBookmarkedPage ? 'العلامة' : ''}
            </span>

            <div
              className="font-amiri font-bold text-base tabular-nums"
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
}
