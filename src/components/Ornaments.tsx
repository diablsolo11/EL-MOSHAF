import { memo } from 'react';
import { toArabicDigits } from '../data/quranMeta';
import type { MushafMarkerKind } from '../data/quranMarkers';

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
        <path
          d="M20 1.8 C22.3 1.8 23.6 4.4 25.5 5.2 C27.4 6 30.2 5.2 31.8 6.8 C33.4 8.4 32.6 11.2 33.4 13.1 C34.2 15 38.2 17.7 38.2 20 C38.2 22.3 34.2 25 33.4 26.9 C32.6 28.8 33.4 31.6 31.8 33.2 C30.2 34.8 27.4 34 25.5 34.8 C23.6 35.6 22.3 38.2 20 38.2 C17.7 38.2 16.4 35.6 14.5 34.8 C12.6 34 9.8 34.8 8.2 33.2 C6.6 31.6 7.4 28.8 6.6 26.9 C5.8 25 1.8 22.3 1.8 20 C1.8 17.7 5.8 15 6.6 13.1 C7.4 11.2 6.6 8.4 8.2 6.8 C9.8 5.2 12.6 6 14.5 5.2 C16.4 4.4 17.7 1.8 20 1.8 Z"
          fill={outerFill}
          stroke={outerStroke}
          strokeWidth="1.25"
          strokeLinejoin="round"
        />
        <circle
          cx="20"
          cy="20"
          r="12.2"
          fill="var(--bg-page)"
          stroke={innerStroke}
          strokeWidth="0.95"
          opacity="0.95"
        />
        <circle
          cx="20"
          cy="20"
          r="10.2"
          fill="none"
          stroke={outerStroke}
          strokeWidth="0.65"
          opacity="0.7"
        />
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

/** Refined theme-adaptive medallion displaying «ترتيبها» or «آياتها» in the app's own brass & emerald style */
const BannerStatBadge = memo(function BannerStatBadge({
  label,
  value,
}: {
  label: string;
  value: number;
}) {
  return (
    <div
      className="relative z-10 flex items-center justify-center shrink-0"
      style={{ width: '48px', height: '42px' }}
    >
      <svg viewBox="0 0 56 48" className="absolute inset-0 w-full h-full" aria-hidden="true">
        <path
          d="M10 4 L46 4 L52 10 L52 38 L46 44 L10 44 L4 38 L4 10 Z"
          fill="var(--bg-page)"
          stroke="var(--accent-brass)"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        <path
          d="M12.5 7 L43.5 7 L49 12.5 L49 35.5 L43.5 41 L12.5 41 L7 35.5 L7 12.5 Z"
          fill="none"
          stroke="var(--border-frame)"
          strokeWidth="0.7"
          strokeLinejoin="round"
          opacity="0.85"
        />
        <circle cx="28" cy="4" r="1.3" fill="var(--accent-primary)" opacity="0.75" />
        <circle cx="28" cy="44" r="1.3" fill="var(--accent-primary)" opacity="0.75" />
      </svg>
      <div className="relative z-10 flex flex-col items-center justify-center leading-none px-0.5">
        <span
          className="font-ui font-medium whitespace-nowrap"
          style={{ fontSize: '8.5px', lineHeight: 1.15, color: 'var(--text-muted)' }}
        >
          {label}
        </span>
        <span
          className="font-ui font-bold tabular-nums mt-0.5"
          dir="ltr"
          style={{ fontSize: value >= 100 ? '10.5px' : '11.5px', lineHeight: 1, color: 'var(--accent-primary)' }}
        >
          {toArabicDigits(value)}
        </span>
      </div>
    </div>
  );
});

/** Subtle geometric lattice side motif matching the app's FrameDivider and AyahMedallion */
const BannerSideFiligree = memo(function BannerSideFiligree({ flip }: { flip?: boolean }) {
  return (
    <svg
      viewBox="0 0 64 56"
      preserveAspectRatio="none"
      className="h-full w-full block"
      style={{ transform: flip ? 'scaleX(-1)' : undefined }}
      aria-hidden="true"
    >
      <line x1="0" y1="12" x2="64" y2="12" stroke="var(--border-frame)" strokeWidth="0.6" opacity="0.55" />
      <line x1="0" y1="44" x2="64" y2="44" stroke="var(--border-frame)" strokeWidth="0.6" opacity="0.55" />
      <path
        d="M8 28 L18 18 L28 28 L18 38 Z"
        fill="none"
        stroke="var(--accent-brass)"
        strokeWidth="0.8"
        opacity="0.45"
      />
      <path
        d="M32 28 L42 18 L52 28 L42 38 Z"
        fill="none"
        stroke="var(--accent-brass)"
        strokeWidth="0.8"
        opacity="0.32"
      />
      <circle cx="18" cy="28" r="1.6" fill="var(--accent-primary)" opacity="0.45" />
      <circle cx="42" cy="28" r="1.4" fill="var(--accent-brass)" opacity="0.4" />
    </svg>
  );
});

interface SurahHeaderCartoucheProps {
  name: string;
  surahNumber: number;
  revelationLabel: string;
  ayahCount: number;
  divisionLabel?: string;
}

/**
 * Refined Mushaf Surah header designed in the app's own calm brass-and-emerald aesthetic.
 * Preserves the classic metadata layout: Right «ترتيبها» | Center «سُورَةُ ...» & revelation | Left «آياتها».
 */
export const SurahHeaderCartouche = memo(function SurahHeaderCartouche({
  name,
  surahNumber,
  revelationLabel,
  ayahCount,
  divisionLabel,
}: SurahHeaderCartoucheProps) {
  const cleanTitle = name.replace(/^سُورَةُ\s*/u, '').trim();

  return (
    <div
      className="my-1 sm:my-1.5 select-none pointer-events-none"
      aria-label={`سورة ${cleanTitle} - ${revelationLabel} - ${ayahCount} آية - ترتيبها ${surahNumber}${
        divisionLabel ? ` - ${divisionLabel}` : ''
      }`}
    >
      <div
        className="relative flex items-center justify-between gap-1.5 sm:gap-2.5 px-2 sm:px-3 overflow-hidden rounded-[6px] border"
        style={{
          height: '58px',
          backgroundColor: 'var(--accent-brass-soft)',
          borderColor: 'var(--border-frame)',
          boxShadow: 'inset 0 0 0 2px var(--bg-page), inset 0 0 0 3px var(--border-hairline)',
        }}
      >
        {/* Subtle geometric side lattice matching app ornaments */}
        <div className="absolute inset-0 flex pointer-events-none" aria-hidden="true">
          <div className="w-[28%] h-full">
            <BannerSideFiligree />
          </div>
          <div className="flex-1 h-full" />
          <div className="w-[28%] h-full">
            <BannerSideFiligree flip />
          </div>
        </div>

        {/* Fine top & bottom accent hairlines */}
        <div
          className="absolute inset-x-3 top-[5px] h-px pointer-events-none opacity-45"
          style={{ backgroundColor: 'var(--accent-brass)' }}
          aria-hidden="true"
        />
        <div
          className="absolute inset-x-3 bottom-[5px] h-px pointer-events-none opacity-45"
          style={{ backgroundColor: 'var(--accent-brass)' }}
          aria-hidden="true"
        />

        {/* Right badge (RTL start): ترتيبها */}
        <BannerStatBadge label="ترتيبها" value={surahNumber} />

        {/* Center refined Surah title cartouche with diamond side finials */}
        <div className="relative z-10 flex-1 min-w-0 h-[44px] flex items-center justify-center">
          {/* Right diamond finial */}
          <svg
            viewBox="0 0 12 12"
            className="w-2.5 h-2.5 shrink-0 -ml-1 z-20"
            aria-hidden="true"
          >
            <path
              d="M6 1 L11 6 L6 11 L1 6 Z"
              fill="var(--bg-page)"
              stroke="var(--accent-brass)"
              strokeWidth="1.2"
            />
            <circle cx="6" cy="6" r="1.5" fill="var(--accent-primary)" />
          </svg>

          <div
            className="relative flex-1 min-w-0 h-full flex flex-col items-center justify-center px-3 rounded-[4px] border"
            style={{
              backgroundColor: 'var(--bg-page)',
              borderColor: 'var(--accent-brass)',
              boxShadow: 'inset 0 0 0 1px var(--border-hairline)',
            }}
          >
            <h2
              className="font-amiri font-bold text-lg sm:text-[22px] leading-none truncate max-w-full"
              style={{ color: 'var(--text-ink)' }}
            >
              سُورَةُ {cleanTitle}
            </h2>
            <span
              className="font-ui text-[9px] sm:text-[10px] leading-none mt-1 tracking-wide truncate max-w-full"
              style={{ color: 'var(--text-muted)' }}
            >
              {revelationLabel}
              {divisionLabel && (
                <>
                  <span className="mx-1 opacity-60" aria-hidden="true">·</span>
                  <span className="font-semibold" style={{ color: 'var(--accent-primary)' }}>
                    {divisionLabel}
                  </span>
                </>
              )}
            </span>
          </div>

          {/* Left diamond finial */}
          <svg
            viewBox="0 0 12 12"
            className="w-2.5 h-2.5 shrink-0 -mr-1 z-20"
            aria-hidden="true"
          >
            <path
              d="M6 1 L11 6 L6 11 L1 6 Z"
              fill="var(--bg-page)"
              stroke="var(--accent-brass)"
              strokeWidth="1.2"
            />
            <circle cx="6" cy="6" r="1.5" fill="var(--accent-primary)" />
          </svg>
        </div>

        {/* Left badge (RTL end): آياتها */}
        <BannerStatBadge label="آياتها" value={ayahCount} />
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

/** Geometric 8-pointed Rub-el-Hizb rosette star matching the app's brass & emerald palette */
function RubElHizbStarSvg({
  className = 'w-3.5 h-3.5',
  accentColor = 'var(--accent-primary)',
}: {
  className?: string;
  accentColor?: string;
}) {
  return (
    <svg viewBox="0 0 24 24" className={`${className} shrink-0`} aria-hidden="true">
      <rect
        x="5"
        y="5"
        width="14"
        height="14"
        fill="none"
        stroke="var(--accent-brass)"
        strokeWidth="1.5"
      />
      <rect
        x="5"
        y="5"
        width="14"
        height="14"
        fill="none"
        stroke="var(--accent-brass)"
        strokeWidth="1.5"
        transform="rotate(45 12 12)"
      />
      <circle cx="12" cy="12" r="2.2" fill={accentColor} />
    </svg>
  );
}

/** Ornamental Mihrab arch SVG indicating a place of Sajdah (سجدة التلاوة) */
function SajdaMihrabSvg({ className = 'w-3.5 h-3.5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={`${className} shrink-0`} aria-hidden="true">
      <path
        d="M5 20 V11 C5 6.8 8.2 4 12 3 C15.8 4 19 6.8 19 11 V20 Z"
        fill="var(--highlight-ayah)"
        stroke="var(--accent-primary)"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        d="M8.5 20 V12.5 C8.5 9.8 10 8 12 7.2 C14 8 15.5 9.8 15.5 12.5 V20"
        fill="none"
        stroke="var(--accent-brass)"
        strokeWidth="1.1"
      />
      <circle cx="12" cy="13.5" r="1.7" fill="var(--accent-primary)" />
    </svg>
  );
}

/** Inline Mushaf ornament replacing raw `۞` with an 8-pointed star + Arabic label (ثمن / ربع / نصف / الحزب) */
export const MushafDivisionMark = memo(function MushafDivisionMark({
  kind,
  label,
}: {
  kind: Exclude<MushafMarkerKind, 'sajda'>;
  label: string;
}) {
  const isMajor = kind === 'hizb' || kind === 'nisf';
  return (
    <span
      className="inline-flex items-center gap-[0.14em] align-middle mx-[0.12em] px-[0.26em] py-[0.04em] rounded-[3px] border select-none pointer-events-none"
      style={{
        backgroundColor: isMajor ? 'var(--highlight-ayah)' : 'var(--accent-brass-soft)',
        borderColor: isMajor ? 'var(--accent-primary)' : 'var(--accent-brass)',
        verticalAlign: 'middle',
      }}
      aria-label={label}
    >
      <RubElHizbStarSvg
        className="w-[0.72em] h-[0.72em]"
        accentColor={isMajor ? 'var(--accent-primary)' : 'var(--accent-brass)'}
      />
      <span
        className="font-ui font-bold leading-none whitespace-nowrap"
        style={{
          fontSize: '0.43em',
          color: isMajor ? 'var(--accent-primary)' : 'var(--text-ink)',
        }}
      >
        {label}
      </span>
    </span>
  );
});

/** Inline Mushaf ornament replacing raw `۩` with a Mihrab arch icon + «سجدة» badge */
export const MushafSajdaMark = memo(function MushafSajdaMark() {
  return (
    <span
      className="inline-flex items-center gap-[0.14em] align-middle mx-[0.14em] px-[0.28em] py-[0.04em] rounded-[3px] border select-none pointer-events-none"
      style={{
        backgroundColor: 'var(--highlight-ayah)',
        borderColor: 'var(--accent-primary)',
        verticalAlign: 'middle',
      }}
      aria-label="سجدة تلاوة"
    >
      <SajdaMihrabSvg className="w-[0.72em] h-[0.72em]" />
      <span
        className="font-ui font-bold leading-none whitespace-nowrap"
        style={{
          fontSize: '0.44em',
          color: 'var(--accent-primary)',
        }}
      >
        سجدة
      </span>
    </span>
  );
});

/** Compact Mushaf frame header badge alerting the reader immediately to Hizb/Rub/Thumn/Sajda on the page */
export const PageFrameMarkerBadge = memo(function PageFrameMarkerBadge({
  kind,
  label,
}: {
  kind: MushafMarkerKind;
  label: string;
}) {
  const isSajda = kind === 'sajda';
  const isMajor = isSajda || kind === 'hizb';

  return (
    <span
      className="inline-flex items-center gap-1 px-1.5 py-[1px] rounded-[3px] border font-ui font-semibold text-[9.5px] sm:text-[10.5px] leading-tight whitespace-nowrap shrink-0"
      style={{
        backgroundColor: isMajor ? 'var(--highlight-ayah)' : 'var(--accent-brass-soft)',
        borderColor: isMajor ? 'var(--accent-primary)' : 'var(--accent-brass)',
        color: isMajor ? 'var(--accent-primary)' : 'var(--text-ink)',
      }}
    >
      {isSajda ? (
        <SajdaMihrabSvg className="w-2.5 h-2.5" />
      ) : (
        <RubElHizbStarSvg
          className="w-2.5 h-2.5"
          accentColor={isMajor ? 'var(--accent-primary)' : 'var(--accent-brass)'}
        />
      )}
      <span>{label}</span>
    </span>
  );
});

