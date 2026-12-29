import { memo, useLayoutEffect, useRef, useState } from 'react';
import {
  KHATM_DUA_LARGE_SLIDES,
  KHATM_DUA_PARAGRAPHS,
  KHATM_DUA_TITLE,
} from '../data/khatmDua';
import { toArabicDigits } from '../data/quranMeta';
import type { FontScaleMode } from '../types/quran';
import { FrameDivider } from './Ornaments';

interface KhatmDuaPageViewProps {
  fontScale: FontScaleMode;
  subPage?: number;
}

const DUA_SCALE_FACTORS: Record<FontScaleMode, number> = {
  small: 0.78,
  medium: 0.94,
  large: 1.0,
};

let duaFontsReady = false;

/**
 * Framed archival page for Dua Khatm Al-Quran (دعاء ختم القرآن) right after Surah An-Nas.
 * Strictly zero vertical scroll; in Large mode it splits cleanly across 3 horizontal slides.
 */
export const KhatmDuaPageView = memo(function KhatmDuaPageView({
  fontScale,
  subPage = 0,
}: KhatmDuaPageViewProps) {
  const bodyRef = useRef<HTMLDivElement | null>(null);
  const contentRef = useRef<HTMLDivElement | null>(null);

  const isLarge = fontScale === 'large';
  const totalSlides = isLarge ? KHATM_DUA_LARGE_SLIDES.length : 1;
  const safeSub = Math.max(0, Math.min(totalSlides - 1, subPage));
  const paragraphs = isLarge ? KHATM_DUA_LARGE_SLIDES[safeSub] : KHATM_DUA_PARAGRAPHS;

  const [metrics, setMetrics] = useState<{ fs: number; lh: number }>({
    fs: isLarge ? 26 : 18,
    lh: isLarge ? 1.95 : 1.75,
  });

  useLayoutEffect(() => {
    const container = bodyRef.current;
    const inner = contentRef.current;
    if (!container || !inner) return;

    let disposed = false;

    const measure = () => {
      if (disposed) return;
      const availH = container.clientHeight;
      const availW = container.clientWidth;
      if (availH <= 0 || availW <= 0) return;

      const targetH = Math.max(80, availH - 8);
      const lh = isLarge ? 1.9 : 1.74;
      let low = 11;
      let high = isLarge ? 36 : 30;
      let best = low;

      inner.style.lineHeight = String(lh);

      for (let i = 0; i < 8; i += 1) {
        const mid = (low + high) / 2;
        inner.style.fontSize = `${mid.toFixed(1)}px`;
        if (inner.scrollHeight <= targetH && inner.scrollWidth <= availW + 2) {
          best = mid;
          low = mid;
        } else {
          high = mid;
        }
      }

      const factor = DUA_SCALE_FACTORS[fontScale] ?? 0.94;
      let finalFs = Math.max(10.5, Math.floor(best * factor * 10) / 10);
      inner.style.fontSize = `${finalFs}px`;

      while (
        (inner.scrollHeight > targetH || inner.scrollWidth > availW + 2) &&
        finalFs > 10
      ) {
        finalFs = Math.round((finalFs - 0.5) * 10) / 10;
        inner.style.fontSize = `${finalFs}px`;
      }

      setMetrics((prev) =>
        prev.fs === finalFs && prev.lh === lh ? prev : { fs: finalFs, lh },
      );
    };

    measure();
    if (
      !duaFontsReady &&
      typeof document !== 'undefined' &&
      document.fonts &&
      document.fonts.ready
    ) {
      document.fonts.ready.then(() => {
        duaFontsReady = true;
        if (!disposed) measure();
      });
    }

    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    if (ro) ro.observe(container);
    else window.addEventListener('resize', measure, { passive: true });

    return () => {
      disposed = true;
      if (ro) ro.disconnect();
      else window.removeEventListener('resize', measure);
    };
  }, [fontScale, isLarge, safeSub]);

  return (
    <article
      className="mushaf-sheet relative mx-auto w-full h-full max-w-[860px] rounded-sm border p-1 sm:p-2 select-none overflow-hidden"
      style={{
        borderColor: 'var(--border-hairline)',
        WebkitUserSelect: 'none',
        userSelect: 'none',
        WebkitTouchCallout: 'none',
        WebkitTapHighlightColor: 'transparent',
        touchAction: 'none',
      }}
    >
      <div
        className="border rounded-sm px-2.5 sm:px-6 py-1.5 sm:py-2.5 h-full flex flex-col justify-between overflow-hidden"
        style={{ borderColor: 'var(--border-frame)' }}
      >
        <header
          className="flex items-center justify-between gap-4 pb-1 mb-1 border-b text-[11px] sm:text-xs font-amiri shrink-0 pointer-events-none"
          style={{
            borderColor: 'var(--border-hairline)',
            color: 'var(--text-secondary)',
          }}
        >
          <span className="truncate">خاتمة المصحف الشريف</span>
          <span className="whitespace-nowrap shrink-0">دعاء الختم</span>
        </header>

        <div
          ref={bodyRef}
          className="flex-1 min-h-0 w-full flex flex-col justify-center overflow-hidden pointer-events-none"
        >
          <div
            ref={contentRef}
            className="w-full space-y-2.5"
            style={{
              fontSize: `${metrics.fs}px`,
              lineHeight: metrics.lh,
              color: 'var(--text-ink)',
            }}
          >
            {safeSub === 0 && (
              <div
                className="relative my-1.5 py-2 px-4 text-center rounded-sm border-y"
                style={{
                  backgroundColor: 'var(--accent-brass-soft)',
                  borderColor: 'var(--accent-brass)',
                }}
              >
                <div
                  className="font-amiri font-bold leading-snug"
                  style={{
                    fontSize: '1.18em',
                    color: 'var(--text-ink)',
                  }}
                >
                  {KHATM_DUA_TITLE}
                </div>
              </div>
            )}

            <div className="font-amiri text-center space-y-2">
              {paragraphs.map((p, idx) => (
                <p key={idx} className="leading-[inherit]">
                  {p}
                </p>
              ))}
            </div>
          </div>
        </div>

        <footer className="mt-1 pt-0.5 shrink-0 pointer-events-none">
          <FrameDivider />
          <div className="flex items-center justify-between gap-4 text-[10px] sm:text-xs">
            <span className="w-16 text-right" style={{ color: 'var(--text-muted)' }}>
              ختم القرآن
            </span>

            <div
              className="font-amiri font-bold text-xs sm:text-sm"
              style={{ color: 'var(--text-ink)' }}
            >
              دعاء الختم
            </div>

            <span
              className="w-16 text-left tabular-nums"
              dir="ltr"
              style={{ color: 'var(--text-muted)' }}
            >
              {totalSlides > 1
                ? `${toArabicDigits(safeSub + 1)} / ${toArabicDigits(totalSlides)}`
                : ''}
            </span>
          </div>
        </footer>
      </div>
    </article>
  );
});
