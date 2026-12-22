import { useEffect, useRef, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { TOTAL_MUSHAF_PAGES } from '../data/quranMeta';
import type { BookmarkItem, QuranAyah } from '../types/quran';
import { MushafPageView } from './MushafPageView';

interface MushafSlidePagerProps {
  currentPage: number;
  pagesData: Record<number, QuranAyah[]>;
  loadingCurrent: boolean;
  errorCurrent: string | null;
  onRetry: () => void;
  onPageChange: (page: number) => void;
  onTapPage: () => void;
  fontSize: number;
  selectedAyahNumber: number | null;
  playingAyahNumber: number | null;
  bookmarks: BookmarkItem[];
  savedBookmarkPage: number | null;
  onSelectAyah: (ayah: QuranAyah) => void;
  tafsirMaps: Record<number, Record<number, string>>;
  showInlineTafsir: boolean;
}

interface DragState {
  pointerId: number;
  startX: number;
  startY: number;
  startTime: number;
  axis: 'none' | 'x' | 'y';
  lastX: number;
}

const SLIDE_DURATION_MS = 270;

export function MushafSlidePager({
  currentPage,
  pagesData,
  loadingCurrent,
  errorCurrent,
  onRetry,
  onPageChange,
  onTapPage,
  fontSize,
  selectedAyahNumber,
  playingAyahNumber,
  bookmarks,
  savedBookmarkPage,
  onSelectAyah,
  tafsirMaps,
  showInlineTafsir,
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

  // Reset slide position cleanly when currentPage changes from outside (e.g. index/slider/keyboard)
  useEffect(() => {
    animatingRef.current = false;
    setAnimatingTo(null);
    setDragOffset(0);
    setIsDragging(false);
  }, [currentPage]);

  const finishTransition = (direction: 'next' | 'prev' | 'center') => {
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
      window.scrollTo({ top: 0, behavior: 'auto' });
    }, SLIDE_DURATION_MS);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (animatingRef.current) return;
    // Let clicks on interactive buttons (like Ayah medallion) pass through untouched
    if ((e.target as HTMLElement).closest('button, a, input, select, textarea')) {
      return;
    }
    // Only handle primary button on mouse
    if (e.pointerType === 'mouse' && e.button !== 0) return;

    dragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      startTime: performance.now(),
      axis: 'none',
      lastX: e.clientX,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;

    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;
    drag.lastX = e.clientX;

    if (drag.axis === 'none') {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
      if (Math.abs(dx) > Math.abs(dy)) {
        drag.axis = 'x';
        setIsDragging(true);
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          // Ignore capture errors
        }
      } else {
        drag.axis = 'y';
        return;
      }
    }

    if (drag.axis !== 'x') return;

    // Gentle rubber-band resistance at first & last pages
    if ((dx > 0 && !nextPage) || (dx < 0 && !prevPage)) {
      setDragOffset(dx * 0.22);
    } else {
      setDragOffset(dx);
    }
  };

  const handlePointerUpOrCancel = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    dragRef.current = null;

    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;
    const elapsed = Math.max(1, performance.now() - drag.startTime);
    const velocity = Math.abs(dx) / elapsed;

    // Clean tap -> toggle hidden bottom icons!
    if (drag.axis === 'none' && Math.abs(dx) < 10 && Math.abs(dy) < 10 && e.type === 'pointerup') {
      onTapPage();
      return;
    }

    if (drag.axis !== 'x') return;
    setIsDragging(false);

    const width = containerRef.current?.clientWidth || window.innerWidth;
    const threshold = Math.min(90, width * 0.2);

    // RTL Arabic book physics:
    // Swiping RIGHT (dx > 0) turns to the NEXT page (sliding in from left).
    // Swiping LEFT (dx < 0) returns to the PREVIOUS page (sliding in from right).
    if ((dx > threshold || (dx > 35 && velocity > 0.35)) && nextPage) {
      finishTransition('next');
    } else if ((dx < -threshold || (dx < -35 && velocity > 0.35)) && prevPage) {
      finishTransition('prev');
    } else {
      finishTransition('center');
    }
  };

  // Compute GPU-composited track transform
  let transform = 'translate3d(-100%, 0, 0)';
  if (animatingTo === 'next') {
    transform = 'translate3d(0%, 0, 0)';
  } else if (animatingTo === 'prev') {
    transform = 'translate3d(-200%, 0, 0)';
  } else if (animatingTo === 'center') {
    transform = 'translate3d(-100%, 0, 0)';
  } else if (dragOffset !== 0) {
    transform = `translate3d(calc(-100% + ${dragOffset}px), 0, 0)`;
  }

  const transitionStyle =
    animatingTo && !isDragging
      ? `transform ${SLIDE_DURATION_MS}ms cubic-bezier(0.22, 1, 0.36, 1)`
      : 'none';

  const renderSlot = (pageNum: number | null, isCenter: boolean) => {
    if (!pageNum) {
      return <div className="w-full shrink-0" style={{ direction: 'rtl' }} aria-hidden="true" />;
    }

    const ayahs = pagesData[pageNum];

    if (isCenter && loadingCurrent && !ayahs) {
      return (
        <div
          className="w-full shrink-0 px-2 sm:px-5 py-2 sm:py-4"
          style={{ direction: 'rtl' }}
        >
          <div
            className="mushaf-sheet mx-auto w-full max-w-[820px] min-h-[calc(100svh-2rem)] rounded-sm border flex flex-col items-center justify-center gap-3"
            style={{ borderColor: 'var(--border-hairline)' }}
          >
            <Loader2
              className="w-6 h-6 animate-spin"
              style={{ color: 'var(--accent-primary)' }}
            />
            <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
              جارٍ تحميل الصفحة...
            </p>
          </div>
        </div>
      );
    }

    if (isCenter && errorCurrent && !ayahs) {
      return (
        <div
          className="w-full shrink-0 px-2 sm:px-5 py-2 sm:py-4"
          style={{ direction: 'rtl' }}
        >
          <div
            className="mushaf-sheet mx-auto w-full max-w-[820px] min-h-[calc(100svh-2rem)] rounded-sm border flex flex-col items-center justify-center gap-4 px-6 text-center"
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
        </div>
      );
    }

    if (!ayahs || ayahs.length === 0) {
      return (
        <div
          className="w-full shrink-0 px-2 sm:px-5 py-2 sm:py-4"
          style={{ direction: 'rtl' }}
        >
          <div
            className="mushaf-sheet mx-auto w-full max-w-[820px] min-h-[calc(100svh-2rem)] rounded-sm border flex items-center justify-center"
            style={{ borderColor: 'var(--border-hairline)' }}
          >
            <Loader2
              className="w-5 h-5 animate-spin opacity-60"
              style={{ color: 'var(--accent-primary)' }}
            />
          </div>
        </div>
      );
    }

    return (
      <div
        className="w-full shrink-0 px-2 sm:px-5 py-2 sm:py-4"
        style={{ direction: 'rtl' }}
      >
        <MushafPageView
          page={pageNum}
          ayahs={ayahs}
          fontSize={fontSize}
          selectedAyahNumber={selectedAyahNumber}
          playingAyahNumber={playingAyahNumber}
          bookmarks={bookmarks}
          isBookmarkedPage={savedBookmarkPage === pageNum}
          onSelectAyah={onSelectAyah}
          tafsirMap={tafsirMaps[pageNum]}
          showInlineTafsir={showInlineTafsir}
        />
      </div>
    );
  };

  return (
    <div
      ref={containerRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUpOrCancel}
      onPointerCancel={handlePointerUpOrCancel}
      className="relative w-full overflow-x-hidden select-none cursor-grab active:cursor-grabbing"
      style={{
        touchAction: 'pan-y',
        direction: 'ltr',
      }}
      aria-label="صفحات المصحف القابلة للسحب"
    >
      <div
        className="flex items-stretch will-change-transform"
        style={{
          transform,
          transition: transitionStyle,
        }}
      >
        {/* Left slot: Next Page (Arabic Mushaf progresses right -> left) */}
        {renderSlot(nextPage, false)}
        {/* Center slot: Current Page */}
        {renderSlot(currentPage, true)}
        {/* Right slot: Previous Page */}
        {renderSlot(prevPage, false)}
      </div>
    </div>
  );
}
