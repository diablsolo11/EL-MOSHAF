import { useEffect, useState } from 'react';
import { Bell, Check, Minus, Plus, X } from 'lucide-react';
import { RECITERS, toArabicDigits } from '../data/quranMeta';
import {
  getNotificationPermission,
  requestNotificationPermission,
  sendTestNotification,
  type PermissionState,
} from '../services/notifications';
import type { ReaderSettings, RemindersConfig, ThemeMode } from '../types/quran';

interface SettingsModalProps {
  isOpen: boolean;
  settings: ReaderSettings;
  reminders: RemindersConfig;
  onUpdate: (patch: Partial<ReaderSettings>) => void;
  onUpdateReminders: (next: RemindersConfig) => void;
  onClose: () => void;
}

const THEMES: Array<{ id: ThemeMode; label: string; swatch: string; ink: string }> = [
  { id: 'parchment', label: 'الورق العتيق', swatch: '#fffdf8', ink: '#1b1814' },
  { id: 'sepia', label: 'وضع البردي', swatch: '#f5ebd7', ink: '#291f15' },
  { id: 'night', label: 'الليلي', swatch: '#191b1d', ink: '#ece6db' },
];

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function formatTimeValue(hour: number, minute: number): string {
  return `${pad2(hour)}:${pad2(minute)}`;
}

function parseTimeValue(val: string): { hour: number; minute: number } | null {
  const parts = val.split(':');
  if (parts.length !== 2) return null;
  const h = Number(parts[0]);
  const m = Number(parts[1]);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return null;
  return {
    hour: Math.max(0, Math.min(23, h)),
    minute: Math.max(0, Math.min(59, m)),
  };
}

export function SettingsModal({
  isOpen,
  settings,
  reminders,
  onUpdate,
  onUpdateReminders,
  onClose,
}: SettingsModalProps) {
  const [perm, setPerm] = useState<PermissionState>('default');
  const [testNotice, setTestNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    getNotificationPermission().then(setPerm);
  }, [isOpen]);

  if (!isOpen) return null;

  const handleRequestPermission = async () => {
    const next = await requestNotificationPermission();
    setPerm(next);
    if (next === 'granted') {
      setTestNotice('تم تفعيل إذن التنبيهات بنجاح');
    } else if (next === 'denied') {
      setTestNotice('يرجى السماح بالتنبيهات من إعدادات الهاتف');
    } else {
      setTestNotice('المتصفح الحالي لا يدعم الإشعارات');
    }
    window.setTimeout(() => setTestNotice(null), 2600);
  };

  const handleToggleReminder = async (key: keyof RemindersConfig) => {
    const current = reminders[key];
    const nextEnabled = !current.enabled;

    if (nextEnabled && perm !== 'granted') {
      const nextPerm = await requestNotificationPermission();
      setPerm(nextPerm);
      if (nextPerm === 'denied' || nextPerm === 'unsupported') {
        setTestNotice('يجب منح إذن التنبيهات أولاً من الهاتف');
        window.setTimeout(() => setTestNotice(null), 2600);
        return;
      }
    }

    onUpdateReminders({
      ...reminders,
      [key]: { ...current, enabled: nextEnabled },
    });
  };

  const handleChangeTime = (key: keyof RemindersConfig, value: string) => {
    const parsed = parseTimeValue(value);
    if (!parsed) return;
    onUpdateReminders({
      ...reminders,
      [key]: { ...reminders[key], hour: parsed.hour, minute: parsed.minute },
    });
  };

  const handleTest = async () => {
    const ok = await sendTestNotification();
    setTestNotice(
      ok
        ? 'تم إرسال تنبيه تجريبي بنجاح'
        : 'تعذر إرسال التنبيه. تأكد من منح إذن الإشعارات.',
    );
    window.setTimeout(() => setTestNotice(null), 2600);
  };

  const clampedFontSize = Math.min(36, Math.max(16, settings.fontSize));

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
        className="absolute inset-0 bg-black/45 cursor-pointer"
        aria-label="إغلاق الإعدادات"
      />

      <section
        className="relative z-10 w-full max-w-md rounded-t-sm sm:rounded-sm border p-5 sm:p-6 space-y-6 max-h-[86dvh] overflow-y-auto"
        style={{
          paddingBottom: 'calc(var(--safe-bottom) + 1rem)',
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
            إعدادات القراءة والتنبيهات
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
                  <span className="text-xs font-medium whitespace-nowrap" style={{ color: 'var(--text-ink)' }}>
                    {t.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Direct Font Size Control with Live Preview */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
              حجم الخط القرآني
            </h3>
            <span className="text-xs tabular-nums" style={{ color: 'var(--text-secondary)' }}>
              {toArabicDigits(clampedFontSize)}
            </span>
          </div>

          <div
            className="py-2.5 px-3 text-center rounded-sm border overflow-hidden"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              borderColor: 'var(--border-hairline)',
            }}
          >
            <span
              className="font-quran leading-loose"
              style={{
                fontSize: `${clampedFontSize}px`,
                color: 'var(--text-ink)',
              }}
            >
              بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ
            </span>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => onUpdate({ fontSize: Math.max(16, clampedFontSize - 2) })}
              className="w-10 h-10 inline-flex items-center justify-center rounded-sm border cursor-pointer hover:bg-[var(--bg-surface)]"
              style={{ borderColor: 'var(--border-hairline)', color: 'var(--text-ink)' }}
              aria-label="تصغير الخط"
            >
              <Minus className="w-4 h-4" />
            </button>
            <input
              type="range"
              min={16}
              max={36}
              step={2}
              value={clampedFontSize}
              onChange={(e) => onUpdate({ fontSize: Number(e.target.value) })}
              className="flex-1 accent-[var(--accent-primary)] cursor-pointer"
              aria-label="حجم الخط"
            />
            <button
              type="button"
              onClick={() => onUpdate({ fontSize: Math.min(36, clampedFontSize + 2) })}
              className="w-10 h-10 inline-flex items-center justify-center rounded-sm border cursor-pointer hover:bg-[var(--bg-surface)]"
              style={{ borderColor: 'var(--border-hairline)', color: 'var(--text-ink)' }}
              aria-label="تكبير الخط"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Reciter Select */}
        <div className="space-y-2">
          <label
            htmlFor="reciter-select"
            className="block text-xs font-medium"
            style={{ color: 'var(--text-muted)' }}
          >
            القارئ (تلاوة متتابعة تلقائياً)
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

        {/* Reminders & Notifications Section */}
        <div className="pt-4 border-t space-y-3.5" style={{ borderColor: 'var(--border-hairline)' }}>
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Bell className="w-4 h-4" style={{ color: 'var(--accent-primary)' }} />
              <h3 className="text-sm font-semibold" style={{ color: 'var(--text-ink)' }}>
                التنبيهات اليومية والجمعة
              </h3>
            </div>
            {perm === 'granted' ? (
              <span
                className="inline-flex items-center gap-1 text-[11px]"
                style={{ color: 'var(--accent-primary)' }}
              >
                <Check className="w-3.5 h-3.5" />
                <span>مفعّلة</span>
              </span>
            ) : (
              <button
                type="button"
                onClick={handleRequestPermission}
                className="text-xs font-medium underline underline-offset-4 cursor-pointer"
                style={{ color: 'var(--accent-primary)' }}
              >
                تفعيل الإذن
              </button>
            )}
          </div>

          {testNotice && (
            <p
              className="text-xs px-3 py-2 rounded-sm border"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                borderColor: 'var(--accent-brass)',
                color: 'var(--text-ink)',
              }}
            >
              {testNotice}
            </p>
          )}

          <div className="divide-y" style={{ borderColor: 'var(--border-hairline)' }}>
            {(
              [
                {
                  key: 'kahfFriday',
                  title: 'سورة الكهف',
                  desc: 'كل يوم جمعة',
                },
                {
                  key: 'dailyWird',
                  title: 'قراءة الورد اليومي',
                  desc: 'يومياً',
                },
                {
                  key: 'afterFajr',
                  title: 'قراءة بعد الفجر',
                  desc: 'يومياً',
                },
              ] as const
            ).map((item) => {
              const cfg = reminders[item.key];
              return (
                <div
                  key={item.key}
                  className="py-3 flex items-center justify-between gap-3"
                  style={{ borderColor: 'var(--border-hairline)' }}
                >
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-medium" style={{ color: 'var(--text-ink)' }}>
                      {item.title}
                    </div>
                    <div className="text-[11px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
                      {item.desc}
                    </div>
                  </div>

                  <input
                    type="time"
                    value={formatTimeValue(cfg.hour, cfg.minute)}
                    onChange={(e) => handleChangeTime(item.key, e.target.value)}
                    className="px-2 py-1 text-xs tabular-nums rounded-sm border focus:outline-none focus:border-[var(--accent-primary)]"
                    style={{
                      backgroundColor: 'var(--bg-elevated)',
                      borderColor: 'var(--border-hairline)',
                      color: 'var(--text-ink)',
                    }}
                    aria-label={`وقت ${item.title}`}
                  />

                  <button
                    type="button"
                    role="switch"
                    aria-checked={cfg.enabled}
                    onClick={() => handleToggleReminder(item.key)}
                    className="w-11 h-6 rounded-full relative cursor-pointer transition-colors shrink-0"
                    style={{
                      backgroundColor: cfg.enabled
                        ? 'var(--accent-primary)'
                        : 'var(--border-frame)',
                    }}
                    aria-label={`تفعيل ${item.title}`}
                  >
                    <span
                      className="w-4 h-4 rounded-full bg-white absolute top-1 transition-transform"
                      style={{
                        right: '4px',
                        transform: cfg.enabled ? 'translateX(-20px)' : 'translateX(0)',
                      }}
                    />
                  </button>
                </div>
              );
            })}
          </div>

          <div className="flex items-center justify-between gap-3 pt-1">
            <p className="text-[11px] leading-relaxed" style={{ color: 'var(--text-muted)' }}>
              مجدولة بأولوية عالية للعمل حتى مع وضع توفير الطاقة.
            </p>
            <button
              type="button"
              onClick={handleTest}
              className="px-3 py-1.5 text-xs font-medium rounded-sm border cursor-pointer shrink-0 hover:bg-[var(--bg-surface)]"
              style={{
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-ink)',
              }}
            >
              تجربة
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
