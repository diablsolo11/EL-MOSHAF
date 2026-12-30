import { useCallback, useEffect, useState } from 'react';
import { Bell, Check, Play, RotateCcw, ShieldCheck, Square, Volume2, X } from 'lucide-react';
import {
  calculateAfterFajrReminder,
  formatClock,
} from '../services/fajrTime';
import {
  getMorningReliabilityStatus,
  isNativeMorningPluginAvailable,
  MORNING_RECITERS,
  openNativeAppSettings,
  requestBatteryOptimization,
  requestExactAlarmPermission,
  type MorningPlaybackState,
  type MorningReliabilityStatus,
} from '../services/morningQuran';
import { getInstalledVersion, type InstalledVersionInfo } from '../services/appUpdater';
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
  onPlayMorningNow: (reciterId: MorningReciterId) => void;
  onStopMorningNow: () => void;
  onCheckForUpdate: () => Promise<'found' | 'up_to_date' | 'offline' | 'error'>;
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
  onPlayMorningNow,
  onStopMorningNow,
  onCheckForUpdate,
  onClose,
}: SettingsModalProps) {
  const [perm, setPerm] = useState<PermissionState>('default');
  const [testNotice, setTestNotice] = useState<string | null>(null);
  const [installedVer, setInstalledVer] = useState<InstalledVersionInfo | null>(null);
  const [checkingUpdate, setCheckingUpdate] = useState(false);
  const [updateCheckMsg, setUpdateCheckMsg] = useState<string | null>(null);
  const [reliability, setReliability] = useState<MorningReliabilityStatus | null>(null);
  const [showReliabilityCard, setShowReliabilityCard] = useState(false);

  const refreshReliability = useCallback(async () => {
    const nextPerm = await getNotificationPermission();
    setPerm(nextPerm);
    if (isNativeMorningPluginAvailable()) {
      const rel = await getMorningReliabilityStatus();
      setReliability(rel);
      if (rel && (!rel.notificationGranted || !rel.exactAlarmGranted || !rel.batteryOptimizationIgnored)) {
        setShowReliabilityCard(true);
      }
    }
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    void refreshReliability();
    getInstalledVersion().then(setInstalledVer);
    setUpdateCheckMsg(null);

    const onReturnFromSettings = () => {
      if (!document.hidden) {
        void refreshReliability();
      }
    };
    window.addEventListener('focus', onReturnFromSettings);
    document.addEventListener('visibilitychange', onReturnFromSettings);
    return () => {
      window.removeEventListener('focus', onReturnFromSettings);
      document.removeEventListener('visibilitychange', onReturnFromSettings);
    };
  }, [isOpen, refreshReliability]);

  if (!isOpen) return null;

  const fajrInfo = calculateAfterFajrReminder(new Date(), 15);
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
        className="settings-sheet relative z-10 w-full max-w-md rounded-t-sm sm:rounded-sm border p-5 sm:p-6 space-y-6 overflow-y-auto smooth-scroll-y"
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

        {/* Automatic Daily Morning Online Quran Recitation (minimal controls + native reliability check) */}
        <div className="pt-4 border-t space-y-3" style={{ borderColor: 'var(--border-hairline)' }}>
          <div className="flex items-center justify-between gap-2.5">
            <div className="flex items-center gap-2 min-w-0 flex-1">
              <Volume2 className="w-4 h-4 shrink-0" style={{ color: 'var(--accent-primary)' }} />
              <div className="min-w-0">
                <h3 className="text-sm font-semibold" style={{ color: 'var(--text-ink)' }}>
                  تلاوة الصباح بالإنترنت
                </h3>
                <p className="text-[11px] mt-0.5 leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                  تعمل يومياً لمدة 30 دقيقة بالوضع العام فقط · تبدأ من الفاتحة وتكمل من حيث توقفت
                </p>
              </div>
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
              className="px-2 py-1 text-xs tabular-nums rounded-sm border focus:outline-none focus:border-[var(--accent-primary)] shrink-0"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-ink)',
              }}
              aria-label="وقت تلاوة الصباح"
            />

            <button
              type="button"
              role="switch"
              aria-checked={morningQuran.enabled}
              onClick={async () => {
                const nextEnabled = !morningQuran.enabled;
                if (!nextEnabled && (morningPlayback.isPlaying || morningPlayback.isBuffering)) {
                  onStopMorningNow();
                }
                onUpdateMorningQuran({ ...morningQuran, enabled: nextEnabled });
                if (nextEnabled) {
                  if (perm !== 'granted') {
                    const nextPerm = await requestNotificationPermission();
                    setPerm(nextPerm);
                  }
                  if (isNativeMorningPluginAvailable()) {
                    const rel = await getMorningReliabilityStatus();
                    setReliability(rel);
                    if (rel && !rel.exactAlarmGranted) {
                      await requestExactAlarmPermission();
                    }
                    setShowReliabilityCard(true);
                  }
                }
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

          {morningQuran.enabled && isNativeMorningPluginAvailable() && reliability && (
            (() => {
              const allGranted =
                reliability.notificationGranted &&
                reliability.exactAlarmGranted &&
                reliability.batteryOptimizationIgnored;
              if (allGranted && !showReliabilityCard) {
                return (
                  <div
                    className="flex items-center justify-between gap-2 px-3 py-2 rounded-sm border text-[11px]"
                    style={{
                      backgroundColor: 'var(--bg-elevated)',
                      borderColor: 'var(--border-hairline)',
                      color: 'var(--text-secondary)',
                    }}
                  >
                    <span className="inline-flex items-center gap-1.5" style={{ color: 'var(--accent-primary)' }}>
                      <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                      <span>التشغيل التلقائي في الخلفية مفعّل بالكامل</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowReliabilityCard(true)}
                      className="underline underline-offset-4 cursor-pointer shrink-0"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      التفاصيل
                    </button>
                  </div>
                );
              }
              return (
                <div
                  className="p-3 rounded-sm border space-y-2.5 text-[11px]"
                  style={{
                    backgroundColor: 'var(--bg-elevated)',
                    borderColor: allGranted ? 'var(--border-hairline)' : 'var(--accent-brass)',
                    color: 'var(--text-ink)',
                  }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold inline-flex items-center gap-1.5">
                      <ShieldCheck
                        className="w-4 h-4 shrink-0"
                        style={{ color: allGranted ? 'var(--accent-primary)' : 'var(--accent-brass)' }}
                      />
                      <span>
                        {allGranted
                          ? 'التطبيق مهيّأ للعمل في الخلفية حتى عند الإغلاق'
                          : 'إعدادات ضرورية لعمل التلاوة عند إغلاق التطبيق'}
                      </span>
                    </span>
                    {allGranted && (
                      <button
                        type="button"
                        onClick={() => setShowReliabilityCard(false)}
                        className="text-[10px] underline cursor-pointer shrink-0"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        إخفاء
                      </button>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    {reliability.sdkInt >= 33 && (
                      <div className="flex items-center justify-between gap-2">
                        <span style={{ color: 'var(--text-secondary)' }}>
                          1. إذن الإشعارات (Android 13+)
                        </span>
                        {reliability.notificationGranted ? (
                          <span className="inline-flex items-center gap-1 font-medium" style={{ color: 'var(--accent-primary)' }}>
                            <Check className="w-3.5 h-3.5" />
                            <span>مسموح</span>
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={async () => {
                              const nextPerm = await requestNotificationPermission();
                              setPerm(nextPerm);
                              if (nextPerm === 'denied') {
                                await openNativeAppSettings();
                              }
                              void refreshReliability();
                            }}
                            className="px-2 py-1 rounded-sm font-medium cursor-pointer"
                            style={{
                              backgroundColor: 'var(--accent-primary)',
                              color: 'var(--accent-on-primary)',
                            }}
                          >
                            سماح بالإشعارات
                          </button>
                        )}
                      </div>
                    )}

                    {reliability.sdkInt >= 31 && (
                      <div className="flex items-center justify-between gap-2">
                        <span style={{ color: 'var(--text-secondary)' }}>
                          {reliability.sdkInt >= 33 ? '2.' : '1.'} المنبه الدقيق (Alarms)
                        </span>
                        {reliability.exactAlarmGranted ? (
                          <span className="inline-flex items-center gap-1 font-medium" style={{ color: 'var(--accent-primary)' }}>
                            <Check className="w-3.5 h-3.5" />
                            <span>مسموح</span>
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={async () => {
                              await requestExactAlarmPermission();
                              void refreshReliability();
                            }}
                            className="px-2 py-1 rounded-sm font-medium cursor-pointer"
                            style={{
                              backgroundColor: 'var(--accent-primary)',
                              color: 'var(--accent-on-primary)',
                            }}
                          >
                            تفعيل المنبه الدقيق
                          </button>
                        )}
                      </div>
                    )}

                    <div className="flex items-center justify-between gap-2">
                      <span style={{ color: 'var(--text-secondary)' }}>
                        {reliability.sdkInt >= 33 ? '3.' : reliability.sdkInt >= 31 ? '2.' : '1.'} البطارية: لا توجد قيود (Unrestricted)
                      </span>
                      {reliability.batteryOptimizationIgnored ? (
                        <span className="inline-flex items-center gap-1 font-medium" style={{ color: 'var(--accent-primary)' }}>
                          <Check className="w-3.5 h-3.5" />
                          <span>غير مقيدة</span>
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={async () => {
                            await requestBatteryOptimization();
                            void refreshReliability();
                          }}
                          className="px-2 py-1 rounded-sm font-medium cursor-pointer"
                          style={{
                            backgroundColor: 'var(--accent-brass)',
                            color: '#14110b',
                          }}
                        >
                          إزالة قيود البطارية
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="pt-1 border-t flex items-center justify-between gap-2 flex-wrap" style={{ borderColor: 'var(--border-hairline)' }}>
                    <span className="leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                      أجهزة Xiaomi وSamsung وOppo وHuawei: اختر «لا توجد قيود / Unrestricted» وفعّل التشغيل التلقائي إن وجد.
                    </span>
                    <button
                      type="button"
                      onClick={() => void openNativeAppSettings()}
                      className="underline underline-offset-4 font-medium cursor-pointer shrink-0"
                      style={{ color: 'var(--accent-primary)' }}
                    >
                      فتح إعدادات التطبيق
                    </button>
                  </div>
                </div>
              );
            })()
          )}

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

          <div className="pt-0.5 space-y-2">
            {morningPlayback.isPlaying || morningPlayback.isBuffering ? (
              <button
                type="button"
                onClick={onStopMorningNow}
                className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-sm border text-xs font-semibold cursor-pointer"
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
                className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-sm border text-xs font-semibold cursor-pointer hover:border-[var(--accent-primary)]"
                style={{
                  borderColor: 'var(--border-hairline)',
                  backgroundColor: 'var(--bg-elevated)',
                  color: 'var(--accent-primary)',
                }}
              >
                <Play className="w-3.5 h-3.5" fill="currentColor" />
                <span>تشغيل الآن</span>
              </button>
            )}

            {morningPlayback.error && (
              <p className="text-[11px] leading-relaxed" style={{ color: 'var(--accent-brass)' }}>
                {morningPlayback.error}
              </p>
            )}
          </div>
        </div>

        {/* App Version & Manual Update Check */}
        <div
          className="pt-3 border-t flex items-center justify-between gap-2 text-[11px]"
          style={{ borderColor: 'var(--border-hairline)', color: 'var(--text-muted)' }}
        >
          <span className="tabular-nums">
            {installedVer ? `الإصدار v${installedVer.versionName} (${installedVer.versionCode})` : 'المصحف الشريف'}
          </span>
          <button
            type="button"
            disabled={checkingUpdate}
            onClick={async () => {
              setCheckingUpdate(true);
              setUpdateCheckMsg(null);
              const res = await onCheckForUpdate();
              setCheckingUpdate(false);
              if (res === 'up_to_date') {
                setUpdateCheckMsg('أنت على آخر إصدار');
              } else if (res === 'offline') {
                setUpdateCheckMsg('تعذر الفحص · تأكد من الإنترنت');
              } else if (res === 'error') {
                setUpdateCheckMsg('تعذر جلب التحديثات · حاول لاحقاً');
              }
            }}
            className="underline underline-offset-4 cursor-pointer disabled:opacity-50 font-medium"
            style={{ color: 'var(--accent-primary)' }}
          >
            {checkingUpdate
              ? 'جاري الفحص...'
              : updateCheckMsg ?? 'التحقق من التحديثات'}
          </button>
        </div>
      </section>
    </div>
  );
}
