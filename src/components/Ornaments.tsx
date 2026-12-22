import { memo } from 'react';
import { toArabicDigits } from '../data/quranMeta';

interface AyahMedallionProps {
  number: number;
  isBookmarked?: boolean;
  isPlaying?: boolean;
}

/**
 * Ornate Madinah Mushaf-style ayah-end rosette medallion.
 * Double-framed scalloped floral star in antique gold & emerald with crisp Western digits (0-9).
 */
export const AyahMedallion = memo(function AyahMedallion({
  number,
  isBookmarked,
  isPlaying,
}: AyahMedallionProps) {
  const outerStroke = isPlaying ? 'var(--accent-primary)' : 'var(--accent-brass)';
  const innerStroke = isPlaying ? 'var(--accent-brass)' : 'var(--accent-primary)';
  const outerFill = isBookmarked
    ? 'var(--accent-brass-soft)'
    : isPlaying
      ? 'var(--highlight-ayah)'
      : 'var(--accent-brass-soft)';

  return (
    <span
      className="inline-flex items-center justify-center align-middle mx-0.5 relative select-none pointer-events-none"
      style={{ width: '1.44em', height: '1.44em' }}
      aria-label={`الآية ${number}`}
    >
      <svg viewBox="0 0 40 40" className="w-full h-full" aria-hidden="true">
        {/* Outer scalloped 8-lobe Mushaf rosette */}
        <path
          d="M20 1.8 C22.3 1.8 23.6 4.4 25.5 5.2 C27.4 6 30.2 5.2 31.8 6.8 C33.4 8.4 32.6 11.2 33.4 13.1 C34.2 15 38.2 17.7 38.2 20 C38.2 22.3 34.2 25 33.4 26.9 C32.6 28.8 33.4 31.6 31.8 33.2 C30.2 34.8 27.4 34 25.5 34.8 C23.6 35.6 22.3 38.2 20 38.2 C17.7 38.2 16.4 35.6 14.5 34.8 C12.6 34 9.8 34.8 8.2 33.2 C6.6 31.6 7.4 28.8 6.6 26.9 C5.8 25 1.8 22.3 1.8 20 C1.8 17.7 5.8 15 6.6 13.1 C7.4 11.2 6.6 8.4 8.2 6.8 C9.8 5.2 12.6 6 14.5 5.2 C16.4 4.4 17.7 1.8 20 1.8 Z"
          fill={outerFill}
          stroke={outerStroke}
          strokeWidth="1.25"
          strokeLinejoin="round"
        />
        {/* Inner crisp emerald ring */}
        <circle
          cx="20"
          cy="20"
          r="12.2"
          fill="var(--bg-page)"
          stroke={innerStroke}
          strokeWidth="0.95"
          opacity="0.95"
        />
        {/* Hairline inner brass ring */}
        <circle
          cx="20"
          cy="20"
          r="10.2"
          fill="none"
          stroke={outerStroke}
          strokeWidth="0.65"
          opacity="0.7"
        />
        {/* Four cardinal Mushaf jewel finials */}
        <circle cx="20" cy="4.4" r="1.2" fill={innerStroke} opacity="0.85" />
        <circle cx="20" cy="35.6" r="1.2" fill={innerStroke} opacity="0.85" />
        <circle cx="4.4" cy="20" r="1.2" fill={innerStroke} opacity="0.85" />
        <circle cx="35.6" cy="20" r="1.2" fill={innerStroke} opacity="0.85" />
      </svg>
      <span
        className="absolute inset-0 flex items-center justify-center font-ui leading-none font-bold tabular-nums"
        dir="ltr"
        style={{
          fontSize: number >= 100 ? '0.35em' : number >= 10 ? '0.41em' : '0.46em',
          color: isPlaying ? 'var(--accent-primary)' : 'var(--text-ink)',
          paddingTop: '0.02em',
        }}
      >
        {toArabicDigits(number)}
      </span>
    </span>
  );
});

/** Small illuminated side rosette matching Surah header cartouches & page dividers */
const HeaderSideRosette = memo(function HeaderSideRosette() {
  return (
    <svg viewBox="0 0 36 36" className="w-6 h-6 sm:w-7 sm:h-7 shrink-0" aria-hidden="true">
      <path
        d="M18 2 L22.2 6.8 L28.5 6.8 L29.2 13 L34 18 L29.2 23 L28.5 29.2 L22.2 29.2 L18 34 L13.8 29.2 L7.5 29.2 L6.8 23 L2 18 L6.8 13 L7.5 6.8 L13.8 6.8 Z"
        fill="var(--bg-page)"
        stroke="var(--accent-brass)"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      <rect
        x="11.5"
        y="11.5"
        width="13"
        height="13"
        fill="none"
        stroke="var(--accent-primary)"
        strokeWidth="1"
        transform="rotate(45 18 18)"
      />
      <circle cx="18" cy="18" r="2.6" fill="var(--accent-brass)" />
    </svg>
  );
});

interface SurahHeaderCartoucheProps {
  name: string;
  surahNumber: number;
  revelationLabel: string;
  ayahCount: number;
}

/** Classical illuminated Madinah Mushaf Surah banner showing name, revelation place, ayah count, and order */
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
        className="relative p-[2px] border rounded-sm"
        style={{
          borderColor: 'var(--accent-brass)',
          backgroundColor: 'var(--bg-page)',
        }}
      >
        <div
          className="relative flex items-center justify-between gap-2 px-2.5 sm:px-4 py-1.5 sm:py-2 border rounded-sm"
          style={{
            borderColor: 'var(--border-frame)',
            backgroundColor: 'var(--accent-brass-soft)',
          }}
        >
          <HeaderSideRosette />

          <div className="text-center px-1 flex-1 min-w-0">
            <h2
              className="font-amiri font-bold text-lg sm:text-xl leading-tight"
              style={{ color: 'var(--text-ink)' }}
            >
              سُورَةُ {cleanTitle}
            </h2>
            <p
              className="text-[10px] sm:text-[11px] font-ui tabular-nums mt-0.5 flex items-center justify-center flex-wrap gap-x-1.5"
              style={{ color: 'var(--text-secondary)' }}
            >
              <span>{revelationLabel}</span>
              <span aria-hidden="true" style={{ color: 'var(--accent-brass)' }}>◆</span>
              <span>{toArabicDigits(ayahCount)} آية</span>
              <span aria-hidden="true" style={{ color: 'var(--accent-brass)' }}>◆</span>
              <span>ترتيبها {toArabicDigits(surahNumber)}</span>
            </p>
          </div>

          <HeaderSideRosette />
        </div>
      </div>
    </div>
  );
});

/** Classical central rosette divider for the Mushaf page footer */
export const FrameDivider = memo(function FrameDivider() {
  return (
    <div className="flex items-center justify-center gap-2.5 my-1 opacity-80 pointer-events-none" aria-hidden="true">
      <div className="h-px flex-1 max-w-28" style={{ backgroundColor: 'var(--border-frame)' }} />
      <svg viewBox="0 0 28 14" className="w-6 h-3">
        <path
          d="M14 1 L20 7 L14 13 L8 7 Z"
          fill="var(--accent-brass-soft)"
          stroke="var(--accent-brass)"
          strokeWidth="1"
        />
        <circle cx="14" cy="7" r="2" fill="var(--accent-primary)" />
        <circle cx="4" cy="7" r="1.2" fill="var(--accent-brass)" />
        <circle cx="24" cy="7" r="1.2" fill="var(--accent-brass)" />
      </svg>
      <div className="h-px flex-1 max-w-28" style={{ backgroundColor: 'var(--border-frame)' }} />
    </div>
  );
});
