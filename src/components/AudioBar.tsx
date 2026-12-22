import { ChevronLeft, ChevronRight, Pause, Play, X } from 'lucide-react';
import { RECITERS, toArabicDigits } from '../data/quranMeta';
import type { QuranAyah } from '../types/quran';

interface AudioBarProps {
  ayah: QuranAyah;
  reciterId: string;
  isPlaying: boolean;
  liftForHud?: boolean;
  onTogglePlay: () => void;
  onPrevAyah: () => void;
  onNextAyah: () => void;
  onClose: () => void;
}

export function AudioBar({
  ayah,
  reciterId,
  isPlaying,
  liftForHud = false,
  onTogglePlay,
  onPrevAyah,
  onNextAyah,
  onClose,
}: AudioBarProps) {
  const reciter = RECITERS.find((r) => r.id === reciterId) ?? RECITERS[0];
  const surahName = ayah.surah?.name?.replace(/^سُورَةُ\s*/u, '').trim() ?? '';

  return (
    <div
      className={`fixed inset-x-4 z-40 flex justify-center pointer-events-none transition-all duration-200 ${
        liftForHud ? 'bottom-32' : 'bottom-4'
      }`}
      aria-label="مشغل التلاوة الصوتية"
    >
      <div
        className="pointer-events-auto w-full max-w-xl px-4 py-2.5 rounded-sm border flex items-center justify-between gap-4"
        style={{
          backgroundColor: 'var(--bg-page)',
          borderColor: 'var(--border-frame)',
          boxShadow: 'var(--shadow-page)',
        }}
      >
        <div className="min-w-0 flex-1">
          <div className="text-xs sm:text-sm font-medium truncate tabular-nums" style={{ color: 'var(--text-ink)' }}>
            سورة {surahName}
            <span className="mx-1.5" aria-hidden="true">·</span>
            الآية {toArabicDigits(ayah.numberInSurah)}
          </div>
          <div className="text-[11px] truncate" style={{ color: 'var(--text-muted)' }}>
            {reciter.name}
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={onPrevAyah}
            className="w-9 h-9 inline-flex items-center justify-center rounded-sm cursor-pointer hover:bg-[var(--bg-surface)]"
            style={{ color: 'var(--text-secondary)' }}
            aria-label="الآية السابقة"
          >
            <ChevronRight className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onTogglePlay}
            className="w-10 h-10 inline-flex items-center justify-center rounded-sm cursor-pointer transition-colors"
            style={{
              backgroundColor: 'var(--accent-primary)',
              color: 'var(--accent-on-primary)',
            }}
            aria-label={isPlaying ? 'إيقاف مؤقت' : 'تشغيل'}
          >
            {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={onNextAyah}
            className="w-9 h-9 inline-flex items-center justify-center rounded-sm cursor-pointer hover:bg-[var(--bg-surface)]"
            style={{ color: 'var(--text-secondary)' }}
            aria-label="الآية التالية"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 inline-flex items-center justify-center rounded-sm cursor-pointer hover:bg-[var(--bg-surface)] mr-1"
            style={{ color: 'var(--text-muted)' }}
            aria-label="إغلاق المشغل"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
