import { memo, useEffect, useMemo, useState } from 'react';
import { Loader2, X } from 'lucide-react';
import { getSurahMeta, toArabicDigits } from '../data/quranMeta';
import { fetchPageTafsirForAyahs } from '../services/quranApi';
import type { FontScaleMode, QuranAyah } from '../types/quran';
import { AyahMedallion } from './Ornaments';

interface TafsirModalProps {
  isOpen: boolean;
  page: number;
  activeSurahNumber: number;
  ayahs: QuranAyah[];
  fontScale: FontScaleMode;
  onClose: () => void;
}

const TAFSIR_SIZES: Record<FontScaleMode, { ayahPx: number; bodyPx: number; lh: number }> = {
  small: { ayahPx: 19, bodyPx: 14, lh: 1.85 },
  medium: { ayahPx: 23, bodyPx: 16.5, lh: 1.95 },
  large: { ayahPx: 30, bodyPx: 21, lh: 2.0 },
};

/**
 * Clean, offline Tafsir sheet (التفسير الميسر) strictly scoped to the ACTIVE Surah ONLY
 * (never mixes the previous or next Surah on shared pages).
 * Follows the user's selected font size (صغير / متوسط / كبير) and theme.
 */
export const TafsirModal = memo(function TafsirModal({
  isOpen,
  page,
  activeSurahNumber,
  ayahs,
  fontScale,
  onClose,
}: TafsirModalProps) {
  const [tafsirMap, setTafsirMap] = useState<Record<number, string>>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const [selectedSurah, setSelectedSurah] = useState<number>(activeSurahNumber);

  // List unique Surahs present on the current page (used only to switch strictly one-at-a-time when shared)
  const pageSurahs = useMemo(() => {
    const seen = new Set<number>();
    const list: Array<{ number: number; name: string }> = [];
    for (const a of ayahs) {
      const sNum = a.surah?.number ?? 1;
      if (seen.has(sNum)) continue;
      seen.add(sNum);
      const meta = getSurahMeta(sNum);
      const name = (a.surah?.name ?? meta?.name ?? '').replace(/^سُورَةُ\s*/u, '').trim();
      list.push({ number: sNum, name });
    }
    return list;
  }, [ayahs]);

  // Reset strictly to the currently active Surah whenever opened or page/activeSurah changes
  useEffect(() => {
    if (!isOpen) return;
    const hasActive = pageSurahs.some((s) => s.number === activeSurahNumber);
    setSelectedSurah(hasActive ? activeSurahNumber : (pageSurahs[0]?.number ?? activeSurahNumber));
  }, [isOpen, page, activeSurahNumber, pageSurahs]);

  const activeGroup = useMemo(() => {
    const targetNum = pageSurahs.some((s) => s.number === selectedSurah)
      ? selectedSurah
      : (pageSurahs[0]?.number ?? activeSurahNumber);
    const items = ayahs.filter((a) => (a.surah?.number ?? 1) === targetNum);
    const info = pageSurahs.find((s) => s.number === targetNum);
    const meta = getSurahMeta(targetNum);
    return {
      surahNumber: targetNum,
      surahName: info?.name ?? meta?.name ?? '',
      items,
    };
  }, [ayahs, pageSurahs, selectedSurah, activeSurahNumber]);

  useEffect(() => {
    if (!isOpen || activeGroup.items.length === 0) return;
    const controller = new AbortController();
    setLoading(true);
    setError(false);

    fetchPageTafsirForAyahs(page, ayahs, controller.signal)
      .then((map) => {
        setTafsirMap(map);
        setLoading(false);
      })
      .catch((err) => {
        if (err?.name === 'AbortError') return;
        setError(true);
        setLoading(false);
      });

    return () => controller.abort();
  }, [isOpen, page, ayahs, activeGroup.items.length]);

  if (!isOpen) return null;

  const sizes = TAFSIR_SIZES[fontScale] ?? TAFSIR_SIZES.medium;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="التفسير الميسر للسورة الحالية"
    >
      <button
        type="button"
        onClick={onClose}
        className="absolute inset-0 bg-black/50 cursor-pointer"
        aria-label="إغلاق التفسير"
      />

      <section
        className="settings-sheet relative z-10 w-full max-w-2xl rounded-t-sm sm:rounded-sm border flex flex-col overflow-hidden"
        style={{
          height: '84dvh',
          backgroundColor: 'var(--bg-page)',
          borderColor: 'var(--border-frame)',
          boxShadow: 'var(--shadow-page)',
        }}
      >
        {/* Header */}
        <div
          className="flex items-center justify-between gap-3 px-5 py-3.5 border-b shrink-0"
          style={{ borderColor: 'var(--border-hairline)' }}
        >
          <div className="min-w-0">
            <h2 className="font-amiri font-bold text-xl truncate" style={{ color: 'var(--text-ink)' }}>
              تفسير سورة {activeGroup.surahName}
            </h2>
            <p className="text-xs tabular-nums mt-0.5" style={{ color: 'var(--text-muted)' }}>
              التفسير الميسر
              <span className="mx-1.5" aria-hidden="true">·</span>
              صفحة {toArabicDigits(page)}
              <span className="mx-1.5" aria-hidden="true">·</span>
              ورش عن نافع
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-10 h-10 inline-flex items-center justify-center rounded-sm cursor-pointer hover:bg-[var(--bg-surface)] shrink-0"
            style={{ color: 'var(--text-secondary)' }}
            aria-label="إغلاق التفسير"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* If a page contains multiple Surahs, let user switch strictly one Surah at a time */}
        {pageSurahs.length > 1 && (
          <div
            className="flex items-center gap-1.5 px-4 py-2 border-b overflow-x-auto shrink-0"
            style={{
              borderColor: 'var(--border-hairline)',
              backgroundColor: 'var(--bg-elevated)',
            }}
            role="tablist"
            aria-label="سور هذه الصفحة"
          >
            {pageSurahs.map((s) => {
              const isActive = s.number === activeGroup.surahNumber;
              return (
                <button
                  key={s.number}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setSelectedSurah(s.number)}
                  className="px-3 py-1.5 text-xs font-medium rounded-sm border whitespace-nowrap cursor-pointer transition-colors"
                  style={{
                    backgroundColor: isActive ? 'var(--accent-primary)' : 'transparent',
                    borderColor: isActive ? 'var(--accent-primary)' : 'var(--border-hairline)',
                    color: isActive ? 'var(--accent-on-primary)' : 'var(--text-secondary)',
                  }}
                >
                  {s.name}
                </button>
              );
            })}
          </div>
        )}

        {/* Scrollable Tafsir Content (strictly active Surah's ayahs on this page) */}
        <div
          className="flex-1 min-h-0 overflow-y-auto smooth-scroll-y px-4 sm:px-6 py-4 space-y-4 select-text"
          style={{
            paddingBottom: 'calc(var(--safe-bottom) + 1.5rem)',
            WebkitUserSelect: 'text',
            userSelect: 'text',
          }}
        >
          {loading ? (
            <div className="h-full min-h-[200px] flex flex-col items-center justify-center gap-3">
              <Loader2 className="w-6 h-6 animate-spin" style={{ color: 'var(--accent-primary)' }} />
              <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
                جارٍ تحميل تفسير السورة...
              </p>
            </div>
          ) : error ? (
            <div className="h-full min-h-[200px] flex flex-col items-center justify-center gap-2 text-center px-6">
              <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                تعذر تحميل التفسير حالياً لهذه السورة.
              </p>
            </div>
          ) : (
            <div className="divide-y" style={{ borderColor: 'var(--border-hairline)' }}>
              {activeGroup.items.map((ayah) => {
                const tafsirText = tafsirMap[ayah.number];
                return (
                  <article
                    key={ayah.number}
                    className="contain-item py-4 first:pt-1 last:pb-1 space-y-2.5"
                    style={{ borderColor: 'var(--border-hairline)' }}
                  >
                    <p
                      className="font-quran leading-[2.3] text-right py-1"
                      dir="rtl"
                      style={{
                        fontSize: `${sizes.ayahPx}px`,
                        color: 'var(--accent-primary)',
                      }}
                    >
                      {ayah.text}
                      <AyahMedallion number={ayah.numberInSurah} />
                    </p>

                    <p
                      className="font-ui text-right whitespace-pre-line"
                      style={{
                        fontSize: `${sizes.bodyPx}px`,
                        lineHeight: sizes.lh,
                        color: 'var(--text-ink)',
                      }}
                    >
                      {tafsirText || 'لا يتوفر تفسير مسجل لهذه الآية حالياً.'}
                    </p>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </div>
  );
});
