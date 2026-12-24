import { useEffect, useMemo, useRef, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { KHATM_DUA_PAGE, MAX_READER_PAGE, TOTAL_MUSHAF_PAGES } from '../data/quranMeta';
import { KHATM_DUA_LARGE_SLIDES } from '../data/khatmDua';
import {
  clearLargePaginationCache,
  paginateAyahsForLargeMode,
  type LargeSlide,
} from '../services/largePagination';
import type { FontScaleMode, QuranAyah } from '../types/quran';
import { KhatmDuaPageView } from './KhatmDuaPageView';
import { MushafPageView } from './MushafPageView';

export interface SlideSlot {
  page: number;
  subPage: number;
}

interface MushafSlidePagerProps {
  currentPage: number;
  currentSubPage: number;
  pagesData: Record<number, QuranAyah[]>;
  loadingCurrent: boolean;
  errorCurrent: string | null;
  onRetry: () => void;
  onSlideChange: (page: number, subPage: number) => void;
  onTapPage: () => void;
  savedBookmarkPage: number | null;
  fontScale: FontScaleMode;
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

/** Approximate inner text area inside MushafPageView's double border, header & footer */
function computeInnerFrameSize(outerW: number, outerH: number): { w: number; h: number } {
  const isSm = outerW >= 640;
  const sheetW = Math.min(860, outerW - (isSm ? 24 : 4));
  const innerPadX = isSm ? 58 : 26;
  const innerPadY = isSm ? 104 : 88;
  return {
    w: Math.max(200, sheetW - innerPadX),
    h: Math.max(180, outerH - innerPadY),
  };
}

/**
 * Symmetric 3-layer absolute-positioned RTL Mushaf carousel.
 * Supports BOTH classic 604-page mode (`small` / `medium`)
 * AND large-print multi-slide mode (`large`) where ayahs flow cleanly
 * into extra horizontal slides with zero clipping and zero vertical scroll.
 */
export function MushafSlidePager({
  currentPage,
  currentSubPage,
  pagesData,
  loadingCurrent,
  errorCurrent,
  onRetry,
  onSlideChange,
  onTapPage,
  savedBookmarkPage,
  fontScale,
}: MushafSlidePagerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<DragState | null>(null);
  const animatingRef = useRef(false);
  const commitTimerRef = useRef<number | null>(null);

  const [dragOffset, setDragOffset] = useState(0);
  const [animatingTo, setAnimatingTo] = useState<'center' | 'next' | 'prev' | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [containerSize, setContainerSize] = useState<{ w: number; h: number }>({
    w: typeof window !== 'undefined' ? window.innerWidth : 390,
    h: typeof window !== 'undefined' ? Math.max(420, window.innerHeight - 60) : 760,
  });
  const [fontVersion, setFontVersion] = useState(0);

  // Measure pager viewport accurately for large-print pagination
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const update = () => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      if (w > 0 && h > 0) {
        setContainerSize((prev) =>
          Math.abs(prev.w - w) < 2 && Math.abs(prev.h - h) < 2 ? prev : { w, h },
        );
      }
    };

    update();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(update) : null;
    if (ro) {
      ro.observe(el);
    } else {
      window.addEventListener('resize', update);
    }

    return () => {
      if (ro) ro.disconnect();
      else window.removeEventListener('resize', update);
    };
  }, []);

  // Re-paginate large-print slides once Amiri Quran webfont finishes loading
  useEffect(() => {
    if (typeof document === 'undefined' || !document.fonts || !document.fonts.ready) {
      return;
    }
    let alive = true;
    document.fonts.ready.then(() => {
      if (!alive) return;
      clearLargePaginationCache();
      setFontVersion((v) => v + 1);
    });
    return () => {
      alive = false;
    };
  }, []);

  const isLargeMode = fontScale === 'large';
  const frameSize = useMemo(
    () => computeInnerFrameSize(containerSize.w, containerSize.h),
    [containerSize.w, containerSize.h],
  );

  // Build cached LargeSlide arrays strictly for current & adjacent Mushaf pages
  const currSlides = useMemo<LargeSlide[] | null>(() => {
    if (!isLargeMode) return null;
    const ayahs = pagesData[currentPage];
    if (!ayahs || ayahs.length === 0) return null;
    // fontVersion triggers clean re-pagination after webfont loads
    void fontVersion;
    return paginateAyahsForLargeMode(currentPage, ayahs, frameSize.w, frameSize.h);
  }, [isLargeMode, pagesData, currentPage, frameSize.w, frameSize.h, fontVersion]);

  const prevPageSlides = useMemo<LargeSlide[] | null>(() => {
    if (!isLargeMode || currentPage <= 1) return null;
    const ayahs = pagesData[currentPage - 1];
    if (!ayahs || ayahs.length === 0) return null;
    void fontVersion;
    return paginateAyahsForLargeMode(currentPage - 1, ayahs, frameSize.w, frameSize.h);
  }, [isLargeMode, pagesData, currentPage, frameSize.w, frameSize.h, fontVersion]);

  const nextPageSlides = useMemo<LargeSlide[] | null>(() => {
    if (!isLargeMode || currentPage >= TOTAL_MUSHAF_PAGES) return null;
    const ayahs = pagesData[currentPage + 1];
    if (!ayahs || ayahs.length === 0) return null;
    void fontVersion;
    return paginateAyahsForLargeMode(currentPage + 1, ayahs, frameSize.w, frameSize.h);
  }, [isLargeMode, pagesData, currentPage, frameSize.w, frameSize.h, fontVersion]);

  const currTotalSubSlides =
    currentPage === KHATM_DUA_PAGE
      ? isLargeMode
        ? KHATM_DUA_LARGE_SLIDES.length
        : 1
      : currSlides
        ? currSlides.length
        : 1;

  const safeSubPage = Math.max(0, Math.min(currTotalSubSlides - 1, currentSubPage));

  // Clamp parent subPage cleanly if screen resized / font loaded and slide count shrank
  useEffect(() => {
    if (currentPage === KHATM_DUA_PAGE) {
      if (currentSubPage >= currTotalSubSlides) {
        onSlideChange(currentPage, Math.max(0, currTotalSubSlides - 1));
      }
      return;
    }
    if (isLargeMode && currSlides && currentSubPage >= currSlides.length) {
      onSlideChange(currentPage, Math.max(0, currSlides.length - 1));
    }
  }, [isLargeMode, currSlides, currTotalSubSlides, currentSubPage, currentPage, onSlideChange]);

  const nextSlot: SlideSlot | null = useMemo(() => {
    if (isLargeMode && safeSubPage < currTotalSubSlides - 1) {
      return { page: currentPage, subPage: safeSubPage + 1 };
    }
    if (currentPage < MAX_READER_PAGE) {
      return { page: currentPage + 1, subPage: 0 };
    }
    return null;
  }, [isLargeMode, safeSubPage, currTotalSubSlides, currentPage]);

  const prevSlot: SlideSlot | null = useMemo(() => {
    if (isLargeMode && safeSubPage > 0) {
      return { page: currentPage, subPage: safeSubPage - 1 };
    }
    if (currentPage > 1) {
      if (currentPage === KHATM_DUA_PAGE) {
        const targetSub =
          isLargeMode && prevPageSlides ? Math.max(0, prevPageSlides.length - 1) : 0;
        return { page: TOTAL_MUSHAF_PAGES, subPage: targetSub };
      }
      const targetSub =
        isLargeMode && prevPageSlides ? Math.max(0, prevPageSlides.length - 1) : 0;
      return { page: currentPage - 1, subPage: targetSub };
    }
    return null;
  }, [isLargeMode, safeSubPage, currentPage, prevPageSlides]);

  useEffect(() => {
    return () => {
      if (commitTimerRef.current) {
        window.clearTimeout(commitTimerRef.current);
      }
    };
  }, []);

  // Reset cleanly whenever current slide changes
  useEffect(() => {
    if (commitTimerRef.current) {
      window.clearTimeout(commitTimerRef.current);
      commitTimerRef.current = null;
    }
    dragRef.current = null;
    animatingRef.current = false;
    setAnimatingTo(null);
    setDragOffset(0);
    setIsDragging(false);
  }, [currentPage, safeSubPage]);

  // Recover cleanly if OS notification bar, incoming call, or edge-back gesture steals touch without pointercancel
  useEffect(() => {
    const cancelStuckDrag = () => {
      if (!dragRef.current) return;
      dragRef.current = null;
      animatingRef.current = false;
      setIsDragging(false);
      setAnimatingTo('center');
      setDragOffset(0);
      if (commitTimerRef.current) {
        window.clearTimeout(commitTimerRef.current);
      }
      commitTimerRef.current = window.setTimeout(() => {
        setAnimatingTo(null);
      }, SLIDE_DURATION_MS);
    };

    window.addEventListener('blur', cancelStuckDrag);
    document.addEventListener('visibilitychange', cancelStuckDrag);
    return () => {
      window.removeEventListener('blur', cancelStuckDrag);
      document.removeEventListener('visibilitychange', cancelStuckDrag);
    };
  }, []);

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

    const target = direction === 'next' ? nextSlot : prevSlot;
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
      onSlideChange(target.page, target.subPage);
    }, SLIDE_DURATION_MS);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (animatingRef.current) return;
    if ((e.target as HTMLElement).closest('button, a, input, select, textarea')) {
      return;
    }
    if (e.pointerType === 'mouse' && e.button !== 0) return;

    const now = typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now();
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
    drag.lastTime = typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now();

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

    if ((dx > 0 && !nextSlot) || (dx < 0 && !prevSlot)) {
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
    const nowEnd = typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now();
    const elapsed = Math.max(1, nowEnd - drag.startTime);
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
    // Drag RIGHT (dx > 0) -> reveals NEXT slide/page (from left edge)
    // Drag LEFT  (dx < 0) -> reveals PREVIOUS slide/page (from right edge)
    if ((dx > threshold || (dx > 22 && velocity > 0.22)) && nextSlot) {
      finishTransition('next');
    } else if ((dx < -threshold || (dx < -22 && velocity > 0.22)) && prevSlot) {
      finishTransition('prev');
    } else {
      finishTransition('center');
    }
  };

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

  const getSlideForSlot = (slot: SlideSlot): LargeSlide | undefined => {
    if (!isLargeMode) return undefined;
    if (slot.page === currentPage) return currSlides?.[slot.subPage];
    if (slot.page === currentPage + 1) return nextPageSlides?.[slot.subPage];
    if (slot.page === currentPage - 1) return prevPageSlides?.[slot.subPage];
    return undefined;
  };

  const renderSlotContent = (slot: SlideSlot | null, isCenter: boolean) => {
    if (!slot) return null;
    if (slot.page === KHATM_DUA_PAGE) {
      return <KhatmDuaPageView fontScale={fontScale} subPage={slot.subPage} />;
    }
    const ayahs = pagesData[slot.page];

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

    return (
      <MushafPageView
        page={slot.page}
        ayahs={ayahs}
        isBookmarkedPage={savedBookmarkPage === slot.page}
        fontScale={fontScale}
        largeSlide={getSlideForSlot(slot)}
      />
    );
  };

  const currSlot: SlideSlot = { page: currentPage, subPage: safeSubPage };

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
      {/* Next slide/page (enters smoothly from LEFT when swiping RIGHT) */}
      {nextSlot && (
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
          {renderSlotContent(nextSlot, false)}
        </div>
      )}

      {/* Current slide/page (center) */}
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
        {renderSlotContent(currSlot, true)}
      </div>

      {/* Previous slide/page (enters smoothly from RIGHT when swiping LEFT) */}
      {prevSlot && (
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
          {renderSlotContent(prevSlot, false)}
        </div>
      )}
    </div>
  );
}
