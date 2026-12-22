import { memo } from 'react';
import { toArabicDigits } from '../data/quranMeta';

interface AyahMedallionProps {
  number: number;
  isBookmarked?: boolean;
  isPlaying?: boolean;
}

/** Authentic 8-point rosette ayah-end medallion in lightweight memoized inline SVG */
export const AyahMedallion = memo(function AyahMedallion({
  number,
  isBookmarked,
  isPlaying,
}: AyahMedallionProps) {
  const strokeColor = isPlaying ? 'var(--accent-primary)' : 'var(--accent-brass)';
  const fillColor = isBookmarked
    ? 'var(--accent-brass-soft)'
    : isPlaying
      ? 'var(--highlight-ayah)'
      : 'transparent';

  return (
    <span
      className="inline-flex items-center justify-center align-middle mx-0.5 relative select-none pointer-events-none"
      style={{ width: '1.38em', height: '1.38em' }}
      aria-label={`الآية ${number}`}
    >
      <svg viewBox="0 0 36 36" className="w-full h-full" aria-hidden="true">
        <path
          d="M18 2 L22.2 6.8 L28.5 6.8 L29.2 13 L34 18 L29.2 23 L28.5 29.2 L22.2 29.2 L18 34 L13.8 29.2 L7.5 29.2 L6.8 23 L2 18 L6.8 13 L7.5 6.8 L13.8 6.8 Z"
          fill={fillColor}
          stroke={strokeColor}
          strokeWidth="1.25"
          strokeLinejoin="round"
        />
        <circle
          cx="18"
          cy="18"
          r="10.2"
          fill="none"
          stroke={strokeColor}
          strokeWidth="0.7"
          opacity="0.75"
        />
      </svg>
      <span
        className="absolute inset-0 flex items-center justify-center font-ui leading-none font-semibold tabular-nums"
        dir="ltr"
        style={{
          fontSize: number >= 100 ? '0.39em' : number >= 10 ? '0.45em' : '0.5em',
          color: isPlaying ? 'var(--accent-primary)' : 'var(--text-ink)',
          paddingTop: '0.02em',
        }}
      >
        {toArabicDigits(number)}
      </span>
    </span>
  );
});

interface SurahHeaderCartoucheProps {
  name: string;
  surahNumber: number;
  revelationLabel: string;
  ayahCount: number;
}

/** Classical manuscript Surah banner — memoized & non-selectable */
export const SurahHeaderCartouche = memo(function SurahHeaderCartouche({
  name,
  surahNumber,
  revelationLabel,
  ayahCount,
}: SurahHeaderCartoucheProps) {
  const cleanTitle = name.replace(/^سُورَةُ\s*/u, '').trim();

  return (
    <div
      className="my-1 sm:my-1.5 select-none pointer-events-none"
      aria-label={`سورة ${cleanTitle}`}
    >
      <div
        className="relative flex items-center justify-between px-3 sm:px-5 py-1.5 sm:py-2 border rounded-sm"
        style={{
          borderColor: 'var(--border-frame)',
          backgroundColor: 'var(--accent-brass-soft)',
        }}
      >
        <svg viewBox="0 0 28 28" className="w-4 h-4 sm:w-5 sm:h-5 shrink-0 opacity-85" aria-hidden="true">
          <rect
            x="6"
            y="6"
            width="16"
            height="16"
            fill="none"
            stroke="var(--accent-brass)"
            strokeWidth="1.2"
            transform="rotate(45 14 14)"
          />
          <rect
            x="6"
            y="6"
            width="16"
            height="16"
            fill="none"
            stroke="var(--accent-primary)"
            strokeWidth="0.9"
          />
          <circle cx="14" cy="14" r="2.2" fill="var(--accent-brass)" />
        </svg>

        <div className="text-center px-2 flex-1 min-w-0">
          <h2
            className="font-amiri font-bold text-lg sm:text-xl leading-tight"
            style={{ color: 'var(--text-ink)' }}
          >
            سُورَةُ {cleanTitle}
          </h2>
          <p
            className="text-[10px] sm:text-[11px] tracking-normal font-ui tabular-nums"
            style={{ color: 'var(--text-muted)' }}
          >
            <span>{revelationLabel}</span>
            <span className="mx-1.5" aria-hidden="true">·</span>
            <span>{toArabicDigits(ayahCount)} آيات</span>
            <span className="mx-1.5" aria-hidden="true">·</span>
            <span>ترتيبها {toArabicDigits(surahNumber)}</span>
          </p>
        </div>

        <svg viewBox="0 0 28 28" className="w-4 h-4 sm:w-5 sm:h-5 shrink-0 opacity-85" aria-hidden="true">
          <rect
            x="6"
            y="6"
            width="16"
            height="16"
            fill="none"
            stroke="var(--accent-brass)"
            strokeWidth="1.2"
            transform="rotate(45 14 14)"
          />
          <rect
            x="6"
            y="6"
            width="16"
            height="16"
            fill="none"
            stroke="var(--accent-primary)"
            strokeWidth="0.9"
          />
          <circle cx="14" cy="14" r="2.2" fill="var(--accent-brass)" />
        </svg>
      </div>
    </div>
  );
});

/** Quiet corner bracket ornament for the Mushaf page frame */
export const FrameDivider = memo(function FrameDivider() {
  return (
    <div className="flex items-center justify-center gap-3 my-1 opacity-70 pointer-events-none" aria-hidden="true">
      <div className="h-px flex-1 max-w-28" style={{ backgroundColor: 'var(--border-frame)' }} />
      <svg viewBox="0 0 24 12" className="w-5 h-2.5">
        <path
          d="M12 1 L18 6 L12 11 L6 6 Z"
          fill="none"
          stroke="var(--accent-brass)"
          strokeWidth="1"
        />
        <circle cx="12" cy="6" r="1.4" fill="var(--accent-brass)" />
      </svg>
      <div className="h-px flex-1 max-w-28" style={{ backgroundColor: 'var(--border-frame)' }} />
    </div>
  );
});
