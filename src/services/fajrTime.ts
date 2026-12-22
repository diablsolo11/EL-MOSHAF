/**
 * 100% offline astronomical Fajr prayer time calculator (NOAA / solar position formula).
 * Defaults to 18.0° Fajr twilight angle (official Algeria / Tunisia / MWL standard)
 * and resolves coordinates automatically from cached GPS or device IANA timezone.
 */

export interface PrayerLocation {
  lat: number;
  lng: number;
  label: string;
  fajrAngle: number;
  source: 'gps' | 'timezone' | 'default';
}

export const AFTER_FAJR_OFFSET_MINUTES = 15;

const LOCATION_STORAGE_KEY = 'mushaf_prayer_location_v1';

/** Comprehensive IANA timezone -> representative coordinates & Fajr angle lookup */
const TIMEZONE_COORDS: Record<string, { lat: number; lng: number; label: string; angle: number }> = {
  'Africa/Algiers': { lat: 36.7538, lng: 3.0588, label: 'الجزائر', angle: 18 },
  'Africa/Tunis': { lat: 36.8065, lng: 10.1815, label: 'تونس', angle: 18 },
  'Africa/Casablanca': { lat: 33.5731, lng: -7.5898, label: 'المغرب', angle: 19 },
  'Africa/El_Aaiun': { lat: 27.1536, lng: -13.2033, label: 'الصحراء', angle: 19 },
  'Africa/Tripoli': { lat: 32.8872, lng: 13.1913, label: 'ليبيا', angle: 18 },
  'Africa/Cairo': { lat: 30.0444, lng: 31.2357, label: 'مصر', angle: 19.5 },
  'Africa/Nouakchott': { lat: 18.0735, lng: -15.9582, label: 'موريتانيا', angle: 18 },
  'Africa/Khartoum': { lat: 15.5007, lng: 32.5599, label: 'السودان', angle: 18 },
  'Africa/Dakar': { lat: 14.7167, lng: -17.4677, label: 'السنغال', angle: 18 },
  'Asia/Riyadh': { lat: 24.7136, lng: 46.6753, label: 'السعودية', angle: 18.5 },
  'Asia/Dubai': { lat: 25.2048, lng: 55.2708, label: 'الإمارات', angle: 18.2 },
  'Asia/Qatar': { lat: 25.2854, lng: 51.531, label: 'قطر', angle: 18 },
  'Asia/Kuwait': { lat: 29.3759, lng: 47.9774, label: 'الكويت', angle: 18 },
  'Asia/Bahrain': { lat: 26.2285, lng: 50.586, label: 'البحرين', angle: 18 },
  'Asia/Muscat': { lat: 23.588, lng: 58.3829, label: 'عُمان', angle: 18 },
  'Asia/Amman': { lat: 31.9454, lng: 35.9284, label: 'الأردن', angle: 18 },
  'Asia/Jerusalem': { lat: 31.7683, lng: 35.2137, label: 'فلسطين', angle: 18 },
  'Asia/Gaza': { lat: 31.5017, lng: 34.4668, label: 'غزة', angle: 18 },
  'Asia/Beirut': { lat: 33.8938, lng: 35.5018, label: 'لبنان', angle: 18 },
  'Asia/Damascus': { lat: 33.5138, lng: 36.2765, label: 'سوريا', angle: 18 },
  'Asia/Baghdad': { lat: 33.3152, lng: 44.3661, label: 'العراق', angle: 18 },
  'Asia/Aden': { lat: 12.7855, lng: 45.0187, label: 'اليمن', angle: 18 },
  'Europe/Paris': { lat: 48.8566, lng: 2.3522, label: 'فرنسا', angle: 18 },
  'Europe/Brussels': { lat: 50.8503, lng: 4.3517, label: 'بلجيكا', angle: 18 },
  'Europe/Madrid': { lat: 40.4168, lng: -3.7038, label: 'إسبانيا', angle: 18 },
  'Europe/Rome': { lat: 41.9028, lng: 12.4964, label: 'إيطاليا', angle: 18 },
  'Europe/London': { lat: 51.5074, lng: -0.1278, label: 'المملكة المتحدة', angle: 18 },
  'Europe/Berlin': { lat: 52.52, lng: 13.405, label: 'ألمانيا', angle: 18 },
  'Europe/Istanbul': { lat: 41.0082, lng: 28.9784, label: 'تركيا', angle: 18 },
  'America/Montreal': { lat: 45.5017, lng: -73.5673, label: 'مونتريال', angle: 15 },
  'America/Toronto': { lat: 43.6532, lng: -79.3832, label: 'تورنتو', angle: 15 },
  'America/New_York': { lat: 40.7128, lng: -74.006, label: 'نيويورك', angle: 15 },
  'America/Los_Angeles': { lat: 34.0522, lng: -118.2437, label: 'لوس أنجلوس', angle: 15 },
  'Asia/Kuala_Lumpur': { lat: 3.139, lng: 101.6869, label: 'ماليزيا', angle: 20 },
  'Asia/Jakarta': { lat: -6.2088, lng: 106.8456, label: 'إندونيسيا', angle: 20 },
};

const DEFAULT_FALLBACK: PrayerLocation = {
  lat: 36.7538,
  lng: 3.0588,
  label: 'الجزائر',
  fajrAngle: 18,
  source: 'default',
};

function degToRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

function radToDeg(rad: number): number {
  return (rad * 180) / Math.PI;
}

function fixAngle(a: number): number {
  const res = a - 360 * Math.floor(a / 360);
  return res < 0 ? res + 360 : res;
}

export function loadSavedPrayerLocation(): PrayerLocation | null {
  try {
    const raw = localStorage.getItem(LOCATION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PrayerLocation>;
    if (
      typeof parsed.lat === 'number' &&
      typeof parsed.lng === 'number' &&
      Number.isFinite(parsed.lat) &&
      Number.isFinite(parsed.lng)
    ) {
      return {
        lat: parsed.lat,
        lng: parsed.lng,
        label: parsed.label || 'موقعك',
        fajrAngle: typeof parsed.fajrAngle === 'number' ? parsed.fajrAngle : 18,
        source: parsed.source || 'gps',
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function savePrayerLocation(loc: PrayerLocation): void {
  try {
    localStorage.setItem(LOCATION_STORAGE_KEY, JSON.stringify(loc));
  } catch {
    // Ignore storage errors
  }
}

export function resolvePrayerLocation(): PrayerLocation {
  const saved = loadSavedPrayerLocation();
  if (saved) return saved;

  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (tz && TIMEZONE_COORDS[tz]) {
      const hit = TIMEZONE_COORDS[tz];
      return {
        lat: hit.lat,
        lng: hit.lng,
        label: hit.label,
        fajrAngle: hit.angle,
        source: 'timezone',
      };
    }
  } catch {
    // Fallback below
  }

  return DEFAULT_FALLBACK;
}

/** Request precise device GPS coordinates once (optional user action; never blocks app launch) */
export function requestGpsPrayerLocation(): Promise<PrayerLocation | null> {
  if (typeof navigator === 'undefined' || !navigator.geolocation) {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const current = resolvePrayerLocation();
        const loc: PrayerLocation = {
          lat: Number(pos.coords.latitude.toFixed(4)),
          lng: Number(pos.coords.longitude.toFixed(4)),
          label: 'موقعك الحالي',
          fajrAngle: current.fajrAngle || 18,
          source: 'gps',
        };
        savePrayerLocation(loc);
        resolve(loc);
      },
      () => resolve(null),
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 86_400_000 },
    );
  });
}

/**
 * Compute local Fajr Date for a given calendar date & PrayerLocation using astronomical solar position.
 */
export function calculateFajrDate(
  date: Date = new Date(),
  loc: PrayerLocation = resolvePrayerLocation(),
): { hour: number; minute: number; date: Date; location: PrayerLocation } {
  const year = date.getFullYear();
  const month = date.getMonth() + 1;
  const day = date.getDate();

  // Compute UTC midnight Julian Day for the target local date
  let y = year;
  let m = month;
  if (m <= 2) {
    y -= 1;
    m += 12;
  }
  const A = Math.floor(y / 100);
  const B = 2 - A + Math.floor(A / 4);
  const jd0 =
    Math.floor(365.25 * (y + 4716)) +
    Math.floor(30.6001 * (m + 1)) +
    day +
    B -
    1524.5;

  // Days since J2000.0 (approx at ~05:00 local time for accuracy)
  const localTzOffsetHours = -date.getTimezoneOffset() / 60;
  const jd = jd0 + (5 - localTzOffsetHours) / 24;
  const D = jd - 2451545.0;

  // Sun mean anomaly & mean longitude (degrees)
  const g = fixAngle(357.529 + 0.98560028 * D);
  const q = fixAngle(280.459 + 0.98564736 * D);
  const L = fixAngle(
    q + 1.915 * Math.sin(degToRad(g)) + 0.02 * Math.sin(degToRad(2 * g)),
  );

  // Obliquity of the ecliptic
  const e = 23.439 - 0.00000036 * D;
  const RA =
    radToDeg(
      Math.atan2(
        Math.cos(degToRad(e)) * Math.sin(degToRad(L)),
        Math.cos(degToRad(L)),
      ),
    ) / 15;
  const RAfixed = ((RA % 24) + 24) % 24;

  // Sun declination
  const decl = radToDeg(Math.asin(Math.sin(degToRad(e)) * Math.sin(degToRad(L))));

  // Equation of time (hours)
  const eqTime = q / 15 - RAfixed;
  const eqTimeWrapped =
    eqTime > 12 ? eqTime - 24 : eqTime < -12 ? eqTime + 24 : eqTime;

  // Solar noon (local hours)
  const noon = 12 + localTzOffsetHours - loc.lng / 15 - eqTimeWrapped;

  // Hour angle for Fajr depression angle (e.g. -18°)
  const cosH =
    (-Math.sin(degToRad(loc.fajrAngle)) -
      Math.sin(degToRad(loc.lat)) * Math.sin(degToRad(decl))) /
    (Math.cos(degToRad(loc.lat)) * Math.cos(degToRad(decl)));

  // Clamp for extreme high-latitude summer nights where twilight never ends
  const safeCosH = Math.max(-0.99, Math.min(0.99, cosH));
  const H = radToDeg(Math.acos(safeCosH)) / 15;

  const fajrLocalHours = ((noon - H) % 24 + 24) % 24;
  const totalMinutes = Math.round(fajrLocalHours * 60) % (24 * 60);
  const hour = Math.floor(totalMinutes / 60);
  const minute = totalMinutes % 60;

  const fajrDate = new Date(year, month - 1, day, hour, minute, 0, 0);
  return { hour, minute, date: fajrDate, location: loc };
}

/** Compute the recommended After-Fajr reminder time (Fajr + offset minutes) */
export function calculateAfterFajrReminder(
  date: Date = new Date(),
  offsetMinutes: number = AFTER_FAJR_OFFSET_MINUTES,
  loc: PrayerLocation = resolvePrayerLocation(),
): {
  fajrHour: number;
  fajrMinute: number;
  hour: number;
  minute: number;
  date: Date;
  location: PrayerLocation;
} {
  const fajr = calculateFajrDate(date, loc);
  const remDate = new Date(fajr.date.getTime() + offsetMinutes * 60_000);
  return {
    fajrHour: fajr.hour,
    fajrMinute: fajr.minute,
    hour: remDate.getHours(),
    minute: remDate.getMinutes(),
    date: remDate,
    location: loc,
  };
}

export function formatClock(hour: number, minute: number): string {
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}
