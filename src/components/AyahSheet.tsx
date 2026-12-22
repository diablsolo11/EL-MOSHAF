import { useEffect, useState } from 'react';
import { Bookmark, Check, Copy, Loader2, Pause, Play, X } from 'lucide-react';
import { fetchAyahTafsir } from '../services/quranApi';
import {
  getSurahMeta,
  stripLeadingBasmala,
  toArabicDigits,
} from '../data/quranMeta';
import type { BookmarkItem, QuranAyah } from '../types/quran';

interface AyahSheetProps {
  ayah: QuranAyah | null;
  bookmark: BookmarkItem | undefined;
  isPlaying: boolean;
  onClose: () => void;
  onPlayToggle: (ayah: QuranAyah) => void;
  onToggleBookmark: (ayah: QuranAyah, note?: string) => void;
  onUpdateBookmarkNote: (bookmarkId: string, note: string) => void;
}

export function AyahSheet({
  ayah,
  bookmark,
  isPlaying,
  onClose,
  onPlayToggle,
  onToggleBookmark,
  onUpdateBookmarkNote,
}: AyahSheetProps) {
  const [tafsir, setTafsir] = useState('');
  const [loadingTafsir, setLoadingTafsir] = useState(false);
  const [tafsirError, setTafsirError] = useState(false);
  const [copied, setCopied] = useState(false);
  const [noteDraft, setNoteDraft] = useState('');
  const [noteSaved, setNoteSaved] = useState(false);

  useEffect(() => {
    setNoteDraft(bookmark?.note ?? '');
    setNoteSaved(false);
  }, [bookmark?.id, bookmark?.note, ayah?.number]);

  useEffect(() => {
    if (!ayah) return;
    const controller = new AbortController();
    setLoadingTafsir(true);
    setTafsirError(false);
    setTafsir('');

    fetchAyahTafsir(ayah.number, controller.signal)
      .then((text) => {
        setTafsir(text);
        setLoadingTafsir(false);
      })
      .catch((err) => {
        if (err?.name === 'AbortError') return;
        setTafsirError(true);
        setLoadingTafsir(false);
      });

    return () => controller.abort();
  }, [ayah]);

  if (!ayah) return null;

  const surahNumber = ayah.surah?.number ?? 1;
  const surahMeta = getSurahMeta(surahNumber);
  const surahName =
    ayah.surah?.name?.replace(/^سُورَةُ\s*/u, '').trim() ?? surahMeta?.name ?? '';
  const cleanText = stripLeadingBasmala(ayah.text, surahNumber, ayah.numberInSurah);

  const handleCopy = async () => {
    const formatted = `${cleanText} ﴿${toArabicDigits(ayah.numberInSurah)}﴾ [سورة ${surahName}]`;
    try {
      await navigator.clipboard.writeText(formatted);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API may be unavailable
    }
  };

  const handleSaveNote = () => {
    if (bookmark) {
      onUpdateBookmarkNote(bookmark.id, noteDraft.trim());
    } else {
      onToggleBookmark(ayah, noteDraft.trim());
    }
    setNoteSaved(true);
    setTimeout(() => setNoteSaved(false), 1600);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="تفسير وخيارات الآية"
    >
      <button
        type="button"
        onClick={onClose}
        className="absolute inset-0 bg-black/35 cursor-pointer"
        aria-label="إغلاق"
      />

      <section
        className="relative z-10 w-full max-w-2xl max-h-[85vh] overflow-y-auto rounded-t-sm sm:rounded-sm border p-5 sm:p-7"
        style={{
          backgroundColor: 'var(--bg-page)',
          borderColor: 'var(--border-hairline)',
          boxShadow: 'var(--shadow-page)',
        }}
      >
        {/* Header */}
        <div
          className="flex items-start justify-between gap-4 pb-4 border-b"
          style={{ borderColor: 'var(--border-hairline)' }}
        >
          <div>
            <h3 className="font-amiri font-bold text-xl" style={{ color: 'var(--text-ink)' }}>
              سورة {surahName}
            </h3>
            <p className="text-xs mt-1 tabular-nums" style={{ color: 'var(--text-muted)' }}>
              الآية {toArabicDigits(ayah.numberInSurah)}
              <span className="mx-1.5" aria-hidden="true">·</span>
              صفحة {toArabicDigits(ayah.page)}
              <span className="mx-1.5" aria-hidden="true">·</span>
              الجزء {toArabicDigits(ayah.juz)}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 inline-flex items-center justify-center rounded-sm cursor-pointer hover:bg-[var(--bg-surface)]"
            style={{ color: 'var(--text-secondary)' }}
            aria-label="إغلاق"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Ayah Text */}
        <p
          className="font-quran text-2xl sm:text-[1.75rem] leading-[2.4] text-right py-5 border-b"
          style={{
            color: 'var(--text-ink)',
            borderColor: 'var(--border-hairline)',
          }}
        >
          {cleanText}
        </p>

        {/* Actions row */}
        <div
          className="flex flex-wrap items-center gap-3 py-4 border-b"
          style={{ borderColor: 'var(--border-hairline)' }}
        >
          <button
            type="button"
            onClick={() => onPlayToggle(ayah)}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-medium rounded-sm cursor-pointer transition-colors"
            style={{
              backgroundColor: 'var(--accent-primary)',
              color: 'var(--accent-on-primary)',
            }}
          >
            {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            <span>{isPlaying ? 'إيقاف التلاوة' : 'استماع للآية'}</span>
          </button>

          <button
            type="button"
            onClick={() => onToggleBookmark(ayah, noteDraft.trim() || undefined)}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-medium rounded-sm border cursor-pointer transition-colors"
            style={{
              borderColor: bookmark ? 'var(--accent-brass)' : 'var(--border-hairline)',
              color: bookmark ? 'var(--accent-brass)' : 'var(--text-ink)',
              backgroundColor: bookmark ? 'var(--accent-brass-soft)' : 'transparent',
            }}
          >
            <Bookmark
              className="w-4 h-4"
              fill={bookmark ? 'currentColor' : 'none'}
            />
            <span>{bookmark ? 'إزالة العلامة' : 'حفظ كعلامة'}</span>
          </button>

          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-medium rounded-sm border cursor-pointer transition-colors"
            style={{
              borderColor: 'var(--border-hairline)',
              color: 'var(--text-ink)',
            }}
          >
            {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            <span>{copied ? 'تم النسخ' : 'نسخ الآية'}</span>
          </button>
        </div>

        {/* Tafsir Al-Muyassar */}
        <div className="py-5 border-b" style={{ borderColor: 'var(--border-hairline)' }}>
          <h4 className="text-sm font-semibold mb-2.5" style={{ color: 'var(--text-ink)' }}>
            التفسير الميسر
          </h4>
          {loadingTafsir ? (
            <div className="flex items-center gap-2 text-sm py-3" style={{ color: 'var(--text-muted)' }}>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>جارٍ تحميل التفسير...</span>
            </div>
          ) : tafsirError ? (
            <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
              تعذر تحميل التفسير حالياً. تأكد من الاتصال بالإنترنت وأعد المحاولة.
            </p>
          ) : (
            <p
              className="text-sm sm:text-[15px] leading-[2] text-right"
              style={{ color: 'var(--text-secondary)' }}
            >
              {tafsir}
            </p>
          )}
        </div>

        {/* Personal Note */}
        <div className="pt-5 space-y-2.5">
          <label
            htmlFor="ayah-note"
            className="block text-sm font-semibold"
            style={{ color: 'var(--text-ink)' }}
          >
            ملاحظة أو تدبر شخصي
          </label>
          <textarea
            id="ayah-note"
            rows={2}
            value={noteDraft}
            onChange={(e) => setNoteDraft(e.target.value)}
            placeholder="اكتب خاطرة أو فائدة من هذه الآية..."
            className="w-full px-3.5 py-2.5 text-sm rounded-sm border resize-none focus:outline-none focus:border-[var(--accent-primary)]"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              borderColor: 'var(--border-hairline)',
              color: 'var(--text-ink)',
            }}
          />
          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleSaveNote}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-sm border cursor-pointer transition-colors hover:border-[var(--accent-primary)]"
              style={{
                borderColor: 'var(--border-hairline)',
                color: noteSaved ? 'var(--accent-primary)' : 'var(--text-ink)',
              }}
            >
              {noteSaved && <Check className="w-3.5 h-3.5" />}
              <span>{noteSaved ? 'تم حفظ الملاحظة' : 'حفظ الملاحظة'}</span>
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
