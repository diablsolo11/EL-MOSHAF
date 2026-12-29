import { memo, useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Play, Square, Volume2 } from 'lucide-react';
import { getSurahMeta, toArabicDigits } from '../data/quranMeta';
import { getMorningReciter, type MorningPlaybackState } from '../services/morningQuran';

interface MorningAudioBarProps {
  playback: MorningPlaybackState;
  hudVisible: boolean;
  onPlayResume: () => void;
  onStop: () => void;
  onNextSurah: () => void;
  onPrevSurah: () => void;
}

/**
 * Compact floating morning recitation strip.
 * Strictly hidden whenever morning audio is inactive so the Mushaf stays 100% distraction-free.
 */
export const MorningAudioBar = memo(function MorningAudioBar({
  playback,
  hudVisible,
  onPlayResume,
  onStop,
  onNextSurah,
  onPrevSurah,
}: MorningAudioBarProps) {
  const [nowMs, setNowMs] = useState(() => Date.now());
  const visible =
    playback.isPlaying ||
    playback.isBuffering ||
    playback.blockedAutoplay ||
    Boolean(playback.error);

  useEffect(() => {
    if (!visible || !playback.endsAtMs) return;
    setNowMs(Date.now());
    const id = window.setInterval(() => setNowMs(Date.now()), 20_000);
    return () => window.clearInterval(id);
  }, [visible, playback.endsAtMs]);

  if (!visible) return null;

  const surahName = getSurahMeta(playback.surahNumber)?.name ?? 'الفاتحة';
  const reciter = getMorningReciter(playback.reciterId);
  const remainingMinutes =
    playback.endsAtMs && playback.endsAtMs > nowMs
      ? Math.max(1, Math.ceil((playback.endsAtMs - nowMs) / 60_000))
      : null;

  return (
    <div
      className="fixed inset-x-3 z-45 flex justify-center pointer-events-none transition-[top,opacity] duration-200"
      style={{
        top: hudVisible ? 'calc(var(--safe-top) + 3.45rem)' : 'calc(var(--safe-top) + 0.5rem)',
      }}
      role="region"
      aria-label="تلاوة الصباح"
    >
      <div
        className="pointer-events-auto w-full max-w-[540px] flex items-center justify-between gap-2 px-3 py-1.5 rounded-sm border"
        style={{
          backgroundColor: 'var(--bg-page)',
          borderColor: 'var(--border-frame)',
          boxShadow: 'var(--shadow-page)',
        }}
      >
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <Volume2
            className="w-4 h-4 shrink-0"
            style={{ color: playback.error ? 'var(--accent-brass)' : 'var(--accent-primary)' }}
          />
          <div className="min-w-0 flex-1">
            <div
              className="font-amiri font-bold text-base leading-tight truncate"
              style={{ color: 'var(--text-ink)' }}
            >
              سورة {surahName}
            </div>
            <div
              className="text-[11px] leading-tight truncate tabular-nums"
              style={{ color: 'var(--text-muted)' }}
            >
              {playback.error
                ? playback.error
                : playback.blockedAutoplay
                  ? `${reciter.name} · اضغط للتشغيل`
                  : playback.isBuffering
                    ? `${reciter.name} · جارٍ التحميل`
                    : remainingMinutes !== null
                      ? `${reciter.name} · تبقى ${toArabicDigits(remainingMinutes)} د`
                      : reciter.name}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-0.5 shrink-0">
          {playback.blockedAutoplay ? (
            <button
              type="button"
              onClick={onPlayResume}
              className="min-h-[44px] px-3 inline-flex items-center gap-1.5 rounded-sm text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
              style={{
                backgroundColor: 'var(--accent-primary)',
                color: 'var(--accent-on-primary)',
              }}
              aria-label="تشغيل التلاوة"
            >
              <Play className="w-3.5 h-3.5" fill="currentColor" />
              <span>تشغيل</span>
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={onPrevSurah}
                className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-sm cursor-pointer hover:bg-[var(--bg-surface)]"
                style={{ color: 'var(--text-secondary)' }}
                aria-label="السورة السابقة"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onNextSurah}
                className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-sm cursor-pointer hover:bg-[var(--bg-surface)]"
                style={{ color: 'var(--text-secondary)' }}
                aria-label="السورة التالية"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
            </>
          )}

          <button
            type="button"
            onClick={onStop}
            className="min-w-[44px] min-h-[44px] px-2.5 inline-flex items-center justify-center gap-1 rounded-sm cursor-pointer hover:bg-[var(--bg-surface)] text-xs font-medium whitespace-nowrap shrink-0"
            style={{ color: 'var(--accent-brass)' }}
            aria-label="إيقاف التلاوة"
          >
            <Square className="w-3.5 h-3.5" fill="currentColor" />
            <span>إيقاف</span>
          </button>
        </div>
      </div>
    </div>
  );
});
