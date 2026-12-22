import { useMemo } from 'react';
import { Bookmark, Pause, Play } from 'lucide-react';
import {
  BASMALA_TEXT,
  getRevelationLabel,
  stripLeadingBasmala,
  toArabicDigits,
} from '../data/quranMeta';
import type { BookmarkItem, QuranAyah } from '../types/quran';
import { AyahMedallion, SurahHeaderCartouche } from './Ornaments';

interface SurahListViewProps {
  surahNumber: number;
  surahName: string;
  revelationType: 'Meccan' | 'Medinan';
  ayahCount: number;
  ayahs: QuranAyah[];
  fontSize: number;
  selectedAyahNumber: number | null;
  playingAyahNumber: number | null;
  isAudioPlaying: boolean;
  bookmarks: BookmarkItem[];
  onSelectAyah: (ayah: QuranAyah) => void;
  onPlayAyah: (ayah: QuranAyah) => void;
  onToggleBookmark: (ayah: QuranAyah) => void;
}

export function SurahListView({
  surahNumber,
  surahName,
  revelationType,
  ayahCount,
  ayahs,
  fontSize,
  selectedAyahNumber,
  playingAyahNumber,
  isAudioPlaying,
  bookmarks,
  onSelectAyah,
  onPlayAyah,
  onToggleBookmark,
}: SurahListViewProps) {
  const bookmarkedSet = useMemo(
    () => new Set(bookmarks.map((b) => b.ayahNumber)),
    [bookmarks],
  );

  return (
    <article
      className="mushaf-sheet mx-auto w-full max-w-[820px] rounded-sm border px-5 sm:px-10 md:px-12 py-6 sm:py-9"
      style={{ borderColor: 'var(--border-hairline)' }}
    >
      <SurahHeaderCartouche
        name={surahName}
        surahNumber={surahNumber}
        revelationLabel={getRevelationLabel(revelationType)}
        ayahCount={ayahCount}
      />

      {surahNumber !== 1 && surahNumber !== 9 && (
        <div
          className="font-quran text-center my-5 select-none"
          style={{
            fontSize: `${Math.max(22, Math.round(fontSize * 0.92))}px`,
            color: 'var(--text-ink)',
          }}
        >
          {BASMALA_TEXT}
        </div>
      )}

      <div className="divide-y mt-6" style={{ borderColor: 'var(--border-hairline)' }}>
        {ayahs.map((ayah) => {
          const text = stripLeadingBasmala(ayah.text, surahNumber, ayah.numberInSurah);
          const isThisPlaying = playingAyahNumber === ayah.number && isAudioPlaying;
          const isBookmarked = bookmarkedSet.has(ayah.number);
          const isSelected = selectedAyahNumber === ayah.number;

          return (
            <div
              key={ayah.number}
              id={`ayah-${ayah.number}`}
              className="py-5 px-2 sm:px-3 transition-colors rounded-sm"
              style={{
                borderColor: 'var(--border-hairline)',
                backgroundColor:
                  playingAyahNumber === ayah.number
                    ? 'var(--highlight-ayah)'
                    : isSelected
                      ? 'var(--highlight-ayah-strong)'
                      : 'transparent',
              }}
            >
              <div className="flex items-start justify-between gap-4">
                <p
                  onClick={() => onSelectAyah(ayah)}
                  className="font-quran flex-1 text-right cursor-pointer leading-[2.45]"
                  style={{
                    fontSize: `${fontSize}px`,
                    color: 'var(--text-ink)',
                  }}
                >
                  {text}
                  <AyahMedallion
                    number={ayah.numberInSurah}
                    isBookmarked={isBookmarked}
                    isPlaying={playingAyahNumber === ayah.number}
                  />
                </p>
              </div>

              <div className="flex items-center justify-between gap-4 mt-3 text-xs">
                <div
                  className="tabular-nums flex items-center gap-2"
                  style={{ color: 'var(--text-muted)' }}
                >
                  <span>الآية {toArabicDigits(ayah.numberInSurah)}</span>
                  <span aria-hidden="true">·</span>
                  <span>صفحة {toArabicDigits(ayah.page)}</span>
                  <span aria-hidden="true">·</span>
                  <span>جزء {toArabicDigits(ayah.juz)}</span>
                </div>

                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => onPlayAyah(ayah)}
                    className="inline-flex items-center gap-1.5 py-1 cursor-pointer transition-colors hover:underline underline-offset-4"
                    style={{
                      color: isThisPlaying
                        ? 'var(--accent-primary)'
                        : 'var(--text-secondary)',
                    }}
                  >
                    {isThisPlaying ? (
                      <Pause className="w-3.5 h-3.5" />
                    ) : (
                      <Play className="w-3.5 h-3.5" />
                    )}
                    <span>{isThisPlaying ? 'إيقاف' : 'استماع'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onToggleBookmark(ayah)}
                    className="inline-flex items-center gap-1.5 py-1 cursor-pointer transition-colors hover:underline underline-offset-4"
                    style={{
                      color: isBookmarked
                        ? 'var(--accent-brass)'
                        : 'var(--text-secondary)',
                    }}
                  >
                    <Bookmark
                      className="w-3.5 h-3.5"
                      fill={isBookmarked ? 'currentColor' : 'none'}
                    />
                    <span>{isBookmarked ? 'محفوظة' : 'حفظ'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onSelectAyah(ayah)}
                    className="py-1 cursor-pointer transition-colors hover:underline underline-offset-4"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    التفسير
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </article>
  );
}
