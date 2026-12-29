import { memo, useMemo, useState } from 'react';
import { X } from 'lucide-react';
import {
  HIZB_META,
  KHATM_DUA_PAGE,
  SURAHS_META,
  TOTAL_MUSHAF_PAGES,
  getRevelationLabel,
  toArabicDigits,
} from '../data/quranMeta';
import type { SavedBookmark } from '../types/quran';

export type IndexTab = 'surahs' | 'hizb';

interface IndexDrawerProps {
  isOpen: boolean;
  activeTab: IndexTab;
  onTabChange: (tab: IndexTab) => void;
  onClose: () => void;
  currentPage: number;
  currentSurahNumber: number;
  savedBookmark: SavedBookmark | null;
  readPagesCount: number;
  onSelectPage: (page: number) => void;
  onSelectSurah: (surahNumber: number) => void;
}

type RevelationFilter = 'all' | 'Meccan' | 'Medinan';

export const IndexDrawer = memo(function IndexDrawer({
  isOpen,
  activeTab,
  onTabChange,
  onClose,
  currentPage,
  currentSurahNumber,
  savedBookmark,
  readPagesCount,
  onSelectPage,
  onSelectSurah,
}: IndexDrawerProps) {
  const [revFilter, setRevFilter] = useState<RevelationFilter>('all');

  const filteredSurahs = useMemo(() => {
    return SURAHS_META.filter((s) => {
      if (revFilter !== 'all' && s.revelationType !== revFilter) return false;
      return true;
    });
  }, [revFilter]);

  const progressPct = Math.round((readPagesCount / TOTAL_MUSHAF_PAGES) * 100);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-start"
      role="dialog"
      aria-modal="true"
      aria-label="فهرس المصحف"
    >
      {/* Scrim */}
      <button
        type="button"
        onClick={onClose}
        className="absolute inset-0 bg-black/40 cursor-pointer transition-opacity"
        aria-label="إغلاق الفهرس"
      />

      {/* Drawer Panel */}
      <aside
        className="relative z-10 w-full max-w-sm h-full flex flex-col border-l"
        style={{
          backgroundColor: 'var(--bg-page)',
          borderColor: 'var(--border-hairline)',
          boxShadow: 'var(--shadow-page)',
        }}
      >
        {/* Header */}
        <div
          className="flex items-center justify-between px-4 pb-3 border-b"
          style={{
            paddingTop: 'var(--safe-top)',
            borderColor: 'var(--border-hairline)',
          }}
        >
          <div>
            <h2 className="font-amiri font-bold text-lg" style={{ color: 'var(--text-ink)' }}>
              {activeTab === 'surahs' ? 'فهرس السور' : 'فهرس الأحزاب'}
            </h2>
            <p className="text-[11px] mt-0.5 tabular-nums" style={{ color: 'var(--text-muted)' }}>
              ورش عن نافع · {toArabicDigits(readPagesCount)} من {toArabicDigits(TOTAL_MUSHAF_PAGES)}
              {' · '}
              {toArabicDigits(progressPct)}٪
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 inline-flex items-center justify-center rounded-sm cursor-pointer hover:bg-[var(--bg-surface)] transition-colors"
            style={{ color: 'var(--text-secondary)' }}
            aria-label="إغلاق"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Khatmah hairline progress */}
        <div className="h-[2px] w-full" style={{ backgroundColor: 'var(--bg-surface)' }}>
          <div
            className="h-full transition-all duration-300"
            style={{
              width: `${Math.min(100, progressPct)}%`,
              backgroundColor: 'var(--accent-primary)',
            }}
          />
        </div>

        {/* Direct Jump to Saved Bookmark */}
        {savedBookmark && (
          <button
            type="button"
            onClick={() => {
              onSelectPage(savedBookmark.page);
              onClose();
            }}
            className="mx-4 mt-3 px-3.5 py-2.5 text-right rounded-sm border flex items-center justify-between gap-3 cursor-pointer transition-colors hover:border-[var(--accent-brass)]"
            style={{
              backgroundColor: 'var(--accent-brass-soft)',
              borderColor: 'var(--border-frame)',
            }}
          >
            <div className="min-w-0">
              <div className="text-[11px]" style={{ color: 'var(--accent-brass)' }}>
                الانتقال إلى العلامة
              </div>
              <div className="font-amiri font-bold text-sm truncate" style={{ color: 'var(--text-ink)' }}>
                {savedBookmark.page === KHATM_DUA_PAGE
                  ? savedBookmark.surahName
                  : `سورة ${savedBookmark.surahName}`}
              </div>
            </div>
            <span className="text-[11px] whitespace-nowrap shrink-0 tabular-nums font-medium" style={{ color: 'var(--accent-brass)' }}>
              {savedBookmark.page === KHATM_DUA_PAGE
                ? 'دعاء الختم'
                : `ص ${toArabicDigits(savedBookmark.page)}`}
            </span>
          </button>
        )}

        {/* Segmented Tabs (Surahs & Hizb) */}
        <div
          className="grid grid-cols-2 gap-1 p-1 mx-4 mt-3 rounded-sm text-xs"
          style={{ backgroundColor: 'var(--bg-surface)' }}
          role="tablist"
        >
          {(
            [
              { id: 'surahs', label: 'السور' },
              { id: 'hizb', label: 'الأحزاب' },
            ] as const
          ).map((t) => {
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onTabChange(t.id)}
                className="py-1.5 font-medium rounded-sm cursor-pointer transition-colors whitespace-nowrap text-center"
                style={{
                  backgroundColor: active ? 'var(--bg-page)' : 'transparent',
                  color: active ? 'var(--text-ink)' : 'var(--text-secondary)',
                }}
              >
                {t.label}
              </button>
            );
          })}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto smooth-scroll-y px-4 py-3">
          {activeTab === 'surahs' ? (
            <div>
              <div className="flex items-center gap-4 text-xs mb-2.5 pb-2 border-b" style={{ borderColor: 'var(--border-hairline)' }}>
                {(
                  [
                    { id: 'all', label: 'الكل' },
                    { id: 'Meccan', label: 'مكية' },
                    { id: 'Medinan', label: 'مدنية' },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setRevFilter(f.id)}
                    className={`pb-1 cursor-pointer transition-colors border-b ${
                      revFilter === f.id
                        ? 'border-[var(--accent-primary)] font-semibold'
                        : 'border-transparent'
                    }`}
                    style={{
                      color:
                        revFilter === f.id
                          ? 'var(--accent-primary)'
                          : 'var(--text-muted)',
                    }}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              <div className="divide-y" style={{ borderColor: 'var(--border-hairline)' }}>
                {filteredSurahs.map((s) => {
                  const isCurrent = s.number === currentSurahNumber;
                  return (
                    <button
                      key={s.number}
                      type="button"
                      onClick={() => {
                        onSelectSurah(s.number);
                        onClose();
                      }}
                      className="contain-item w-full py-2.5 px-2 flex items-center justify-between gap-3 text-right cursor-pointer transition-colors hover:bg-[var(--bg-surface)] rounded-sm"
                      style={{
                        borderColor: 'var(--border-hairline)',
                        backgroundColor: isCurrent ? 'var(--highlight-ayah)' : undefined,
                      }}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className="w-7 h-7 inline-flex items-center justify-center text-xs tabular-nums border rounded-sm shrink-0"
                          style={{
                            borderColor: isCurrent
                              ? 'var(--accent-primary)'
                              : 'var(--border-hairline)',
                            color: isCurrent
                              ? 'var(--accent-primary)'
                              : 'var(--text-secondary)',
                          }}
                        >
                          {toArabicDigits(s.number)}
                        </span>
                        <div className="min-w-0">
                          <div
                            className="font-amiri font-bold text-base leading-tight truncate"
                            style={{ color: 'var(--text-ink)' }}
                          >
                            {s.name}
                          </div>
                          <div
                            className="text-[11px] mt-0.5 tabular-nums"
                            style={{ color: 'var(--text-muted)' }}
                          >
                            {getRevelationLabel(s.revelationType)}
                            <span className="mx-1" aria-hidden="true">·</span>
                            {toArabicDigits(s.ayahCount)} آية
                          </div>
                        </div>
                      </div>
                      <span
                        className="text-xs tabular-nums shrink-0"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        ص {toArabicDigits(s.startPage)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="divide-y" style={{ borderColor: 'var(--border-hairline)' }}>
              {HIZB_META.map((h) => {
                const startSurah = SURAHS_META.find((s) => s.number === h.startSurah);
                const nextHizb = HIZB_META.find((x) => x.number === h.number + 1);
                const isActive =
                  currentPage >= h.startPage &&
                  (!nextHizb || currentPage < nextHizb.startPage);

                return (
                  <button
                    key={h.number}
                    type="button"
                    onClick={() => {
                      onSelectPage(h.startPage);
                      onClose();
                    }}
                    className="contain-item w-full py-3 px-2 flex items-center justify-between gap-3 text-right cursor-pointer transition-colors hover:bg-[var(--bg-surface)] rounded-sm"
                    style={{
                      borderColor: 'var(--border-hairline)',
                      backgroundColor: isActive ? 'var(--highlight-ayah)' : undefined,
                    }}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="w-7 h-7 inline-flex items-center justify-center text-xs tabular-nums border rounded-sm shrink-0"
                        style={{
                          borderColor: isActive
                            ? 'var(--accent-primary)'
                            : 'var(--border-hairline)',
                          color: isActive
                            ? 'var(--accent-primary)'
                            : 'var(--text-secondary)',
                        }}
                      >
                        {toArabicDigits(h.number)}
                      </span>
                      <div className="min-w-0">
                        <div className="font-medium text-sm" style={{ color: 'var(--text-ink)' }}>
                          {h.name}
                        </div>
                        <div
                          className="text-[11px] mt-0.5 tabular-nums"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          سورة {startSurah?.name ?? ''}
                          <span className="mx-1" aria-hidden="true">·</span>
                          الآية {toArabicDigits(h.startAyah)}
                        </div>
                      </div>
                    </div>
                    <span
                      className="text-xs tabular-nums shrink-0"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      ص {toArabicDigits(h.startPage)}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Direct Jump to Dua Khatm Al-Quran */}
        <div
          className="px-4 pt-2.5 border-t shrink-0"
          style={{
            paddingBottom: 'calc(var(--safe-bottom) + 0.5rem)',
            borderColor: 'var(--border-hairline)',
          }}
        >
          <button
            type="button"
            onClick={() => {
              onSelectPage(KHATM_DUA_PAGE);
              onClose();
            }}
            className="w-full py-2 px-3 rounded-sm border text-center font-amiri font-bold text-sm cursor-pointer transition-colors hover:border-[var(--accent-brass)]"
            style={{
              backgroundColor:
                currentPage === KHATM_DUA_PAGE
                  ? 'var(--accent-brass-soft)'
                  : 'var(--bg-elevated)',
              borderColor:
                currentPage === KHATM_DUA_PAGE
                  ? 'var(--accent-brass)'
                  : 'var(--border-frame)',
              color: 'var(--text-ink)',
            }}
          >
            دعاء ختم القرآن الكريم
          </button>
        </div>
      </aside>
    </div>
  );
});
