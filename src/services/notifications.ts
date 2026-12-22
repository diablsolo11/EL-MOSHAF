import type { RemindersConfig } from '../types/quran';
import { calculateAfterFajrReminder, formatClock } from './fajrTime';
import { loadLastFiredMap, saveLastFiredMap } from './storage';

export type PermissionState = 'granted' | 'denied' | 'default' | 'unsupported';

interface CapacitorLocalNotification {
  id: number;
  title: string;
  body: string;
  schedule?: {
    on?: {
      weekday?: number; // Capacitor: 1 = Sunday .. 6 = Friday, 7 = Saturday
      hour: number;
      minute: number;
    };
    at?: Date;
    repeats?: boolean;
    allowWhileIdle?: boolean;
  };
  channelId?: string;
  smallIcon?: string;
  iconColor?: string;
  extra?: { targetPage?: number; targetSurah?: number };
}

interface CapacitorLocalNotificationsPlugin {
  checkPermissions: () => Promise<{ display: string }>;
  requestPermissions: () => Promise<{ display: string }>;
  createChannel?: (channel: {
    id: string;
    name: string;
    description?: string;
    importance: number;
    visibility?: number;
    vibration?: boolean;
    sound?: string;
  }) => Promise<void>;
  cancel: (options: { notifications: Array<{ id: number }> }) => Promise<void>;
  schedule: (options: { notifications: CapacitorLocalNotification[] }) => Promise<void>;
}

interface WindowWithCapacitor extends Window {
  Capacitor?: {
    isNativePlatform?: () => boolean;
    Plugins?: {
      LocalNotifications?: CapacitorLocalNotificationsPlugin;
    };
  };
}

const CHANNEL_ID = 'elmoshaf_reminders';
const AFTER_FAJR_ROLLING_DAYS = 14;
const REMINDER_IDS = {
  kahfFriday: 1001,
  dailyWird: 1002,
  afterFajr: 1003,
  afterFajrBase: 2000,
  test: 1099,
};

function getNativePlugin(): CapacitorLocalNotificationsPlugin | null {
  if (typeof window === 'undefined') return null;
  const cap = (window as WindowWithCapacitor).Capacitor;
  if (cap?.Plugins?.LocalNotifications) {
    return cap.Plugins.LocalNotifications;
  }
  return null;
}

export function isNativeNotificationsAvailable(): boolean {
  return getNativePlugin() !== null;
}

export async function getNotificationPermission(): Promise<PermissionState> {
  const native = getNativePlugin();
  if (native) {
    try {
      const res = await native.checkPermissions();
      if (res.display === 'granted') return 'granted';
      if (res.display === 'denied') return 'denied';
      return 'default';
    } catch {
      return 'default';
    }
  }
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission;
}

export async function requestNotificationPermission(): Promise<PermissionState> {
  const native = getNativePlugin();
  if (native) {
    try {
      const res = await native.requestPermissions();
      if (native.createChannel && res.display === 'granted') {
        await native.createChannel({
          id: CHANNEL_ID,
          name: 'تنبيهات المصحف الشريف',
          description: 'تذكير سورة الكهف والورد اليومي وبعد الفجر',
          importance: 5, // High importance so reminders break through Doze cleanly
          visibility: 1,
          vibration: true,
        });
      }
      if (res.display === 'granted') return 'granted';
      if (res.display === 'denied') return 'denied';
      return 'default';
    } catch {
      return 'denied';
    }
  }
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  try {
    return await Notification.requestPermission();
  } catch {
    return 'denied';
  }
}

/**
 * Schedule native OS exact alarms (allowWhileIdle: true survives Android power-saving / Doze)
 * when running inside the Capacitor APK. On Web browsers, we check lightly every minute.
 */
export async function syncScheduledReminders(config: RemindersConfig): Promise<void> {
  const native = getNativePlugin();
  if (!native) return;

  try {
    const perm = await native.checkPermissions();
    if (perm.display !== 'granted') return;

    if (native.createChannel) {
      await native.createChannel({
        id: CHANNEL_ID,
        name: 'تنبيهات المصحف الشريف',
        description: 'تذكير سورة الكهف والورد اليومي وبعد الفجر',
        importance: 5,
        visibility: 1,
        vibration: true,
      });
    }

    // Clear previous reminders (including 14-day rolling auto-Fajr alarms) first
    const cancelIds = [
      { id: REMINDER_IDS.kahfFriday },
      { id: REMINDER_IDS.dailyWird },
      { id: REMINDER_IDS.afterFajr },
    ];
    for (let i = 1; i <= AFTER_FAJR_ROLLING_DAYS; i += 1) {
      cancelIds.push({ id: REMINDER_IDS.afterFajrBase + i });
    }
    await native.cancel({ notifications: cancelIds });

    const toSchedule: CapacitorLocalNotification[] = [];

    if (config.kahfFriday.enabled) {
      toSchedule.push({
        id: REMINDER_IDS.kahfFriday,
        title: 'نور ما بين الجمعتين',
        body: 'لا تنسَ قراءة سورة الكهف اليوم جمعة مباركة.',
        channelId: CHANNEL_ID,
        smallIcon: 'ic_stat_elmoshaf',
        iconColor: '#144534',
        schedule: {
          on: {
            weekday: 6, // Friday
            hour: config.kahfFriday.hour,
            minute: config.kahfFriday.minute,
          },
          repeats: true,
          allowWhileIdle: true,
        },
        extra: { targetSurah: 18, targetPage: 293 },
      });
    }

    if (config.dailyWird.enabled) {
      toSchedule.push({
        id: REMINDER_IDS.dailyWird,
        title: 'موعد الورد اليومي',
        body: 'حافظ على وردك اليومي من القرآن الكريم ولو صفحة واحدة.',
        channelId: CHANNEL_ID,
        smallIcon: 'ic_stat_elmoshaf',
        iconColor: '#144534',
        schedule: {
          on: {
            hour: config.dailyWird.hour,
            minute: config.dailyWird.minute,
          },
          repeats: true,
          allowWhileIdle: true,
        },
      });
    }

    if (config.afterFajr.enabled) {
      if (config.afterFajr.autoFajr !== false) {
        const nowMs = Date.now();
        let scheduled = 0;
        for (let dayOffset = 0; dayOffset <= AFTER_FAJR_ROLLING_DAYS && scheduled < AFTER_FAJR_ROLLING_DAYS; dayOffset += 1) {
          const targetDate = new Date(nowMs + dayOffset * 86_400_000);
          const info = calculateAfterFajrReminder(targetDate);
          if (info.date.getTime() <= nowMs + 10_000) continue;
          scheduled += 1;
          toSchedule.push({
            id: REMINDER_IDS.afterFajrBase + scheduled,
            title: 'بركة ما بعد الفجر',
            body: `حان وقت قراءة القرآن بعد الفجر (الفجر ${formatClock(info.fajrHour, info.fajrMinute)}).`,
            channelId: CHANNEL_ID,
            smallIcon: 'ic_stat_elmoshaf',
            iconColor: '#144534',
            schedule: {
              at: info.date,
              allowWhileIdle: true,
            },
          });
        }
      } else {
        toSchedule.push({
          id: REMINDER_IDS.afterFajr,
          title: 'بركة ما بعد الفجر',
          body: 'ابدأ يومك بتلاوة آيات من القرآن الكريم وأذكار الصباح.',
          channelId: CHANNEL_ID,
          smallIcon: 'ic_stat_elmoshaf',
          iconColor: '#144534',
          schedule: {
            on: {
              hour: config.afterFajr.hour,
              minute: config.afterFajr.minute,
            },
            repeats: true,
            allowWhileIdle: true,
          },
        });
      }
    }

    if (toSchedule.length > 0) {
      await native.schedule({ notifications: toSchedule });
    }
  } catch {
    // Ignore scheduling errors silently on unsupported devices
  }
}

export async function sendTestNotification(): Promise<boolean> {
  const native = getNativePlugin();
  if (native) {
    try {
      const perm = await native.requestPermissions();
      if (perm.display !== 'granted') return false;
      if (native.createChannel) {
        await native.createChannel({
          id: CHANNEL_ID,
          name: 'تنبيهات المصحف الشريف',
          description: 'تذكير سورة الكهف والورد اليومي وبعد الفجر',
          importance: 5,
          visibility: 1,
          vibration: true,
        });
      }
      await native.schedule({
        notifications: [
          {
            id: REMINDER_IDS.test,
            title: 'المصحف الشريف',
            body: 'التنبيهات مفعّلة وتعمل بنجاح حتى مع وضع توفير الطاقة.',
            channelId: CHANNEL_ID,
            smallIcon: 'ic_stat_elmoshaf',
            iconColor: '#144534',
            schedule: {
              at: new Date(Date.now() + 1500),
              allowWhileIdle: true,
            },
          },
        ],
      });
      return true;
    } catch {
      return false;
    }
  }

  if (typeof window === 'undefined' || !('Notification' in window)) {
    return false;
  }
  if (Notification.permission !== 'granted') {
    const res = await Notification.requestPermission();
    if (res !== 'granted') return false;
  }
  try {
    new Notification('المصحف الشريف', {
      body: 'التنبيهات مفعّلة وتعمل بنجاح.',
      icon: '/icon.svg',
    });
    return true;
  } catch {
    return false;
  }
}

/**
 * Lightweight browser-only check (runs once per minute strictly when at least one reminder is enabled).
 * On Android APK, native OS AlarmManager handles exact firing even while idle/sleeping.
 */
export function checkWebReminders(config: RemindersConfig): void {
  if (getNativePlugin()) return; // Native APK handles scheduling directly
  if (typeof window === 'undefined' || !('Notification' in window)) return;
  if (Notification.permission !== 'granted') return;

  const now = new Date();
  const dateKey = `${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}`;
  const isFriday = now.getDay() === 5;
  const h = now.getHours();
  const m = now.getMinutes();

  const fired = loadLastFiredMap();
  let changed = false;

  const maybeFire = (key: string, title: string, body: string) => {
    if (fired[key] === dateKey) return;
    try {
      new Notification(title, { body, icon: '/icon.svg' });
      fired[key] = dateKey;
      changed = true;
    } catch {
      // Ignore Web notification errors
    }
  };

  if (
    config.kahfFriday.enabled &&
    isFriday &&
    h === config.kahfFriday.hour &&
    m === config.kahfFriday.minute
  ) {
    maybeFire('kahfFriday', 'نور ما بين الجمعتين', 'لا تنسَ قراءة سورة الكهف اليوم جمعة مباركة.');
  }

  if (
    config.dailyWird.enabled &&
    h === config.dailyWird.hour &&
    m === config.dailyWird.minute
  ) {
    maybeFire('dailyWird', 'موعد الورد اليومي', 'حافظ على وردك اليومي من القرآن الكريم.');
  }

  if (config.afterFajr.enabled) {
    const fajrTarget =
      config.afterFajr.autoFajr !== false
        ? calculateAfterFajrReminder(now)
        : { hour: config.afterFajr.hour, minute: config.afterFajr.minute };
    if (h === fajrTarget.hour && m === fajrTarget.minute) {
      maybeFire('afterFajr', 'بركة ما بعد الفجر', 'ابدأ يومك بتلاوة آيات من القرآن الكريم.');
    }
  }

  if (changed) {
    saveLastFiredMap(fired);
  }
}
