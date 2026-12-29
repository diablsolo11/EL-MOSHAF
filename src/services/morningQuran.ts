import type { MorningQuranConfig, MorningReciterId } from '../types/quran';

export interface MorningReciterInfo {
  id: MorningReciterId;
  name: string;
  subtitle: string;
  mp3BaseUrl: string;
  backupMp3BaseUrl: string;
}

export const MORNING_RECITERS: MorningReciterInfo[] = [
  {
    id: 'ar.yasserdosari',
    name: 'ياسر الدوسري',
    subtitle: 'تلاوة هادئة ومرتلة',
    mp3BaseUrl: 'https://cdn.mp3quran.net/audio/yasser-dosari/r1',
    backupMp3BaseUrl: 'https://download.quranicaudio.com/quran/yasser_ad-dussary',
  },
  {
    id: 'ar.mahermuaiqly',
    name: 'ماهر المعيقلي',
    subtitle: 'تلاوة الحرم المكي',
    mp3BaseUrl: 'https://cdn.mp3quran.net/audio/maher-muaiqly/r1',
    backupMp3BaseUrl: 'https://download.quranicaudio.com/quran/maher_256',
  },
  {
    id: 'ar.sudais',
    name: 'عبد الرحمن السديس',
    subtitle: 'تلاوة الحرم المكي (اقتصادية)',
    mp3BaseUrl: 'https://cdn.mp3quran.net/audio/abdulrahman-sudais/r1',
    backupMp3BaseUrl: 'https://download.quranicaudio.com/quran/abdurrahmaan_as-sudays',
  },
  {
    id: 'ar.khalidaljalil',
    name: 'خالد الجليل',
    subtitle: 'تلاوة خاشعة ومؤثرة',
    mp3BaseUrl: 'https://cdn.mp3quran.net/audio/khalid-jalil/r1',
    backupMp3BaseUrl: 'https://cdn.islamic.network/quran/audio-surah/128/ar.khalidaljalil',
  },
];

export const MORNING_DURATION_OPTIONS: Array<{ minutes: number; label: string }> = [
  { minutes: 15, label: '15 د' },
  { minutes: 30, label: '30 د' },
  { minutes: 45, label: '45 د' },
  { minutes: 60, label: 'ساعة' },
];

export interface MorningPlaybackState {
  isPlaying: boolean;
  isBuffering: boolean;
  surahNumber: number;
  positionMs: number;
  reciterId: MorningReciterId;
  endsAtMs: number | null;
  blockedAutoplay: boolean;
  error: string | null;
}

interface NativeMorningStatus {
  isPlaying: boolean;
  isBuffering?: boolean;
  surahNumber: number;
  positionMs?: number;
  reciterId: string;
  endsAtMs?: number;
}

export interface MorningReliabilityStatus {
  exactAlarmGranted: boolean;
  batteryOptimizationIgnored: boolean;
  notificationGranted: boolean;
  manufacturer: string;
  sdkInt: number;
}

interface NativeMorningQuranPlugin {
  syncSchedule: (opts: {
    enabled: boolean;
    hour: number;
    minute: number;
    durationMinutes: number;
    reciterId: string;
    resumeSurah: number;
    resumePositionMs: number;
    forceResetResume?: boolean;
  }) => Promise<void>;
  playNow: (opts: {
    reciterId: string;
    surahNumber: number;
    positionMs: number;
    durationMinutes: number;
    ignoreRingerMode?: boolean;
  }) => Promise<{ started: boolean; reason?: string }>;
  stopNow: () => Promise<{ surahNumber?: number; positionMs?: number } | void>;
  getStatus: () => Promise<NativeMorningStatus>;
  getReliabilityStatus?: () => Promise<MorningReliabilityStatus>;
  requestExactAlarmPermission?: () => Promise<{ granted: boolean; opened: boolean }>;
  requestBatteryOptimization?: () => Promise<{ opened: boolean }>;
  openAppSettings?: () => Promise<{ opened: boolean }>;
}

interface WindowWithMorningPlugin extends Window {
  Capacitor?: {
    Plugins?: {
      MorningQuran?: NativeMorningQuranPlugin;
    };
  };
}

function getNativePlugin(): NativeMorningQuranPlugin | null {
  if (typeof window === 'undefined') return null;
  return (window as WindowWithMorningPlugin).Capacitor?.Plugins?.MorningQuran ?? null;
}

export function isNativeMorningPluginAvailable(): boolean {
  return getNativePlugin() !== null;
}

export function getMorningReciter(id: MorningReciterId): MorningReciterInfo {
  return MORNING_RECITERS.find((r) => r.id === id) ?? MORNING_RECITERS[0];
}

export function getSurahStreamUrl(
  reciterId: MorningReciterId,
  surahNumber: number,
  useBackupMirror: boolean = false,
): string {
  const safeSurah = Math.max(1, Math.min(114, Math.floor(surahNumber || 1)));
  const reciter = getMorningReciter(reciterId);
  const base = useBackupMirror ? reciter.backupMp3BaseUrl : reciter.mp3BaseUrl;
  // islamic.network backup mirror for Khalid Al-Jaleel uses unpadded surah numbers (1.mp3..114.mp3)
  const fileName =
    useBackupMirror && reciterId === 'ar.khalidaljalil'
      ? `${safeSurah}.mp3`
      : `${String(safeSurah).padStart(3, '0')}.mp3`;
  return `${base}/${fileName}`;
}

export function getLocalDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export async function syncNativeMorningSchedule(
  config: MorningQuranConfig,
  forceResetResume: boolean = false,
): Promise<void> {
  const plugin = getNativePlugin();
  if (!plugin) return;
  try {
    await plugin.syncSchedule({
      enabled: config.enabled,
      hour: config.hour,
      minute: config.minute,
      durationMinutes: config.durationMinutes,
      reciterId: config.reciterId,
      resumeSurah: Math.max(1, Math.min(114, Math.floor(config.resumeSurah || 1))),
      resumePositionMs: Math.max(0, Math.floor(config.resumePositionMs || 0)),
      forceResetResume,
    });
  } catch {
    // Ignore native plugin errors on unsupported builds
  }
}

export async function getNativeMorningStatus(): Promise<NativeMorningStatus | null> {
  const plugin = getNativePlugin();
  if (!plugin) return null;
  try {
    return await plugin.getStatus();
  } catch {
    return null;
  }
}

export async function getMorningReliabilityStatus(): Promise<MorningReliabilityStatus | null> {
  const plugin = getNativePlugin();
  if (!plugin?.getReliabilityStatus) return null;
  try {
    return await plugin.getReliabilityStatus();
  } catch {
    return null;
  }
}

export async function requestExactAlarmPermission(): Promise<{
  granted: boolean;
  opened: boolean;
} | null> {
  const plugin = getNativePlugin();
  if (!plugin?.requestExactAlarmPermission) return null;
  try {
    return await plugin.requestExactAlarmPermission();
  } catch {
    return null;
  }
}

export async function requestBatteryOptimization(): Promise<boolean> {
  const plugin = getNativePlugin();
  if (!plugin?.requestBatteryOptimization) return false;
  try {
    const res = await plugin.requestBatteryOptimization();
    return Boolean(res?.opened);
  } catch {
    return false;
  }
}

export async function openNativeAppSettings(): Promise<boolean> {
  const plugin = getNativePlugin();
  if (!plugin?.openAppSettings) return false;
  try {
    const res = await plugin.openAppSettings();
    return Boolean(res?.opened);
  } catch {
    return false;
  }
}

type Listener = (state: MorningPlaybackState) => void;
type ProgressCallback = (surahNumber: number, positionMs: number) => void;

class MorningQuranController {
  private audio: HTMLAudioElement | null = null;
  private listeners = new Set<Listener>();
  private progressCallbacks = new Set<ProgressCallback>();
  private sessionTimerId: number | null = null;
  private progressIntervalId: number | null = null;
  private pendingSeekSec = 0;
  private activeDurationMinutes = 30;
  private state: MorningPlaybackState = {
    isPlaying: false,
    isBuffering: false,
    surahNumber: 1,
    positionMs: 0,
    reciterId: 'ar.yasserdosari',
    endsAtMs: null,
    blockedAutoplay: false,
    error: null,
  };

  getState(): MorningPlaybackState {
    return this.state;
  }

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    listener(this.state);
    return () => {
      this.listeners.delete(listener);
    };
  }

  onProgressSave(cb: ProgressCallback): () => void {
    this.progressCallbacks.add(cb);
    return () => {
      this.progressCallbacks.delete(cb);
    };
  }

  private emitProgress(surahNumber: number, positionMs: number): void {
    const safeSurah = Math.max(1, Math.min(114, Math.floor(surahNumber || 1)));
    const safePos = Math.max(0, Math.floor(positionMs || 0));
    for (const cb of this.progressCallbacks) {
      cb(safeSurah, safePos);
    }
  }

  private update(patch: Partial<MorningPlaybackState>): void {
    this.state = { ...this.state, ...patch };
    for (const listener of this.listeners) {
      listener(this.state);
    }
  }

  private clearWebTimers(): void {
    if (this.sessionTimerId !== null) {
      window.clearTimeout(this.sessionTimerId);
      this.sessionTimerId = null;
    }
    if (this.progressIntervalId !== null) {
      window.clearInterval(this.progressIntervalId);
      this.progressIntervalId = null;
    }
  }

  private startWebTimers(durationMinutes: number): void {
    this.clearWebTimers();
    const safeMinutes = Math.max(5, Math.min(180, Math.floor(durationMinutes || 30)));
    const endsAtMs = Date.now() + safeMinutes * 60_000;
    this.update({ endsAtMs });

    this.sessionTimerId = window.setTimeout(() => {
      void this.stop();
    }, safeMinutes * 60_000);

    this.progressIntervalId = window.setInterval(() => {
      if (this.audio && !this.audio.paused && Number.isFinite(this.audio.currentTime)) {
        const ms = Math.floor(this.audio.currentTime * 1000);
        this.update({ positionMs: ms });
        this.emitProgress(this.state.surahNumber, ms);
      }
    }, 8000);
  }

  private ensureAudio(): HTMLAudioElement | null {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') return null;
    if (this.audio) return this.audio;

    const el = new Audio();
    el.preload = 'none';

    el.addEventListener('loadedmetadata', () => {
      if (this.pendingSeekSec > 1 && Number.isFinite(el.duration) && el.duration > this.pendingSeekSec + 1) {
        el.currentTime = this.pendingSeekSec;
      }
      this.pendingSeekSec = 0;
    });

    el.addEventListener('playing', () => {
      this.update({ isPlaying: true, isBuffering: false, blockedAutoplay: false, error: null });
    });

    el.addEventListener('waiting', () => {
      if (this.state.isPlaying) {
        this.update({ isBuffering: true });
      }
    });

    el.addEventListener('pause', () => {
      if (!el.ended) {
        this.update({ isPlaying: false, isBuffering: false });
      }
    });

    el.addEventListener('ended', () => {
      const nextSurah = this.state.surahNumber >= 114 ? 1 : this.state.surahNumber + 1;
      this.emitProgress(nextSurah, 0);
      const remainingMin =
        this.state.endsAtMs !== null
          ? Math.max(1, Math.ceil((this.state.endsAtMs - Date.now()) / 60_000))
          : this.activeDurationMinutes;
      void this.play(this.state.reciterId, nextSurah, 0, remainingMin, false);
    });

    el.addEventListener('error', () => {
      const backupUrl = getSurahStreamUrl(this.state.reciterId, this.state.surahNumber, true);
      if (el.src && el.src !== backupUrl) {
        this.pendingSeekSec = this.state.positionMs / 1000;
        el.src = backupUrl;
        void el.play().catch(() => {
          this.clearWebTimers();
          this.update({
            isPlaying: false,
            isBuffering: false,
            endsAtMs: null,
            error: 'تعذر الاتصال بالصوت، تأكد من توفر الإنترنت',
          });
        });
        return;
      }
      this.clearWebTimers();
      this.update({
        isPlaying: false,
        isBuffering: false,
        endsAtMs: null,
        error: 'تعذر الاتصال بالصوت، تأكد من توفر الإنترنت',
      });
    });

    this.audio = el;
    return el;
  }

  async syncFromNative(): Promise<void> {
    const status = await getNativeMorningStatus();
    if (!status) return;
    const reciterId: MorningReciterId =
      status.reciterId === 'ar.mahermuaiqly'
        ? 'ar.mahermuaiqly'
        : status.reciterId === 'ar.sudais'
          ? 'ar.sudais'
          : status.reciterId === 'ar.khalidaljalil'
            ? 'ar.khalidaljalil'
            : 'ar.yasserdosari';
    const surah = Math.max(1, Math.min(114, status.surahNumber || 1));
    const posMs = Math.max(0, Math.floor(status.positionMs || 0));

    this.emitProgress(surah, posMs);
    this.update({
      isPlaying: Boolean(status.isPlaying),
      isBuffering: Boolean(status.isBuffering),
      surahNumber: surah,
      positionMs: posMs,
      reciterId,
      endsAtMs: status.endsAtMs && status.endsAtMs > Date.now() ? status.endsAtMs : null,
      blockedAutoplay: false,
      error: null,
    });
  }

  async play(
    reciterId: MorningReciterId,
    surahNumber: number,
    positionMs: number = 0,
    durationMinutes: number = 30,
    resetTimer: boolean = true,
    ignoreRingerMode: boolean = true,
  ): Promise<boolean> {
    const safeSurah = Math.max(1, Math.min(114, Math.floor(surahNumber || 1)));
    const safePosMs = Math.max(0, Math.floor(positionMs || 0));
    const safeDuration = Math.max(5, Math.min(180, Math.floor(durationMinutes || 30)));
    this.activeDurationMinutes = safeDuration;

    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      this.update({
        isPlaying: false,
        isBuffering: false,
        surahNumber: safeSurah,
        positionMs: safePosMs,
        reciterId,
        endsAtMs: null,
        error: 'تلاوة الصباح تتطلب اتصالاً بالإنترنت',
      });
      return false;
    }

    const native = getNativePlugin();
    if (native) {
      this.update({
        isPlaying: true,
        isBuffering: true,
        surahNumber: safeSurah,
        positionMs: safePosMs,
        reciterId,
        endsAtMs: Date.now() + safeDuration * 60_000,
        blockedAutoplay: false,
        error: null,
      });
      try {
        const res = await native.playNow({
          reciterId,
          surahNumber: safeSurah,
          positionMs: safePosMs,
          durationMinutes: safeDuration,
          ignoreRingerMode,
        });
        if (!res?.started) {
          const msg =
            res?.reason === 'vibrate'
              ? 'الهاتف في وضع الاهتزاز — التلاوة تعمل في الوضع العام فقط'
              : res?.reason === 'silent'
                ? 'الهاتف في وضع الصامت — التلاوة تعمل في الوضع العام فقط'
                : res?.reason === 'offline'
                  ? 'تلاوة الصباح تتطلب اتصالاً بالإنترنت'
                  : 'تعذر بدء التلاوة حالياً';
          this.update({
            isPlaying: false,
            isBuffering: false,
            endsAtMs: null,
            error: msg,
          });
          return false;
        }
        this.update({ isPlaying: false, isBuffering: true, error: null });
        window.setTimeout(() => {
          void this.syncFromNative();
        }, 350);
        return true;
      } catch {
        this.update({
          isPlaying: false,
          isBuffering: false,
          endsAtMs: null,
          error: 'تعذر بدء التلاوة حالياً',
        });
        return false;
      }
    }

    const el = this.ensureAudio();
    if (!el) return false;

    const url = getSurahStreamUrl(reciterId, safeSurah);
    this.pendingSeekSec = safePosMs / 1000;
    this.update({
      isPlaying: false,
      isBuffering: true,
      surahNumber: safeSurah,
      positionMs: safePosMs,
      reciterId,
      blockedAutoplay: false,
      error: null,
    });

    if (el.src !== url) {
      el.src = url;
    } else if (this.pendingSeekSec > 1 && Number.isFinite(el.duration) && el.duration > this.pendingSeekSec + 1) {
      el.currentTime = this.pendingSeekSec;
      this.pendingSeekSec = 0;
    }

    try {
      await el.play();
      if (resetTimer || this.sessionTimerId === null) {
        this.startWebTimers(safeDuration);
      }
      this.update({
        isPlaying: true,
        isBuffering: false,
        blockedAutoplay: false,
        error: null,
      });
      return true;
    } catch (err) {
      const name = (err as { name?: string })?.name;
      if (name === 'NotAllowedError') {
        this.update({
          isPlaying: false,
          isBuffering: false,
          blockedAutoplay: true,
          error: null,
        });
      } else {
        this.update({
          isPlaying: false,
          isBuffering: false,
          error: 'تعذر تشغيل الصوت عبر الإنترنت',
        });
      }
      return false;
    }
  }

  async stop(): Promise<void> {
    this.clearWebTimers();

    const native = getNativePlugin();
    if (native) {
      try {
        const res = await native.stopNow();
        if (res && typeof res.surahNumber === 'number') {
          this.emitProgress(res.surahNumber, res.positionMs ?? 0);
          this.update({
            surahNumber: res.surahNumber,
            positionMs: res.positionMs ?? 0,
          });
        } else {
          await this.syncFromNative();
        }
      } catch {
        // Ignore stop errors
      }
    }

    if (this.audio) {
      const currentMs = Number.isFinite(this.audio.currentTime)
        ? Math.floor(this.audio.currentTime * 1000)
        : this.state.positionMs;
      if (this.state.isPlaying || currentMs > 0) {
        this.emitProgress(this.state.surahNumber, currentMs);
        this.update({ positionMs: currentMs });
      }
      this.audio.pause();
      this.audio.removeAttribute('src');
      this.audio.load();
    }

    this.update({
      isPlaying: false,
      isBuffering: false,
      endsAtMs: null,
      blockedAutoplay: false,
      error: null,
    });
  }

  async nextSurah(): Promise<void> {
    const next = this.state.surahNumber >= 114 ? 1 : this.state.surahNumber + 1;
    this.emitProgress(next, 0);
    await this.play(this.state.reciterId, next, 0, this.activeDurationMinutes, false);
  }

  async prevSurah(): Promise<void> {
    const prev = this.state.surahNumber <= 1 ? 114 : this.state.surahNumber - 1;
    this.emitProgress(prev, 0);
    await this.play(this.state.reciterId, prev, 0, this.activeDurationMinutes, false);
  }
}

export const morningQuranController = new MorningQuranController();

/**
 * Checks whether the web foreground scheduler should start the scheduled morning stream right now.
 * Fires once per calendar day inside a 20-minute window after the configured morning time, strictly when online.
 */
export function shouldTriggerWebMorningStream(
  config: MorningQuranConfig,
  now: Date = new Date(),
): boolean {
  if (!config.enabled) return false;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return false;
  const todayKey = getLocalDateKey(now);
  if (config.lastPlayedDate === todayKey) return false;

  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const targetMinutes = config.hour * 60 + config.minute;
  return nowMinutes >= targetMinutes && nowMinutes <= targetMinutes + 20;
}
