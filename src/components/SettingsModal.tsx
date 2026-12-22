import { Minus, Plus, X } from 'lucide-react';
import { RECITERS, toArabicDigits } from '../data/quranMeta';
import type { ReaderSettings, ReadingMode, ThemeMode } from '../types/quran';

interface SettingsModalProps {
  isOpen: boolean;
  settings: ReaderSettings;
  onUpdate: (patch: Partial<ReaderSettings>) => void;
  onClose: () => void;
}

const THEMES: Array<{ id: ThemeMode; label: string; swatch: string; ink: string }> = [
  { id: 'parchment', label: 'الورق العتيق', swatch: '#fffdf8', ink: '#1b1814' },
  { id: 'sepia', label: 'وضع البردي', swatch: '#f5ebd7', ink: '#291f15' },
  { id: 'night', label: 'الليلي', swatch: '#191b1d', ink: '#ece6db' },
];

const MODES: Array<{ id: ReadingMode; label: string; desc: string }> = [
  { id: 'page', label: 'صفحات المصحف', desc: 'تخطيط الصفحات الـ ٦٠٤ بالإطار الكلاسيكي' },
  { id: 'surah', label: 'قائمة الآيات', desc: 'قراءة متتابعة مع أزرار التلاوة والتفسير' },
];

export function SettingsModal({ isOpen, settings, onUpdate, onClose }: SettingsModalProps) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="إعدادات القراءة"
    >
      <button
        type="button"
        onClick={onClose}
        className="absolute inset-0 bg-black/35 cursor-pointer"
        aria-label="إغلاق الإعدادات"
      />

      <section
        className="relative z-10 w-full max-w-md rounded-t-sm sm:rounded-sm border p-5 sm:p-6 space-y-6 max-h-[88vh] overflow-y-auto"
        style={{
          backgroundColor: 'var(--bg-page)',
          borderColor: 'var(--border-hairline)',
          boxShadow: 'var(--shadow-page)',
        }}
      >
        <div
          className="flex items-center justify-between pb-3 border-b"
          style={{ borderColor: 'var(--border-hairline)' }}
        >
          <h2 className="font-amiri font-bold text-xl" style={{ color: 'var(--text-ink)' }}>
            إعدادات القراءة
          </h2>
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

        {/* Theme Selection */}
        <div className="space-y-2.5">
          <h3 className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
            مظهر الصفحة
          </h3>
          <div className="grid grid-cols-3 gap-2.5">
            {THEMES.map((t) => {
              const active = settings.theme === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => onUpdate({ theme: t.id })}
                  className="flex flex-col items-center gap-2 py-3 px-2 rounded-sm border cursor-pointer transition-colors"
                  style={{
                    borderColor: active ? 'var(--accent-primary)' : 'var(--border-hairline)',
                    backgroundColor: active ? 'var(--highlight-ayah)' : 'transparent',
                  }}
                >
                  <span
                    className="w-8 h-8 rounded-sm border flex items-center justify-center font-amiri text-sm"
                    style={{
                      backgroundColor: t.swatch,
                      color: t.ink,
                      borderColor: 'var(--border-frame)',
                    }}
                  >
                    ق
                  </span>
                  <span
                    className="text-xs font-medium whitespace-nowrap"
                    style={{ color: 'var(--text-ink)' }}
                  >
                    {t.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Reading Mode */}
        <div className="space-y-2.5">
          <h3 className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
            طريقة العرض
          </h3>
          <div className="grid grid-cols-1 gap-2">
            {MODES.map((m) => {
              const active = settings.readingMode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onUpdate({ readingMode: m.id })}
                  className="text-right px-4 py-3 rounded-sm border cursor-pointer transition-colors"
                  style={{
                    borderColor: active ? 'var(--accent-primary)' : 'var(--border-hairline)',
                    backgroundColor: active ? 'var(--highlight-ayah)' : 'transparent',
                  }}
                >
                  <div className="text-sm font-medium" style={{ color: 'var(--text-ink)' }}>
                    {m.label}
                  </div>
                  <div className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                    {m.desc}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Font Size */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
              حجم الخط القرآني
            </h3>
            <span className="text-xs tabular-nums" style={{ color: 'var(--text-secondary)' }}>
              {toArabicDigits(settings.fontSize)}
            </span>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => onUpdate({ fontSize: Math.max(20, settings.fontSize - 2) })}
              className="w-10 h-10 inline-flex items-center justify-center rounded-sm border cursor-pointer hover:bg-[var(--bg-surface)]"
              style={{ borderColor: 'var(--border-hairline)', color: 'var(--text-ink)' }}
              aria-label="تصغير الخط"
            >
              <Minus className="w-4 h-4" />
            </button>
            <input
              type="range"
              min={20}
              max={42}
              step={2}
              value={settings.fontSize}
              onChange={(e) => onUpdate({ fontSize: Number(e.target.value) })}
              className="flex-1 accent-[var(--accent-primary)] cursor-pointer"
              aria-label="حجم الخط"
            />
            <button
              type="button"
              onClick={() => onUpdate({ fontSize: Math.min(42, settings.fontSize + 2) })}
              className="w-10 h-10 inline-flex items-center justify-center rounded-sm border cursor-pointer hover:bg-[var(--bg-surface)]"
              style={{ borderColor: 'var(--border-hairline)', color: 'var(--text-ink)' }}
              aria-label="تكبير الخط"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Inline Tafsir Toggle (for Mushaf Page Mode) */}
        {settings.readingMode === 'page' && (
          <div
            className="flex items-center justify-between gap-4 py-3 border-y"
            style={{ borderColor: 'var(--border-hairline)' }}
          >
            <div>
              <div className="text-sm font-medium" style={{ color: 'var(--text-ink)' }}>
                إظهار التفسير أسفل الآيات
              </div>
              <div className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                يعرض التفسير الميسر مباشرة داخل الصفحة
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.showInlineTranslation}
              onClick={() =>
                onUpdate({ showInlineTranslation: !settings.showInlineTranslation })
              }
              className="w-11 h-6 rounded-full relative cursor-pointer transition-colors shrink-0"
              style={{
                backgroundColor: settings.showInlineTranslation
                  ? 'var(--accent-primary)'
                  : 'var(--border-frame)',
              }}
            >
              <span
                className="w-4 h-4 rounded-full bg-white absolute top-1 transition-transform"
                style={{
                  right: '4px',
                  transform: settings.showInlineTranslation
                    ? 'translateX(-20px)'
                    : 'translateX(0)',
                }}
              />
            </button>
          </div>
        )}

        {/* Reciter Select */}
        <div className="space-y-2.5">
          <label
            htmlFor="reciter-select"
            className="block text-xs font-medium"
            style={{ color: 'var(--text-muted)' }}
          >
            القارئ
          </label>
          <select
            id="reciter-select"
            value={settings.reciterId}
            onChange={(e) => onUpdate({ reciterId: e.target.value })}
            className="w-full px-3.5 py-2.5 text-sm rounded-sm border focus:outline-none focus:border-[var(--accent-primary)] cursor-pointer"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              borderColor: 'var(--border-hairline)',
              color: 'var(--text-ink)',
            }}
          >
            {RECITERS.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name} — {r.style}
              </option>
            ))}
          </select>
        </div>
      </section>
    </div>
  );
}
