import { Play, Square } from 'lucide-react';
import { RECITERS } from '../data/quranMeta';

interface AudioBarProps {
  surahName: string;
  reciterId: string;
  isPlaying: boolean;
  liftForHud?: boolean;
  onPlay: () => void;
  onStop: () => void;
}

/** Minimal full-Surah audio player with strictly Play and Stop controls */
export function AudioBar({
  surahName,
  reciterId,
  isPlaying,
  liftForHud = false,
  onPlay,
  onStop,
}: AudioBarProps) {
  const reciter = RECITERS.find((r) => r.id === reciterId) ?? RECITERS[0];

  return (
    <div
      className="fixed inset-x-4 z-40 flex justify-center pointer-events-none transition-all duration-200"
      style={{
        bottom: liftForHud
          ? 'calc(var(--safe-bottom) + 8.5rem)'
          : 'calc(var(--safe-bottom) + 0.75rem)',
      }}
      aria-label="مشغل تلاوة السورة"
    >
      <div
        className="pointer-events-auto w-full max-w-md px-4 py-2.5 rounded-sm border flex items-center justify-between gap-4"
        style={{
          backgroundColor: 'var(--bg-page)',
          borderColor: 'var(--border-frame)',
          boxShadow: 'var(--shadow-page)',
        }}
      >
        <div className="min-w-0 flex-1">
          <div className="text-xs sm:text-sm font-medium truncate" style={{ color: 'var(--text-ink)' }}>
            سورة {surahName}
          </div>
          <div className="text-[11px] truncate" style={{ color: 'var(--text-muted)' }}>
            {reciter.name}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {!isPlaying && (
            <button
              type="button"
              onClick={onPlay}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-sm cursor-pointer transition-colors"
              style={{
                backgroundColor: 'var(--accent-primary)',
                color: 'var(--accent-on-primary)',
              }}
              aria-label="تشغيل السورة"
            >
              <Play className="w-3.5 h-3.5" fill="currentColor" />
              <span>تشغيل</span>
            </button>
          )}

          <button
            type="button"
            onClick={onStop}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-sm border cursor-pointer transition-colors"
            style={{
              backgroundColor: isPlaying ? 'var(--accent-primary)' : 'transparent',
              borderColor: isPlaying ? 'var(--accent-primary)' : 'var(--border-hairline)',
              color: isPlaying ? 'var(--accent-on-primary)' : 'var(--text-ink)',
            }}
            aria-label="إيقاف التلاوة"
          >
            <Square className="w-3.5 h-3.5" fill="currentColor" />
            <span>إيقاف</span>
          </button>
        </div>
      </div>
    </div>
  );
}
