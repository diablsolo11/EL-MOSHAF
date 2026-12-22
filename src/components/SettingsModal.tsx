import { useEffect, useState } from 'react';
import { Bell, Check, MapPin, RotateCcw, X } from 'lucide-react';
import {
  PRESET_CITIES,
  calculateAfterFajrReminder,
  formatClock,
  requestGpsPrayerLocation,
  resolvePrayerLocation,
  setPresetCityLocation,
  type PrayerLocation,
} from '../services/fajrTime';
import {
  getNotificationPermission,
  requestNotificationPermission,
  type PermissionState,
} from '../services/notifications';
import type { FontScaleMode, ReaderSettings, RemindersConfig, ThemeMode } from '../types/quran';

interface SettingsModalProps {
  isOpen: boolean;
  settings: ReaderSettings;
  reminders: RemindersConfig;
  onUpdate: (patch: Partial<ReaderSettings>) => void;
  onUpdateReminders: (next: RemindersConfig) => void;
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
  onUpdate,
  onUpdateReminders,
  onClose,
}: SettingsModalProps) {
  const [perm, setPerm] = useState<PermissionState>('default');
  const [testNotice, setTestNotice] = useState<string | null>(null);
  const [prayerLoc, setPrayerLoc] = useState<PrayerLocation>(() => resolvePrayerLocation());
  const [locLoading, setLocLoading] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    getNotificationPermission().then(setPerm);
    setPrayerLoc(resolvePrayerLocation());
  }, [isOpen]);

  if (!isOpen) return null;

  const fajrInfo = calculateAfterFajrReminder(new Date(), 15, prayerLoc);
  const isAutoFajr = reminders.afterFajr.autoFajr !== false;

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
    const info = calculateAfterFajrReminder(new Date(), 15, prayerLoc);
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

  const handleRefreshLocation = async () => {
    setLocLoading(true);
    const updated = await requestGpsPrayerLocation();
    setLocLoading(false);
    if (updated) {
      setPrayerLoc(updated);
      const info = calculateAfterFajrReminder(new Date(), 15, updated);
      if (reminders.afterFajr.autoFajr !== false) {
        onUpdateReminders({
          ...reminders,
          afterFajr: {
            ...reminders.afterFajr,
            hour: info.hour,
            minute: info.minute,
            autoFajr: true,
          },
        });
      }
      setTestNotice(`تم تحديد موقعك بدقة (${updated.label}) · الفجر ${formatClock(info.fajrHour, info.fajrMinute)}`);
    } else {
      setTestNotice('تعذر جلب GPS الآن — يمكنك اختيار ولايتك أو مدينتك يدوياً أدناه');
    }
    window.setTimeout(() => setTestNotice(null), 3200);
  };

  const handleSelectCity = (cityId: string) => {
    if (!cityId) return;
    const updated = setPresetCityLocation(cityId);
    if (!updated) return;
    setPrayerLoc(updated);
    const info = calculateAfterFajrReminder(new Date(), 15, updated);
    onUpdateReminders({
      ...reminders,
      afterFajr: {
        ...reminders.afterFajr,
        hour: info.hour,
        minute: info.minute,
        autoFajr: true,
      },
    });
    setTestNotice(`تم ضبط الفجر على ${updated.label} (${formatClock(info.fajrHour, info.fajrMinute)})`);
    window.setTimeout(() => setTestNotice(null), 2800);
  };

  const selectedCityId =
    PRESET_CITIES.find(
      (c) =>
        Math.abs(c.lat - prayerLoc.lat) < 0.005 &&
        Math.abs(c.lng - prayerLoc.lng) < 0.005,
    )?.id ?? '';

  const cityGroups = Array.from(new Set(PRESET_CITIES.map((c) => c.group)));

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
                    ? `تلقائي (${prayerLoc.label}) · الفجر ${formatClock(fajrInfo.fajrHour, fajrInfo.fajrMinute)}`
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
                      <div className="text-[11px] mt-0.5 tabular-nums" style={{ color: 'var(--text-muted)' }}>
                        {item.desc}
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

                  {isFajrRow && (
                    <div className="space-y-2 pt-1">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                        <button
                          type="button"
                          onClick={handleRefreshLocation}
                          disabled={locLoading}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-sm border cursor-pointer hover:border-[var(--accent-primary)] disabled:opacity-50"
                          style={{
                            borderColor: 'var(--border-hairline)',
                            backgroundColor: 'var(--bg-elevated)',
                            color: 'var(--accent-primary)',
                          }}
                        >
                          <MapPin className="w-3.5 h-3.5" />
                          <span>{locLoading ? 'جارٍ تحديد GPS...' : 'تحديد موقعي بدقة (GPS)'}</span>
                        </button>

                        {!isAutoFajr && (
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

                      <div className="flex items-center gap-2">
                        <label
                          htmlFor="fajr-city-select"
                          className="text-[11px] shrink-0"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          الولاية / المدينة:
                        </label>
                        <select
                          id="fajr-city-select"
                          value={selectedCityId}
                          onChange={(e) => handleSelectCity(e.target.value)}
                          className="flex-1 min-w-0 px-2 py-1.5 text-xs rounded-sm border focus:outline-none focus:border-[var(--accent-primary)]"
                          style={{
                            backgroundColor: 'var(--bg-elevated)',
                            borderColor: 'var(--border-hairline)',
                            color: 'var(--text-ink)',
                          }}
                        >
                          <option value="">
                            {prayerLoc.source === 'gps'
                              ? `GPS دقيق (${prayerLoc.label})`
                              : 'اختر ولايتك أو مدينتك'}
                          </option>
                          {cityGroups.map((grp) => (
                            <optgroup key={grp} label={grp}>
                              {PRESET_CITIES.filter((c) => c.group === grp).map((c) => (
                                <option key={c.id} value={c.id}>
                                  {c.label}
                                </option>
                              ))}
                            </optgroup>
                          ))}
                        </select>
                      </div>

                      <p
                        className="text-[10px] tabular-nums"
                        dir="ltr"
                        style={{ color: 'var(--text-muted)', textAlign: 'right' }}
                      >
                        {prayerLoc.lat.toFixed(2)}°, {prayerLoc.lng.toFixed(2)}° · {prayerLoc.source === 'gps' ? 'GPS' : prayerLoc.source === 'city' ? 'مدينة محددة' : 'منطقة زمنية'}
                      </p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <p className="text-[11px] leading-relaxed pt-1" style={{ color: 'var(--text-muted)' }}>
            تعمل التنبيهات في الخلفية عبر منبّه النظام دون استهلاك البطارية، وحتى مع وضع توفير الطاقة.
          </p>
        </div>
      </section>
    </div>
  );
}
