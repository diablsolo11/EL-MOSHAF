import {
  Bookmark,
  BookmarkCheck,
  BookmarkPlus,
  BookOpen,
  BookText,
  Layers,
  SlidersHorizontal,
} from 'lucide-react';
import { KHATM_DUA_PAGE, TOTAL_MUSHAF_PAGES, toArabicDigits } from '../data/quranMeta';
import type { SavedBookmark } from '../types/quran';

interface BottomHudProps {
  visible: boolean;
  currentPage: number;
  currentSurahName: string;
  currentHizb: number;
  savedBookmark: SavedBookmark | null;
  toastMessage: string | null;
  onOpenSurahs: () => void;
  onOpenHizb: () => void;
  onOpenTafsir: () => void;
  onSaveBookmark: () => void;
  onGoToBookmark: () => void;
  onOpenSettings: () => void;
}

export function BottomHud({
  visible,
  currentPage,
  currentSurahName,
  currentHizb,
  savedBookmark,
  toastMessage,
  onOpenSurahs,
  onOpenHizb,
  onOpenTafsir,
  onSaveBookmark,
  onGoToBookmark,
  onOpenSettings,
}: BottomHudProps) {
  const isCurrentBookmarked = savedBookmark?.page === currentPage;
  const isKhatmDua = currentPage === KHATM_DUA_PAGE;

  return (
    <>
      {/* Quiet Top Info Strip (safe-area aware, hidden until tap) */}
      <div
        className={`fixed top-0 inset-x-0 z-40 transition-[transform,opacity] duration-200 ${
          visible
            ? 'opacity-100 translate-y-0 pointer-events-auto'
            : 'opacity-0 -translate-y-full pointer-events-none'
        }`}
        aria-hidden={!visible}
      >
        <div
          className="border-b px-4 pb-3"
          style={{
            paddingTop: 'var(--safe-top)',
            backgroundColor: 'var(--bg-page)',
            borderColor: 'var(--border-hairline)',
          }}
        >
          <div className="max-w-[820px] mx-auto flex items-center justify-between gap-4">
            <span
              className="font-amiri font-bold text-lg truncate"
              style={{ color: 'var(--text-ink)' }}
            >
              {isKhatmDua ? 'دعاء ختم القرآن' : `سورة ${currentSurahName}`}
            </span>
            <span
              className="text-xs tabular-nums whitespace-nowrap shrink-0"
              style={{ color: 'var(--text-secondary)' }}
            >
              {isKhatmDua ? (
                'خاتمة المصحف'
              ) : (
                <>
                  الحزب {toArabicDigits(currentHizb)}
                  <span className="mx-1.5" aria-hidden="true">·</span>
                  صفحة {toArabicDigits(currentPage)} من {toArabicDigits(TOTAL_MUSHAF_PAGES)}
                </>
              )}
            </span>
          </div>
        </div>
      </div>

      {/* Transient Feedback Notice */}
      {toastMessage && (
        <div
          className="fixed inset-x-4 z-50 flex justify-center pointer-events-none"
          style={{ top: 'calc(var(--safe-top) + 3.25rem)' }}
          role="status"
          aria-live="polite"
        >
          <div
            className="px-4 py-2 text-xs sm:text-sm font-medium rounded-sm border"
            style={{
              backgroundColor: 'var(--bg-page)',
              borderColor: 'var(--accent-brass)',
              color: 'var(--text-ink)',
              boxShadow: 'var(--shadow-page)',
            }}
          >
            {toastMessage}
          </div>
        </div>
      )}

      {/* Hidden-until-tap Bottom Icon Bar */}
      <nav
        aria-label="أدوات المصحف"
        className={`fixed bottom-0 inset-x-0 z-40 transition-[transform,opacity] duration-200 ${
          visible
            ? 'opacity-100 translate-y-0 pointer-events-auto'
            : 'opacity-0 translate-y-full pointer-events-none'
        }`}
        aria-hidden={!visible}
      >
        <div
          className="border-t px-1 sm:px-6 pt-2.5 sm:pt-3"
          style={{
            paddingBottom: 'var(--safe-bottom)',
            backgroundColor: 'var(--bg-page)',
            borderColor: 'var(--border-hairline)',
            boxShadow: '0 -4px 16px rgba(0,0,0,0.12)',
          }}
        >
          <div className="max-w-[700px] mx-auto">
            {/* 6 Clean Icon Controls */}
            <div className="flex items-stretch justify-between gap-0 sm:gap-1">
              <button
                type="button"
                onClick={onOpenSurahs}
                className="flex-1 flex flex-col items-center justify-center gap-1 py-2 px-1 rounded-sm cursor-pointer transition-colors hover:bg-[var(--bg-surface)] min-h-[52px]"
                style={{ color: 'var(--text-ink)' }}
                aria-label="السور"
              >
                <BookOpen className="w-5 h-5" style={{ color: 'var(--accent-primary)' }} />
                <span className="text-[10px] sm:text-[11px] font-medium whitespace-nowrap">السور</span>
              </button>

              <button
                type="button"
                onClick={onOpenHizb}
                className="flex-1 flex flex-col items-center justify-center gap-1 py-2 px-1 rounded-sm cursor-pointer transition-colors hover:bg-[var(--bg-surface)] min-h-[52px]"
                style={{ color: 'var(--text-ink)' }}
                aria-label="الأحزاب"
              >
                <Layers className="w-5 h-5" style={{ color: 'var(--accent-primary)' }} />
                <span className="text-[10px] sm:text-[11px] font-medium whitespace-nowrap">الأحزاب</span>
              </button>

              <button
                type="button"
                onClick={onOpenTafsir}
                className="flex-1 flex flex-col items-center justify-center gap-1 py-2 px-1 rounded-sm cursor-pointer transition-colors hover:bg-[var(--bg-surface)] min-h-[52px]"
                style={{
                  color: isKhatmDua ? 'var(--text-muted)' : 'var(--text-ink)',
                }}
                aria-label="التفسير"
              >
                <BookText
                  className="w-5 h-5"
                  style={{ color: isKhatmDua ? 'var(--text-muted)' : 'var(--accent-primary)' }}
                />
                <span className="text-[10px] sm:text-[11px] font-medium whitespace-nowrap">التفسير</span>
              </button>

              <button
                type="button"
                onClick={onSaveBookmark}
                className="flex-1 flex flex-col items-center justify-center gap-1 py-2 px-1 rounded-sm cursor-pointer transition-colors hover:bg-[var(--bg-surface)] min-h-[52px]"
                style={{
                  color: isCurrentBookmarked ? 'var(--accent-brass)' : 'var(--text-ink)',
                }}
                aria-label="حفظ العلامة"
              >
                {isCurrentBookmarked ? (
                  <BookmarkCheck className="w-5 h-5" style={{ color: 'var(--accent-brass)' }} />
                ) : (
                  <BookmarkPlus className="w-5 h-5" style={{ color: 'var(--accent-brass)' }} />
                )}
                <span className="text-[10px] sm:text-[11px] font-medium whitespace-nowrap">حفظ</span>
              </button>

              <button
                type="button"
                onClick={onGoToBookmark}
                disabled={!savedBookmark}
                className="flex-1 flex flex-col items-center justify-center gap-1 py-2 px-1 rounded-sm cursor-pointer transition-colors hover:bg-[var(--bg-surface)] disabled:opacity-40 disabled:cursor-not-allowed min-h-[52px]"
                style={{ color: 'var(--text-ink)' }}
                aria-label="انتقال إلى العلامة"
              >
                <Bookmark
                  className="w-5 h-5"
                  style={{ color: savedBookmark ? 'var(--accent-brass)' : 'var(--text-muted)' }}
                  fill={savedBookmark ? 'currentColor' : 'none'}
                />
                <span className="text-[10px] sm:text-[11px] font-medium whitespace-nowrap tabular-nums">
                  {savedBookmark
                    ? savedBookmark.page === KHATM_DUA_PAGE
                      ? 'الدعاء'
                      : `ص ${toArabicDigits(savedBookmark.page)}`
                    : 'العلامة'}
                </span>
              </button>

              <button
                type="button"
                onClick={onOpenSettings}
                className="flex-1 flex flex-col items-center justify-center gap-1 py-2 px-1 rounded-sm cursor-pointer transition-colors hover:bg-[var(--bg-surface)] min-h-[52px]"
                style={{ color: 'var(--text-ink)' }}
                aria-label="الإعدادات"
              >
                <SlidersHorizontal className="w-5 h-5" style={{ color: 'var(--text-secondary)' }} />
                <span className="text-[10px] sm:text-[11px] font-medium whitespace-nowrap">الإعدادات</span>
              </button>
            </div>
          </div>
        </div>
      </nav>
    </>
  );
}
