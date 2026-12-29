import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
  offset: number;
}

// Fast, crisp ease-out page transition (within 180ms–220ms target window)
const SLIDE_DURATION_MS = 200;
const SLIDE_EASING = 'cubic-bezier(0.22, 1, 0.36, 1)';
const SLIDE_TRANSITION = `transform ${SLIDE_DURATION_MS}ms ${SLIDE_EASING}`;

let pagerFontsResolvedOnce = false;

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
 * Memoized 3-layer GPU-composited RTL Mushaf carousel (strictly mounts current ±1 slide).
 * Dragging drives `translate3d(...)` directly inside `requestAnimationFrame` with zero React re-renders.
 */
export const MushafSlidePager = memo(function MushafSlidePager({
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
  const nextLayerRef = useRef<HTMLDivElement | null>(null);
  const currLayerRef = useRef<HTMLDivElement | null>(null);
  const prevLayerRef = useRef<HTMLDivElement | null>(null);

  const dragRef = useRef<DragState | null>(null);
  const rafRef = useRef<number | null>(null);
  const animatingRef = useRef(false);
  const commitTimerRef = useRef<number | null>(null);

  const [containerSize, setContainerSize] = useState<{ w: number; h: number }>({
    w: typeof window !== 'undefined' ? window.innerWidth : 390,
    h: typeof window !== 'undefined' ? Math.max(420, window.innerHeight - 60) : 760,
  });
  const [fontVersion, setFontVersion] = useState(() => (pagerFontsResolvedOnce ? 1 : 0));

  const applyLayerTransforms = useCallback(
    (offsetPx: number, animate: boolean) => {
      const tr = animate ? SLIDE_TRANSITION : 'none';
      const nextEl = nextLayerRef.current;
      const currEl = currLayerRef.current;
      const prevEl = prevLayerRef.current;

      if (nextEl) {
        nextEl.style.transition = tr;
        nextEl.style.transform = `translate3d(calc(-100% + ${offsetPx}px), 0, 0)`;
      }
      if (currEl) {
        currEl.style.transition = tr;
        currEl.style.transform = `translate3d(${offsetPx}px, 0, 0)`;
      }
      if (prevEl) {
        prevEl.style.transition = tr;
        prevEl.style.transform = `translate3d(calc(100% + ${offsetPx}px), 0, 0)`;
      }
    },
    [],
  );

  const applyTargetTransforms = useCallback(
    (direction: 'center' | 'next' | 'prev', animate: boolean) => {
      const tr = animate ? SLIDE_TRANSITION : 'none';
      const nextEl = nextLayerRef.current;
      const currEl = currLayerRef.current;
      const prevEl = prevLayerRef.current;

      let nextT = 'translate3d(-100%, 0, 0)';
      let currT = 'translate3d(0%, 0, 0)';
      let prevT = 'translate3d(100%, 0, 0)';

      if (direction === 'next') {
        nextT = 'translate3d(0%, 0, 0)';
        currT = 'translate3d(100%, 0, 0)';
        prevT = 'translate3d(200%, 0, 0)';
      } else if (direction === 'prev') {
        nextT = 'translate3d(-200%, 0, 0)';
        currT = 'translate3d(-100%, 0, 0)';
        prevT = 'translate3d(0%, 0, 0)';
      }

      if (nextEl) {
        nextEl.style.transition = tr;
        nextEl.style.transform = nextT;
      }
      if (currEl) {
        currEl.style.transition = tr;
        currEl.style.transform = currT;
      }
      if (prevEl) {
        prevEl.style.transition = tr;
        prevEl.style.transform = prevT;
      }
    },
    [],
  );

  const setLayersWillChange = useCallback((active: boolean) => {
    const value = active ? 'transform' : 'auto';
    if (nextLayerRef.current) nextLayerRef.current.style.willChange = value;
    if (currLayerRef.current) currLayerRef.current.style.willChange = value;
    if (prevLayerRef.current) prevLayerRef.current.style.willChange = value;
  }, []);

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
      window.addEventListener('resize', update, { passive: true });
    }

    return () => {
      if (ro) ro.disconnect();
      else window.removeEventListener('resize', update);
    };
  }, []);

  // Re-paginate large-print slides ONCE after Amiri Quran webfont finishes loading
  useEffect(() => {
    if (pagerFontsResolvedOnce) return;
    if (typeof document === 'undefined' || !document.fonts || !document.fonts.ready) {
      return;
    }
    let alive = true;
    document.fonts.ready.then(() => {
      if (!alive || pagerFontsResolvedOnce) return;
      pagerFontsResolvedOnce = true;
      clearLargePaginationCache();
      setFontVersion(1);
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
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
      }
    };
  }, []);

  // Snap layers back cleanly to resting positions whenever current slide changes
  useEffect(() => {
    if (commitTimerRef.current) {
      window.clearTimeout(commitTimerRef.current);
      commitTimerRef.current = null;
    }
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    dragRef.current = null;
    animatingRef.current = false;
    applyTargetTransforms('center', false);
    setLayersWillChange(false);
  }, [currentPage, safeSubPage, applyTargetTransforms, setLayersWillChange]);

  // Recover cleanly if OS notification bar, incoming call, or edge-back gesture steals touch without pointercancel
  useEffect(() => {
    const cancelStuckDrag = () => {
      if (!dragRef.current) return;
      dragRef.current = null;
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      animatingRef.current = false;
      applyTargetTransforms('center', true);
      if (commitTimerRef.current) {
        window.clearTimeout(commitTimerRef.current);
      }
      commitTimerRef.current = window.setTimeout(() => {
        setLayersWillChange(false);
      }, SLIDE_DURATION_MS + 16);
    };

    window.addEventListener('blur', cancelStuckDrag);
    document.addEventListener('visibilitychange', cancelStuckDrag);
    return () => {
      window.removeEventListener('blur', cancelStuckDrag);
      document.removeEventListener('visibilitychange', cancelStuckDrag);
    };
  }, [applyTargetTransforms, setLayersWillChange]);

  const finishTransition = useCallback(
    (direction: 'next' | 'prev' | 'center') => {
      if (commitTimerRef.current) {
        window.clearTimeout(commitTimerRef.current);
      }
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }

      if (direction === 'center') {
        animatingRef.current = true;
        setLayersWillChange(true);
        applyTargetTransforms('center', true);
        commitTimerRef.current = window.setTimeout(() => {
          animatingRef.current = false;
          setLayersWillChange(false);
        }, SLIDE_DURATION_MS);
        return;
      }

      const target = direction === 'next' ? nextSlot : prevSlot;
      if (!target) {
        finishTransition('center');
        return;
      }

      animatingRef.current = true;
      setLayersWillChange(true);
      applyTargetTransforms(direction, true);

      commitTimerRef.current = window.setTimeout(() => {
        animatingRef.current = false;
        onSlideChange(target.page, target.subPage);
      }, SLIDE_DURATION_MS);
    },
    [nextSlot, prevSlot, onSlideChange, applyTargetTransforms, setLayersWillChange],
  );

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
      offset: 0,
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
      // Slide-only mode: lock immediately to horizontal GPU drag
      drag.axis = 'x';
      setLayersWillChange(true);
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Ignore capture errors on synthetic events
      }
    }

    if (drag.axis !== 'x') return;

    drag.offset = (dx > 0 && !nextSlot) || (dx < 0 && !prevSlot) ? dx * 0.2 : dx;

    if (rafRef.current === null) {
      rafRef.current = requestAnimationFrame(() => {
        rafRef.current = null;
        if (dragRef.current && dragRef.current.axis === 'x') {
          applyLayerTransforms(dragRef.current.offset, false);
        }
      });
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

    const width = containerRef.current?.clientWidth || window.innerWidth;
    const threshold = Math.min(58, width * 0.13);

    // Symmetric Arabic Mushaf book physics:
    // Drag RIGHT (dx > 0) -> reveals NEXT slide/page (from left edge)
    // Drag LEFT  (dx < 0) -> reveals PREVIOUS slide/page (from right edge)
    if ((dx > threshold || (dx > 20 && velocity > 0.2)) && nextSlot) {
      finishTransition('next');
    } else if ((dx < -threshold || (dx < -20 && velocity > 0.2)) && prevSlot) {
      finishTransition('prev');
    } else {
      finishTransition('center');
    }
  };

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
      {/* Next slide/page (preload window: +1 page, enters from LEFT when swiping RIGHT) */}
      {nextSlot && (
        <div
          ref={nextLayerRef}
          className="gpu-slide-layer absolute inset-0 w-full h-full px-0.5 sm:px-3"
          style={{
            transform: 'translate3d(-100%, 0, 0)',
            direction: 'rtl',
          }}
        >
          {renderSlotContent(nextSlot, false)}
        </div>
      )}

      {/* Current slide/page (center) */}
      <div
        ref={currLayerRef}
        className="gpu-slide-layer absolute inset-0 w-full h-full px-0.5 sm:px-3"
        style={{
          transform: 'translate3d(0%, 0, 0)',
          direction: 'rtl',
        }}
      >
        {renderSlotContent(currSlot, true)}
      </div>

      {/* Previous slide/page (preload window: -1 page, enters from RIGHT when swiping LEFT) */}
      {prevSlot && (
        <div
          ref={prevLayerRef}
          className="gpu-slide-layer absolute inset-0 w-full h-full px-0.5 sm:px-3"
          style={{
            transform: 'translate3d(100%, 0, 0)',
            direction: 'rtl',
          }}
        >
          {renderSlotContent(prevSlot, false)}
        </div>
      )}
    </div>
  );
});
