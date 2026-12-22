import { useEffect, useRef, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { TOTAL_MUSHAF_PAGES } from '../data/quranMeta';
import type { QuranAyah } from '../types/quran';
import { MushafPageView } from './MushafPageView';

interface MushafSlidePagerProps {
  currentPage: number;
  pagesData: Record<number, QuranAyah[]>;
  loadingCurrent: boolean;
  errorCurrent: string | null;
  onRetry: () => void;
  onPageChange: (page: number) => void;
  onTapPage: () => void;
  playingSurahNumber: number | null;
  isAudioPlaying: boolean;
  savedBookmarkPage: number | null;
}

interface DragState {
  pointerId: number;
  startX: number;
  startY: number;
  startTime: number;
  lastX: number;
  lastTime: number;
  axis: 'none' | 'x' | 'y';
}

const SLIDE_DURATION_MS = 260;

/**
 * Symmetric 3-layer absolute-positioned RTL Mushaf carousel.
 * Guarantees BOTH Next (swipe right -> page + 1) AND Previous (swipe left -> page - 1)
 * animate smoothly with identical physics on mobile touch and desktop mouse.
 */
export function MushafSlidePager({
  currentPage,
  pagesData,
  loadingCurrent,
  errorCurrent,
  onRetry,
  onPageChange,
  onTapPage,
  playingSurahNumber,
  isAudioPlaying,
  savedBookmarkPage,
}: MushafSlidePagerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<DragState | null>(null);
  const animatingRef = useRef(false);
  const commitTimerRef = useRef<number | null>(null);

  const [dragOffset, setDragOffset] = useState(0);
  const [animatingTo, setAnimatingTo] = useState<'center' | 'next' | 'prev' | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const prevPage = currentPage > 1 ? currentPage - 1 : null;
  const nextPage = currentPage < TOTAL_MUSHAF_PAGES ? currentPage + 1 : null;

  useEffect(() => {
    return () => {
      if (commitTimerRef.current) {
        window.clearTimeout(commitTimerRef.current);
      }
    };
  }, []);

  // Reset cleanly whenever currentPage changes externally or after commit
  useEffect(() => {
    if (commitTimerRef.current) {
      window.clearTimeout(commitTimerRef.current);
      commitTimerRef.current = null;
    }
    animatingRef.current = false;
    setAnimatingTo(null);
    setDragOffset(0);
    setIsDragging(false);
  }, [currentPage]);

  const finishTransition = (direction: 'next' | 'prev' | 'center') => {
    if (commitTimerRef.current) {
      window.clearTimeout(commitTimerRef.current);
    }

    if (direction === 'center') {
      animatingRef.current = true;
      setAnimatingTo('center');
      setDragOffset(0);
      commitTimerRef.current = window.setTimeout(() => {
        animatingRef.current = false;
        setAnimatingTo(null);
      }, SLIDE_DURATION_MS);
      return;
    }

    const target = direction === 'next' ? nextPage : prevPage;
    if (!target) {
      finishTransition('center');
      return;
    }

    animatingRef.current = true;
    setAnimatingTo(direction);
    setDragOffset(0);

    commitTimerRef.current = window.setTimeout(() => {
      animatingRef.current = false;
      setAnimatingTo(null);
      onPageChange(target);
    }, SLIDE_DURATION_MS);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (animatingRef.current) return;
    if ((e.target as HTMLElement).closest('button, a, input, select, textarea')) {
      return;
    }
    if (e.pointerType === 'mouse' && e.button !== 0) return;

    const now = performance.now();
    dragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      startTime: now,
      lastX: e.clientX,
      lastTime: now,
      axis: 'none',
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;

    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;
    drag.lastX = e.clientX;
    drag.lastTime = performance.now();

    if (drag.axis === 'none') {
      if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
      // Slide-only mode: lock immediately to horizontal drag (never scroll vertically)
      drag.axis = 'x';
      setIsDragging(true);
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Ignore capture errors on synthetic events
      }
    }

    if (drag.axis !== 'x') return;

    // Gentle resistance when attempting to swipe past page 1 or page 604
    if ((dx > 0 && !nextPage) || (dx < 0 && !prevPage)) {
      setDragOffset(dx * 0.2);
    } else {
      setDragOffset(dx);
    }
  };

  const handlePointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    dragRef.current = null;

    const endX = e.clientX || drag.lastX;
    const dx = endX - drag.startX;
    const dy = e.clientY - drag.startY;
    const elapsed = Math.max(1, performance.now() - drag.startTime);
    const velocity = Math.abs(dx) / elapsed;

    // Clean single tap (no drag) strictly toggles the bottom icon bar
    if (
      drag.axis === 'none' &&
      Math.abs(dx) < 10 &&
      Math.abs(dy) < 10 &&
      e.type === 'pointerup'
    ) {
      onTapPage();
      return;
    }

    if (drag.axis !== 'x') return;
    setIsDragging(false);

    const width = containerRef.current?.clientWidth || window.innerWidth;
    const threshold = Math.min(62, width * 0.14);

    // Symmetric Arabic Mushaf book physics:
    // Drag RIGHT (dx > 0) -> reveals NEXT page (from left edge)
    // Drag LEFT  (dx < 0) -> reveals PREVIOUS page (from right edge)
    if ((dx > threshold || (dx > 22 && velocity > 0.22)) && nextPage) {
      finishTransition('next');
    } else if ((dx < -threshold || (dx < -22 && velocity > 0.22)) && prevPage) {
      finishTransition('prev');
    } else {
      finishTransition('center');
    }
  };

  // Exact symmetric absolute panel transforms (zero flex percentage bugs!)
  const transition =
    animatingTo && !isDragging
      ? `transform ${SLIDE_DURATION_MS}ms cubic-bezier(0.22, 1, 0.36, 1)`
      : 'none';

  let nextTransform = `translate3d(calc(-100% + ${dragOffset}px), 0, 0)`;
  let currTransform = `translate3d(${dragOffset}px, 0, 0)`;
  let prevTransform = `translate3d(calc(100% + ${dragOffset}px), 0, 0)`;

  if (animatingTo === 'next') {
    nextTransform = 'translate3d(0%, 0, 0)';
    currTransform = 'translate3d(100%, 0, 0)';
    prevTransform = 'translate3d(200%, 0, 0)';
  } else if (animatingTo === 'prev') {
    nextTransform = 'translate3d(-200%, 0, 0)';
    currTransform = 'translate3d(-100%, 0, 0)';
    prevTransform = 'translate3d(0%, 0, 0)';
  } else if (animatingTo === 'center') {
    nextTransform = 'translate3d(-100%, 0, 0)';
    currTransform = 'translate3d(0%, 0, 0)';
    prevTransform = 'translate3d(100%, 0, 0)';
  }

  const renderPageContent = (pageNum: number | null, isCenter: boolean) => {
    if (!pageNum) return null;
    const ayahs = pagesData[pageNum];

    if (isCenter && loadingCurrent && !ayahs) {
      return (
        <div
          className="mushaf-sheet mx-auto w-full h-full max-w-[820px] rounded-sm border flex flex-col items-center justify-center gap-3"
          style={{ borderColor: 'var(--border-hairline)' }}
        >
          <Loader2 className="w-6 h-6 animate-spin" style={{ color: 'var(--accent-primary)' }} />
          <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
            جارٍ تحميل الصفحة...
          </p>
        </div>
      );
    }

    if (isCenter && errorCurrent && !ayahs) {
      return (
        <div
          className="mushaf-sheet mx-auto w-full h-full max-w-[820px] rounded-sm border flex flex-col items-center justify-center gap-4 px-6 text-center"
          style={{ borderColor: 'var(--border-hairline)' }}
        >
          <p className="text-sm leading-relaxed max-w-sm" style={{ color: 'var(--text-secondary)' }}>
            {errorCurrent}
          </p>
          <button
            type="button"
            onClick={onRetry}
            className="px-5 py-2 text-sm font-medium rounded-sm cursor-pointer"
            style={{
              backgroundColor: 'var(--accent-primary)',
              color: 'var(--accent-on-primary)',
            }}
          >
            إعادة المحاولة
          </button>
        </div>
      );
    }

    if (!ayahs || ayahs.length === 0) {
      return (
        <div
          className="mushaf-sheet mx-auto w-full h-full max-w-[820px] rounded-sm border flex items-center justify-center"
          style={{ borderColor: 'var(--border-hairline)' }}
        >
          <Loader2 className="w-5 h-5 animate-spin opacity-60" style={{ color: 'var(--accent-primary)' }} />
        </div>
      );
    }

    const pageSurah = ayahs[0]?.surah?.number;
    const isSurahPlayingOnPage = Boolean(
      isAudioPlaying && playingSurahNumber !== null && pageSurah === playingSurahNumber,
    );

    return (
      <MushafPageView
        page={pageNum}
        ayahs={ayahs}
        isBookmarkedPage={savedBookmarkPage === pageNum}
        isSurahPlaying={isSurahPlayingOnPage}
      />
    );
  };

  return (
    <div
      ref={containerRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerEnd}
      onPointerCancel={handlePointerEnd}
      className="relative w-full h-full overflow-hidden select-none"
      style={{
        touchAction: 'none',
        overscrollBehavior: 'none',
        direction: 'ltr',
        WebkitUserSelect: 'none',
        WebkitTapHighlightColor: 'transparent',
      }}
      aria-label="صفحات المصحف القابلة للسحب"
    >
      {/* Next page (enters smoothly from LEFT when swiping RIGHT) */}
      {nextPage && (
        <div
          className="absolute inset-0 w-full h-full px-0.5 sm:px-3"
          style={{
            transform: nextTransform,
            transition,
            direction: 'rtl',
            willChange: isDragging || animatingTo ? 'transform' : 'auto',
            contain: 'layout style paint',
          }}
        >
          {renderPageContent(nextPage, false)}
        </div>
      )}

      {/* Current page (center) */}
      <div
        className="absolute inset-0 w-full h-full px-0.5 sm:px-3"
        style={{
          transform: currTransform,
          transition,
          direction: 'rtl',
          willChange: isDragging || animatingTo ? 'transform' : 'auto',
          contain: 'layout style paint',
        }}
      >
        {renderPageContent(currentPage, true)}
      </div>

      {/* Previous page (enters smoothly from RIGHT when swiping LEFT) */}
      {prevPage && (
        <div
          className="absolute inset-0 w-full h-full px-0.5 sm:px-3"
          style={{
            transform: prevTransform,
            transition,
            direction: 'rtl',
            willChange: isDragging || animatingTo ? 'transform' : 'auto',
            contain: 'layout style paint',
          }}
        >
          {renderPageContent(prevPage, false)}
        </div>
      )}
    </div>
  );
}
