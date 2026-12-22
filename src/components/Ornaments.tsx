import { toArabicDigits } from '../data/quranMeta';

interface AyahMedallionProps {
  number: number;
  isBookmarked?: boolean;
  isPlaying?: boolean;
}

/** Authentic 8-point rosette ayah-end medallion in inline SVG */
export function AyahMedallion({ number, isBookmarked, isPlaying }: AyahMedallionProps) {
  const strokeColor = isPlaying
    ? 'var(--accent-primary)'
    : isBookmarked
      ? 'var(--accent-brass)'
      : 'var(--accent-brass)';
  const fillColor = isBookmarked
    ? 'var(--accent-brass-soft)'
    : isPlaying
      ? 'var(--highlight-ayah)'
      : 'transparent';

  return (
    <span
      className="inline-flex items-center justify-center align-middle mx-1.5 relative select-none"
      style={{ width: '1.52em', height: '1.52em' }}
      aria-label={`الآية ${number}`}
    >
      <svg
        viewBox="0 0 36 36"
        className="w-full h-full"
        aria-hidden="true"
      >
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
        className="absolute inset-0 flex items-center justify-center font-amiri leading-none font-bold"
        style={{
          fontSize: number >= 100 ? '0.43em' : number >= 10 ? '0.5em' : '0.56em',
          color: isPlaying ? 'var(--accent-primary)' : 'var(--text-ink)',
          paddingTop: '0.06em',
        }}
      >
        {toArabicDigits(number)}
      </span>
    </span>
  );
}

interface SurahHeaderCartoucheProps {
  name: string;
  surahNumber: number;
  revelationLabel: string;
  ayahCount: number;
}

/** Classical manuscript Surah banner inspired by Madani Mushaf typography */
export function SurahHeaderCartouche({
  name,
  surahNumber,
  revelationLabel,
  ayahCount,
}: SurahHeaderCartoucheProps) {
  const cleanTitle = name.replace(/^سُورَةُ\s*/u, '').trim();

  return (
    <div className="my-5 sm:my-6 select-none" aria-label={`سورة ${cleanTitle}`}>
      <div
        className="relative flex items-center justify-between px-4 sm:px-8 py-3 sm:py-3.5 border rounded-sm"
        style={{
          borderColor: 'var(--border-frame)',
          background:
            'linear-gradient(180deg, var(--accent-brass-soft) 0%, transparent 100%)',
        }}
      >
        {/* Right corner geometric ornament */}
        <svg
          viewBox="0 0 28 28"
          className="w-6 h-6 sm:w-7 sm:h-7 shrink-0 opacity-85"
          aria-hidden="true"
        >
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

        {/* Center Surah Title + Quiet unboxed metadata */}
        <div className="text-center px-3 flex-1 min-w-0">
          <h2
            className="font-amiri font-bold text-2xl sm:text-[1.85rem] leading-tight"
            style={{ color: 'var(--text-ink)' }}
          >
            سُورَةُ {cleanTitle}
          </h2>
          <p
            className="text-[11px] sm:text-xs mt-1 tracking-normal font-ui tabular-nums"
            style={{ color: 'var(--text-muted)' }}
          >
            <span>{revelationLabel}</span>
            <span className="mx-1.5" aria-hidden="true">·</span>
            <span>{toArabicDigits(ayahCount)} آيات</span>
            <span className="mx-1.5" aria-hidden="true">·</span>
            <span>ترتيبها {toArabicDigits(surahNumber)}</span>
          </p>
        </div>

        {/* Left corner geometric ornament */}
        <svg
          viewBox="0 0 28 28"
          className="w-6 h-6 sm:w-7 sm:h-7 shrink-0 opacity-85"
          aria-hidden="true"
        >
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
}

/** Quiet corner bracket ornament for the Mushaf page frame */
export function FrameDivider() {
  return (
    <div className="flex items-center justify-center gap-3 my-4 opacity-70" aria-hidden="true">
      <div className="h-px flex-1 max-w-28" style={{ backgroundColor: 'var(--border-frame)' }} />
      <svg viewBox="0 0 24 12" className="w-6 h-3">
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
}
