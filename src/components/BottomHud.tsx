import {
  Bookmark,
  BookmarkCheck,
  BookmarkPlus,
  BookOpen,
  Layers,
  Play,
  SlidersHorizontal,
  Square,
} from 'lucide-react';
import { TOTAL_MUSHAF_PAGES, toArabicDigits } from '../data/quranMeta';
import type { SavedBookmark } from '../types/quran';

interface BottomHudProps {
  visible: boolean;
  currentPage: number;
  currentSurahName: string;
  currentJuz: number;
  savedBookmark: SavedBookmark | null;
  isSurahPlaying: boolean;
  toastMessage: string | null;
  onOpenSurahs: () => void;
  onOpenJuz: () => void;
  onToggleAudio: () => void;
  onSaveBookmark: () => void;
  onGoToBookmark: () => void;
  onOpenSettings: () => void;
  onScrubPage: (page: number) => void;
}

export function BottomHud({
  visible,
  currentPage,
  currentSurahName,
  currentJuz,
  savedBookmark,
  isSurahPlaying,
  toastMessage,
  onOpenSurahs,
  onOpenJuz,
  onToggleAudio,
  onSaveBookmark,
  onGoToBookmark,
  onOpenSettings,
  onScrubPage,
}: BottomHudProps) {
  const isCurrentBookmarked = savedBookmark?.page === currentPage;

  return (
    <>
      {/* Quiet Top Info Strip (safe-area aware, hidden until tap) */}
      <div
        className={`fixed top-0 inset-x-0 z-40 transition-all duration-200 ${
          visible
            ? 'opacity-100 translate-y-0 pointer-events-auto'
            : 'opacity-0 -translate-y-full pointer-events-none'
        }`}
        aria-hidden={!visible}
      >
        <div
          className="border-b backdrop-blur-md px-4 pb-3"
          style={{
            paddingTop: 'var(--safe-top)',
            backgroundColor: 'color-mix(in srgb, var(--bg-page) 94%, transparent)',
            borderColor: 'var(--border-hairline)',
          }}
        >
          <div className="max-w-[820px] mx-auto flex items-center justify-between gap-4">
            <span
              className="font-amiri font-bold text-lg truncate"
              style={{ color: 'var(--text-ink)' }}
            >
              سورة {currentSurahName}
            </span>
            <span
              className="text-xs tabular-nums whitespace-nowrap shrink-0"
              style={{ color: 'var(--text-secondary)' }}
            >
              الجزء {toArabicDigits(currentJuz)}
              <span className="mx-1.5" aria-hidden="true">·</span>
              صفحة {toArabicDigits(currentPage)} من {toArabicDigits(TOTAL_MUSHAF_PAGES)}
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
        className={`fixed bottom-0 inset-x-0 z-40 transition-all duration-200 ${
          visible
            ? 'opacity-100 translate-y-0 pointer-events-auto'
            : 'opacity-0 translate-y-full pointer-events-none'
        }`}
        aria-hidden={!visible}
      >
        <div
          className="border-t backdrop-blur-md px-2 sm:px-6 pt-3"
          style={{
            paddingBottom: 'var(--safe-bottom)',
            backgroundColor: 'color-mix(in srgb, var(--bg-page) 95%, transparent)',
            borderColor: 'var(--border-hairline)',
            boxShadow: '0 -10px 30px -18px rgba(0,0,0,0.2)',
          }}
        >
          <div className="max-w-[700px] mx-auto space-y-2.5">
            {/* Silent Page Slider */}
            <div className="flex items-center gap-3 px-2">
              <span
                className="text-[11px] tabular-nums w-8 text-right shrink-0"
                style={{ color: 'var(--text-muted)' }}
              >
                {toArabicDigits(currentPage)}
              </span>
              <input
                type="range"
                min={1}
                max={TOTAL_MUSHAF_PAGES}
                value={currentPage}
                onChange={(e) => onScrubPage(Number(e.target.value))}
                className="flex-1 h-1.5 accent-[var(--accent-primary)] cursor-pointer"
                aria-label="شريط الانتقال بين الصفحات"
              />
              <span
                className="text-[11px] tabular-nums w-8 text-left shrink-0"
                style={{ color: 'var(--text-muted)' }}
              >
                {toArabicDigits(TOTAL_MUSHAF_PAGES)}
              </span>
            </div>

            {/* 6 Clean Icon Controls */}
            <div className="flex items-stretch justify-between gap-0.5 sm:gap-1">
              <button
                type="button"
                onClick={onOpenSurahs}
                className="flex flex-col items-center justify-center gap-1 py-2 px-1.5 rounded-sm cursor-pointer transition-colors hover:bg-[var(--bg-surface)] min-h-[52px]"
                style={{ color: 'var(--text-ink)' }}
                aria-label="السور"
              >
                <BookOpen className="w-5 h-5" style={{ color: 'var(--accent-primary)' }} />
                <span className="text-[10px] sm:text-[11px] font-medium whitespace-nowrap">السور</span>
              </button>

              <button
                type="button"
                onClick={onOpenJuz}
                className="flex flex-col items-center justify-center gap-1 py-2 px-1.5 rounded-sm cursor-pointer transition-colors hover:bg-[var(--bg-surface)] min-h-[52px]"
                style={{ color: 'var(--text-ink)' }}
                aria-label="الأجزاء"
              >
                <Layers className="w-5 h-5" style={{ color: 'var(--accent-primary)' }} />
                <span className="text-[10px] sm:text-[11px] font-medium whitespace-nowrap">الأجزاء</span>
              </button>

              <button
                type="button"
                onClick={onToggleAudio}
                className="flex flex-col items-center justify-center gap-1 py-2 px-1.5 rounded-sm cursor-pointer transition-colors hover:bg-[var(--bg-surface)] min-h-[52px]"
                style={{
                  color: isSurahPlaying ? 'var(--accent-primary)' : 'var(--text-ink)',
                }}
                aria-label={isSurahPlaying ? 'إيقاف التلاوة' : 'تشغيل السورة كاملة'}
              >
                {isSurahPlaying ? (
                  <Square
                    className="w-4 h-4"
                    fill="currentColor"
                    style={{ color: 'var(--accent-primary)' }}
                  />
                ) : (
                  <Play
                    className="w-5 h-5"
                    fill="currentColor"
                    style={{ color: 'var(--accent-primary)' }}
                  />
                )}
                <span className="text-[10px] sm:text-[11px] font-medium whitespace-nowrap">
                  {isSurahPlaying ? 'إيقاف' : 'تشغيل'}
                </span>
              </button>

              <button
                type="button"
                onClick={onSaveBookmark}
                className="flex flex-col items-center justify-center gap-1 py-2 px-1.5 rounded-sm cursor-pointer transition-colors hover:bg-[var(--bg-surface)] min-h-[52px]"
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
                <span className="text-[10px] sm:text-[11px] font-medium whitespace-nowrap">حفظ العلامة</span>
              </button>

              <button
                type="button"
                onClick={onGoToBookmark}
                disabled={!savedBookmark}
                className="flex flex-col items-center justify-center gap-1 py-2 px-1.5 rounded-sm cursor-pointer transition-colors hover:bg-[var(--bg-surface)] disabled:opacity-40 disabled:cursor-not-allowed min-h-[52px]"
                style={{ color: 'var(--text-ink)' }}
                aria-label="انتقال إلى العلامة"
              >
                <Bookmark
                  className="w-5 h-5"
                  style={{ color: savedBookmark ? 'var(--accent-brass)' : 'var(--text-muted)' }}
                  fill={savedBookmark ? 'currentColor' : 'none'}
                />
                <span className="text-[10px] sm:text-[11px] font-medium whitespace-nowrap">
                  {savedBookmark ? `إلى ص ${toArabicDigits(savedBookmark.page)}` : 'إلى العلامة'}
                </span>
              </button>

              <button
                type="button"
                onClick={onOpenSettings}
                className="flex flex-col items-center justify-center gap-1 py-2 px-1.5 rounded-sm cursor-pointer transition-colors hover:bg-[var(--bg-surface)] min-h-[52px]"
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
