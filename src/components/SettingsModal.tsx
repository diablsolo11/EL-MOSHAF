import { useEffect, useState } from 'react';
import { Bell, Check, Play, RotateCcw, Square, Volume2, X } from 'lucide-react';
import { getSurahMeta, SURAHS_META } from '../data/quranMeta';
import {
  calculateAfterFajrReminder,
  formatClock,
} from '../services/fajrTime';
import {
  MORNING_DURATION_OPTIONS,
  MORNING_RECITERS,
  type MorningPlaybackState,
} from '../services/morningQuran';
import {
  getNotificationPermission,
  requestNotificationPermission,
  type PermissionState,
} from '../services/notifications';
import type {
  FontScaleMode,
  MorningQuranConfig,
  MorningReciterId,
  ReaderSettings,
  RemindersConfig,
  ThemeMode,
} from '../types/quran';

interface SettingsModalProps {
  isOpen: boolean;
  settings: ReaderSettings;
  reminders: RemindersConfig;
  morningQuran: MorningQuranConfig;
  morningPlayback: MorningPlaybackState;
  onUpdate: (patch: Partial<ReaderSettings>) => void;
  onUpdateReminders: (next: RemindersConfig) => void;
  onUpdateMorningQuran: (next: MorningQuranConfig) => void;
  onSelectMorningSurah: (surahNumber: number) => void;
  onResetMorningResume: () => void;
  onPlayMorningNow: (reciterId: MorningReciterId) => void;
  onStopMorningNow: () => void;
  onClose: () => void;
}

const THEMES: Array<{
  id: ThemeMode;
  label: string;
  swatch: string;
  ink: string;
  split?: boolean;
}> = [
  { id: 'system', label: 'النظام', swatch: '#fffdf8', ink: '#144534', split: true },
  { id: 'parchment', label: 'أبيض', swatch: '#fffdf8', ink: '#1b1814' },
  { id: 'sepia', label: 'دافئ', swatch: '#f5ebd7', ink: '#291f15' },
  { id: 'night', label: 'أسود', swatch: '#191b1d', ink: '#ece6db' },
];

const FONT_SCALES: Array<{
  id: FontScaleMode;
  label: string;
  previewClass: string;
}> = [
  { id: 'small', label: 'صغير', previewClass: 'text-base' },
  { id: 'medium', label: 'متوسط', previewClass: 'text-xl' },
  { id: 'large', label: 'كبير', previewClass: 'text-2xl' },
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
  morningQuran,
  morningPlayback,
  onUpdate,
  onUpdateReminders,
  onUpdateMorningQuran,
  onSelectMorningSurah,
  onResetMorningResume,
  onPlayMorningNow,
  onStopMorningNow,
  onClose,
}: SettingsModalProps) {
  const [perm, setPerm] = useState<PermissionState>('default');
  const [testNotice, setTestNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    getNotificationPermission().then(setPerm);
  }, [isOpen]);

  if (!isOpen) return null;

  const fajrInfo = calculateAfterFajrReminder(new Date(), 15);
  const isAutoFajr = reminders.afterFajr.autoFajr !== false;
  const resumeSurahName = getSurahMeta(morningQuran.resumeSurah)?.name ?? 'الفاتحة';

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
      [key]: {
        ...reminders[key],
        hour: parsed.hour,
        minute: parsed.minute,
        ...(key === 'afterFajr' ? { autoFajr: false } : {}),
      },
    });
  };

  const handleResetAutoFajr = () => {
    const info = calculateAfterFajrReminder(new Date(), 15);
    onUpdateReminders({
      ...reminders,
      afterFajr: {
        ...reminders.afterFajr,
        hour: info.hour,
        minute: info.minute,
        autoFajr: true,
      },
    });
    setTestNotice(`تم ضبط التذكير تلقائياً بعد الفجر (${formatClock(info.fajrHour, info.fajrMinute)})`);
    window.setTimeout(() => setTestNotice(null), 2800);
  };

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
        className="settings-sheet relative z-10 w-full max-w-md rounded-t-sm sm:rounded-sm border p-5 sm:p-6 space-y-6 overflow-y-auto"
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
          <div className="grid grid-cols-4 gap-2">
            {THEMES.map((t) => {
              const active = settings.theme === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => onUpdate({ theme: t.id })}
                  className="flex flex-col items-center gap-1.5 py-2.5 px-1.5 rounded-sm border cursor-pointer transition-colors"
                  style={{
                    borderColor: active ? 'var(--accent-primary)' : 'var(--border-hairline)',
                    backgroundColor: active ? 'var(--highlight-ayah)' : 'transparent',
                  }}
                >
                  <span
                    className="w-8 h-8 rounded-sm border flex items-center justify-center font-amiri text-sm overflow-hidden"
                    style={{
                      background: t.split
                        ? 'linear-gradient(135deg, #fffdf8 50%, #191b1d 50%)'
                        : t.swatch,
                      color: t.ink,
                      borderColor: 'var(--border-frame)',
                    }}
                  >
                    {!t.split ? 'ق' : ''}
                  </span>
                  <span className="text-[11px] font-medium whitespace-nowrap" style={{ color: 'var(--text-ink)' }}>
                    {t.label}
                  </span>
                </button>
              );
            })}
          </div>
          <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
            خيار «النظام» يغيّر المظهر تلقائياً حسب وضع الهاتف (فاتح أو داكن).
          </p>
        </div>

        {/* Font Scale Selection (strictly bounded inside page frame) */}
        <div className="pt-4 border-t space-y-2.5" style={{ borderColor: 'var(--border-hairline)' }}>
          <h3 className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
            حجم الخط
          </h3>
          <div className="grid grid-cols-3 gap-2">
            {FONT_SCALES.map((f) => {
              const active = settings.fontScale === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => onUpdate({ fontScale: f.id })}
                  className="flex flex-col items-center justify-center gap-1 py-2.5 px-2 rounded-sm border cursor-pointer transition-colors min-h-[64px]"
                  style={{
                    borderColor: active ? 'var(--accent-primary)' : 'var(--border-hairline)',
                    backgroundColor: active ? 'var(--highlight-ayah)' : 'transparent',
                    color: active ? 'var(--accent-primary)' : 'var(--text-ink)',
                  }}
                  aria-pressed={active}
                >
                  <span className={`font-amiri font-bold leading-none ${f.previewClass}`}>
                    أ
                  </span>
                  <span
                    className="text-[11px] font-medium whitespace-nowrap"
                    style={{ color: active ? 'var(--accent-primary)' : 'var(--text-ink)' }}
                  >
                    {f.label}
                  </span>
                </button>
              );
            })}
          </div>
          <p className="text-[11px] leading-relaxed" style={{ color: 'var(--text-muted)' }}>
            في وضع «كبير» يكبر الخط بشكل واضح وتتوزّع الآيات تلقائياً على شرائح إضافية بالسحب دون أي قص أو خروج عن الإطار.
          </p>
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
                  desc: isAutoFajr
                    ? `تلقائي · الفجر ${formatClock(fajrInfo.fajrHour, fajrInfo.fajrMinute)}`
                    : 'وقت مخصّص يدوياً',
                },
              ] as const
            ).map((item) => {
              const cfg = reminders[item.key];
              const isFajrRow = item.key === 'afterFajr';
              const displayedHour = isFajrRow && isAutoFajr ? fajrInfo.hour : cfg.hour;
              const displayedMinute = isFajrRow && isAutoFajr ? fajrInfo.minute : cfg.minute;

              return (
                <div
                  key={item.key}
                  className="py-3 space-y-2"
                  style={{ borderColor: 'var(--border-hairline)' }}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-medium" style={{ color: 'var(--text-ink)' }}>
                        {item.title}
                      </div>
                      <div className="text-[11px] mt-0.5 tabular-nums flex items-center gap-2 flex-wrap" style={{ color: 'var(--text-muted)' }}>
                        <span>{item.desc}</span>
                        {isFajrRow && !isAutoFajr && (
                          <button
                            type="button"
                            onClick={handleResetAutoFajr}
                            className="inline-flex items-center gap-1 cursor-pointer hover:underline"
                            style={{ color: 'var(--accent-brass)' }}
                          >
                            <RotateCcw className="w-3 h-3" />
                            <span>إعادة للتلقائي</span>
                          </button>
                        )}
                      </div>
                    </div>

                    <input
                      type="time"
                      value={formatTimeValue(displayedHour, displayedMinute)}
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
                </div>
              );
            })}
          </div>

          <p className="text-[11px] leading-relaxed pt-1" style={{ color: 'var(--text-muted)' }}>
            تعمل التنبيهات في الخلفية عبر منبّه النظام دون استهلاك البطارية، وحتى مع وضع توفير الطاقة.
          </p>
        </div>

        {/* Optional Morning Online Quran Recitation */}
        <div className="pt-4 border-t space-y-3.5" style={{ borderColor: 'var(--border-hairline)' }}>
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0">
              <Volume2 className="w-4 h-4 shrink-0" style={{ color: 'var(--accent-primary)' }} />
              <div className="min-w-0">
                <h3 className="text-sm font-semibold" style={{ color: 'var(--text-ink)' }}>
                  تلاوة الصباح بالإنترنت
                </h3>
                <p className="text-[11px] mt-0.5 leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                  منفصلة عن المصحف · تعمل في الوضع العام فقط (لا تعمل في الصامت أو الاهتزاز) وتكمل يومياً من حيث توقفت
                </p>
              </div>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={morningQuran.enabled}
              onClick={() => {
                const nextEnabled = !morningQuran.enabled;
                if (!nextEnabled && (morningPlayback.isPlaying || morningPlayback.isBuffering)) {
                  onStopMorningNow();
                }
                onUpdateMorningQuran({ ...morningQuran, enabled: nextEnabled });
              }}
              className="w-11 h-6 rounded-full relative cursor-pointer transition-colors shrink-0"
              style={{
                backgroundColor: morningQuran.enabled
                  ? 'var(--accent-primary)'
                  : 'var(--border-frame)',
              }}
              aria-label="تفعيل أو إيقاف تلاوة الصباح بالإنترنت"
            >
              <span
                className="w-4 h-4 rounded-full bg-white absolute top-1 transition-transform"
                style={{
                  right: '4px',
                  transform: morningQuran.enabled ? 'translateX(-20px)' : 'translateX(0)',
                }}
              />
            </button>
          </div>

          {/* Reciter Selection: Yasser Al-Dosari & Maher Al-Muaiqly */}
          <div className="space-y-1.5">
            <span className="block text-[11px] font-medium" style={{ color: 'var(--text-muted)' }}>
              القارئ
            </span>
            <div className="grid grid-cols-2 gap-2">
              {MORNING_RECITERS.map((reciter) => {
                const active = morningQuran.reciterId === reciter.id;
                return (
                  <button
                    key={reciter.id}
                    type="button"
                    onClick={() => {
                      onUpdateMorningQuran({ ...morningQuran, reciterId: reciter.id });
                      if (morningPlayback.isPlaying) {
                        onPlayMorningNow(reciter.id);
                      }
                    }}
                    className="flex flex-col items-start justify-center px-3 py-2.5 rounded-sm border cursor-pointer transition-colors min-h-[52px] text-right"
                    style={{
                      borderColor: active ? 'var(--accent-primary)' : 'var(--border-hairline)',
                      backgroundColor: active ? 'var(--highlight-ayah)' : 'transparent',
                    }}
                    aria-pressed={active}
                  >
                    <span
                      className="text-xs font-semibold whitespace-nowrap"
                      style={{ color: active ? 'var(--accent-primary)' : 'var(--text-ink)' }}
                    >
                      {reciter.name}
                    </span>
                    <span
                      className="text-[10px] mt-0.5 whitespace-nowrap"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      {reciter.subtitle}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Time Selection: 08:00 / 09:00 quick presets + custom time input */}
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] ml-1" style={{ color: 'var(--text-muted)' }}>
                وقت البدء:
              </span>
              {[8, 9].map((h) => {
                const active = morningQuran.hour === h && morningQuran.minute === 0;
                return (
                  <button
                    key={h}
                    type="button"
                    onClick={() =>
                      onUpdateMorningQuran({ ...morningQuran, hour: h, minute: 0 })
                    }
                    className="px-2.5 py-1.5 text-xs tabular-nums rounded-sm border cursor-pointer min-h-[36px] whitespace-nowrap"
                    style={{
                      borderColor: active ? 'var(--accent-primary)' : 'var(--border-hairline)',
                      backgroundColor: active ? 'var(--highlight-ayah)' : 'var(--bg-elevated)',
                      color: active ? 'var(--accent-primary)' : 'var(--text-ink)',
                    }}
                  >
                    {pad2(h)}:00
                  </button>
                );
              })}
            </div>

            <input
              type="time"
              value={formatTimeValue(morningQuran.hour, morningQuran.minute)}
              onChange={(e) => {
                const parsed = parseTimeValue(e.target.value);
                if (!parsed) return;
                onUpdateMorningQuran({
                  ...morningQuran,
                  hour: parsed.hour,
                  minute: parsed.minute,
                });
              }}
              className="px-2 py-1 text-xs tabular-nums rounded-sm border focus:outline-none focus:border-[var(--accent-primary)] min-h-[36px]"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-ink)',
              }}
              aria-label="وقت تلاوة الصباح"
            />
          </div>

          {/* Session Duration Timer */}
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
              مدة التلاوة (المؤقت):
            </span>
            <div className="flex items-center gap-1.5">
              {MORNING_DURATION_OPTIONS.map((opt) => {
                const active = morningQuran.durationMinutes === opt.minutes;
                return (
                  <button
                    key={opt.minutes}
                    type="button"
                    onClick={() =>
                      onUpdateMorningQuran({ ...morningQuran, durationMinutes: opt.minutes })
                    }
                    className="px-2.5 py-1.5 text-xs tabular-nums rounded-sm border cursor-pointer min-h-[36px] whitespace-nowrap"
                    style={{
                      borderColor: active ? 'var(--accent-primary)' : 'var(--border-hairline)',
                      backgroundColor: active ? 'var(--highlight-ayah)' : 'var(--bg-elevated)',
                      color: active ? 'var(--accent-primary)' : 'var(--text-ink)',
                    }}
                    aria-pressed={active}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Independent Saved Resume Surah Picker */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <label
                htmlFor="morning-surah-select"
                className="text-[11px]"
                style={{ color: 'var(--text-muted)' }}
              >
                البدء / الاستئناف من سورة:
              </label>
              <select
                id="morning-surah-select"
                value={morningQuran.resumeSurah}
                onChange={(e) => onSelectMorningSurah(Number(e.target.value))}
                className="px-2.5 py-1.5 text-xs rounded-sm border focus:outline-none focus:border-[var(--accent-primary)] min-h-[36px]"
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  borderColor: 'var(--border-hairline)',
                  color: 'var(--text-ink)',
                }}
              >
                {SURAHS_META.map((s) => (
                  <option key={s.number} value={s.number}>
                    {s.number}. سورة {s.name}
                  </option>
                ))}
              </select>
            </div>

            <div
              className="flex items-center justify-between gap-2 text-[11px]"
              style={{ color: 'var(--text-muted)' }}
            >
              <span>
                التوقف المحفوظ: <strong style={{ color: 'var(--text-ink)' }}>سورة {resumeSurahName}</strong>
              </span>
              {(morningQuran.resumeSurah > 1 || morningQuran.resumePositionMs > 0) && (
                <button
                  type="button"
                  onClick={onResetMorningResume}
                  className="inline-flex items-center gap-1 cursor-pointer hover:underline"
                  style={{ color: 'var(--accent-brass)' }}
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>البدء من الفاتحة</span>
                </button>
              )}
            </div>
          </div>

          {/* Instant Test / Stop Action */}
          <div className="flex items-center justify-between gap-2 pt-0.5">
            {morningPlayback.isPlaying || morningPlayback.isBuffering ? (
              <button
                type="button"
                onClick={onStopMorningNow}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-sm border text-xs font-semibold cursor-pointer min-h-[40px]"
                style={{
                  borderColor: 'var(--accent-brass)',
                  backgroundColor: 'var(--accent-brass-soft)',
                  color: 'var(--text-ink)',
                }}
              >
                <Square className="w-3.5 h-3.5" fill="currentColor" />
                <span>إيقاف التلاوة الآن</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onPlayMorningNow(morningQuran.reciterId)}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-sm border text-xs font-semibold cursor-pointer min-h-[40px] hover:border-[var(--accent-primary)]"
                style={{
                  borderColor: 'var(--border-hairline)',
                  backgroundColor: 'var(--bg-elevated)',
                  color: 'var(--accent-primary)',
                }}
              >
                <Play className="w-3.5 h-3.5" fill="currentColor" />
                <span>استماع الآن</span>
              </button>
            )}

            <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
              {morningQuran.enabled ? 'مفعّلة صباحاً' : 'متوقفة حالياً'}
            </span>
          </div>
        </div>
      </section>
    </div>
  );
}
