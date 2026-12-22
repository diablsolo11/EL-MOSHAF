/**
 * 100% offline astronomical Fajr prayer time calculator (NOAA / solar position formula).
 * Defaults to 18.0° Fajr twilight angle (official Algeria / Tunisia / MWL standard).
 * Supports high-accuracy GPS coordinates AND an offline list of all 58 Algerian Wilayas
 * plus major Maghreb, Arab, and European cities so Fajr is always accurate to the minute.
 */

export interface PrayerLocation {
  lat: number;
  lng: number;
  label: string;
  fajrAngle: number;
  source: 'gps' | 'city' | 'timezone' | 'default';
}

export interface PresetCity {
  id: string;
  group: string;
  label: string;
  lat: number;
  lng: number;
  angle: number;
}

export const AFTER_FAJR_OFFSET_MINUTES = 15;

const LOCATION_STORAGE_KEY = 'mushaf_prayer_location_v1';

/** All 58 Algerian Wilayas + major Maghreb, Arab & European cities (100% offline) */
export const PRESET_CITIES: PresetCity[] = [
  // الجزائر — 58 ولاية
  { id: 'dz-01', group: 'الجزائر', label: '01 - أدرار', lat: 27.8742, lng: -0.2939, angle: 18 },
  { id: 'dz-02', group: 'الجزائر', label: '02 - الشلف', lat: 36.1652, lng: 1.3345, angle: 18 },
  { id: 'dz-03', group: 'الجزائر', label: '03 - الأغواط', lat: 33.8, lng: 2.8651, angle: 18 },
  { id: 'dz-04', group: 'الجزائر', label: '04 - أم البواقي', lat: 35.8754, lng: 7.1135, angle: 18 },
  { id: 'dz-05', group: 'الجزائر', label: '05 - باتنة', lat: 35.5559, lng: 6.1741, angle: 18 },
  { id: 'dz-06', group: 'الجزائر', label: '06 - بجاية', lat: 36.7525, lng: 5.0556, angle: 18 },
  { id: 'dz-07', group: 'الجزائر', label: '07 - بسكرة', lat: 34.8449, lng: 5.7248, angle: 18 },
  { id: 'dz-08', group: 'الجزائر', label: '08 - بشار', lat: 31.6167, lng: -2.2167, angle: 18 },
  { id: 'dz-09', group: 'الجزائر', label: '09 - البليدة', lat: 36.47, lng: 2.8277, angle: 18 },
  { id: 'dz-10', group: 'الجزائر', label: '10 - البويرة', lat: 36.3749, lng: 3.902, angle: 18 },
  { id: 'dz-11', group: 'الجزائر', label: '11 - تمنراست', lat: 22.785, lng: 5.5228, angle: 18 },
  { id: 'dz-12', group: 'الجزائر', label: '12 - تبسة', lat: 35.4042, lng: 8.1242, angle: 18 },
  { id: 'dz-13', group: 'الجزائر', label: '13 - تلمسان', lat: 34.8783, lng: -1.315, angle: 18 },
  { id: 'dz-14', group: 'الجزائر', label: '14 - تيارت', lat: 35.371, lng: 1.317, angle: 18 },
  { id: 'dz-15', group: 'الجزائر', label: '15 - تيزي وزو', lat: 36.7118, lng: 4.0459, angle: 18 },
  { id: 'dz-16', group: 'الجزائر', label: '16 - الجزائر', lat: 36.7538, lng: 3.0588, angle: 18 },
  { id: 'dz-17', group: 'الجزائر', label: '17 - الجلفة', lat: 34.6728, lng: 3.263, angle: 18 },
  { id: 'dz-18', group: 'الجزائر', label: '18 - جيجل', lat: 36.8205, lng: 5.7667, angle: 18 },
  { id: 'dz-19', group: 'الجزائر', label: '19 - سطيف', lat: 36.1911, lng: 5.4137, angle: 18 },
  { id: 'dz-20', group: 'الجزائر', label: '20 - سعيدة', lat: 34.8303, lng: 0.1517, angle: 18 },
  { id: 'dz-21', group: 'الجزائر', label: '21 - سكيكدة', lat: 36.8762, lng: 6.9092, angle: 18 },
  { id: 'dz-22', group: 'الجزائر', label: '22 - سيدي بلعباس', lat: 35.1899, lng: -0.6309, angle: 18 },
  { id: 'dz-23', group: 'الجزائر', label: '23 - عنابة', lat: 36.9, lng: 7.7667, angle: 18 },
  { id: 'dz-24', group: 'الجزائر', label: '24 - قالمة', lat: 36.4621, lng: 7.4261, angle: 18 },
  { id: 'dz-25', group: 'الجزائر', label: '25 - قسنطينة', lat: 36.365, lng: 6.6147, angle: 18 },
  { id: 'dz-26', group: 'الجزائر', label: '26 - المدية', lat: 36.2642, lng: 2.7539, angle: 18 },
  { id: 'dz-27', group: 'الجزائر', label: '27 - مستغانم', lat: 35.9312, lng: 0.0892, angle: 18 },
  { id: 'dz-28', group: 'الجزائر', label: '28 - المسيلة', lat: 35.7058, lng: 4.5419, angle: 18 },
  { id: 'dz-29', group: 'الجزائر', label: '29 - معسكر', lat: 35.3966, lng: 0.1403, angle: 18 },
  { id: 'dz-30', group: 'الجزائر', label: '30 - ورقلة', lat: 31.9493, lng: 5.325, angle: 18 },
  { id: 'dz-31', group: 'الجزائر', label: '31 - وهران', lat: 35.6976, lng: -0.6337, angle: 18 },
  { id: 'dz-32', group: 'الجزائر', label: '32 - البيض', lat: 33.6832, lng: 1.0193, angle: 18 },
  { id: 'dz-33', group: 'الجزائر', label: '33 - إليزي', lat: 26.4833, lng: 8.4667, angle: 18 },
  { id: 'dz-34', group: 'الجزائر', label: '34 - برج بوعريريج', lat: 36.0732, lng: 4.7611, angle: 18 },
  { id: 'dz-35', group: 'الجزائر', label: '35 - بومرداس', lat: 36.7564, lng: 3.4772, angle: 18 },
  { id: 'dz-36', group: 'الجزائر', label: '36 - الطارف', lat: 36.7672, lng: 8.3138, angle: 18 },
  { id: 'dz-37', group: 'الجزائر', label: '37 - تندوف', lat: 27.6742, lng: -8.1474, angle: 18 },
  { id: 'dz-38', group: 'الجزائر', label: '38 - تيسمسيلت', lat: 35.6072, lng: 1.8108, angle: 18 },
  { id: 'dz-39', group: 'الجزائر', label: '39 - الوادي', lat: 33.3683, lng: 6.8674, angle: 18 },
  { id: 'dz-40', group: 'الجزائر', label: '40 - خنشلة', lat: 35.4358, lng: 7.1433, angle: 18 },
  { id: 'dz-41', group: 'الجزائر', label: '41 - سوق أهراس', lat: 36.2864, lng: 7.9511, angle: 18 },
  { id: 'dz-42', group: 'الجزائر', label: '42 - تيبازة', lat: 36.5897, lng: 2.4475, angle: 18 },
  { id: 'dz-43', group: 'الجزائر', label: '43 - ميلة', lat: 36.4503, lng: 6.2644, angle: 18 },
  { id: 'dz-44', group: 'الجزائر', label: '44 - عين الدفلى', lat: 36.264, lng: 1.9679, angle: 18 },
  { id: 'dz-45', group: 'الجزائر', label: '45 - النعامة', lat: 33.2667, lng: -0.3167, angle: 18 },
  { id: 'dz-46', group: 'الجزائر', label: '46 - عين تموشنت', lat: 35.2975, lng: -1.1404, angle: 18 },
  { id: 'dz-47', group: 'الجزائر', label: '47 - غرداية', lat: 32.4909, lng: 3.6735, angle: 18 },
  { id: 'dz-48', group: 'الجزائر', label: '48 - غليزان', lat: 35.7373, lng: 0.556, angle: 18 },
  { id: 'dz-49', group: 'الجزائر', label: '49 - تيميمون', lat: 29.2639, lng: 0.231, angle: 18 },
  { id: 'dz-50', group: 'الجزائر', label: '50 - برج باجي مختار', lat: 21.3278, lng: 0.9556, angle: 18 },
  { id: 'dz-51', group: 'الجزائر', label: '51 - أولاد جلال', lat: 34.4333, lng: 5.0667, angle: 18 },
  { id: 'dz-52', group: 'الجزائر', label: '52 - بني عباس', lat: 30.1333, lng: -2.1667, angle: 18 },
  { id: 'dz-53', group: 'الجزائر', label: '53 - عين صالح', lat: 27.1935, lng: 2.4833, angle: 18 },
  { id: 'dz-54', group: 'الجزائر', label: '54 - عين قزام', lat: 19.5667, lng: 5.7667, angle: 18 },
  { id: 'dz-55', group: 'الجزائر', label: '55 - تقرت', lat: 33.1053, lng: 6.058, angle: 18 },
  { id: 'dz-56', group: 'الجزائر', label: '56 - جانت', lat: 24.5542, lng: 9.4847, angle: 18 },
  { id: 'dz-57', group: 'الجزائر', label: '57 - المغير', lat: 33.95, lng: 5.9242, angle: 18 },
  { id: 'dz-58', group: 'الجزائر', label: '58 - المنيعة', lat: 30.5833, lng: 2.8833, angle: 18 },
  // مدن مغاربية وعربية وعالمية
  { id: 'tn-tunis', group: 'المغرب العربي', label: 'تونس', lat: 36.8065, lng: 10.1815, angle: 18 },
  { id: 'tn-sfax', group: 'المغرب العربي', label: 'صفاقس', lat: 34.7406, lng: 10.7603, angle: 18 },
  { id: 'ma-casa', group: 'المغرب العربي', label: 'الدار البيضاء', lat: 33.5731, lng: -7.5898, angle: 19 },
  { id: 'ma-rabat', group: 'المغرب العربي', label: 'الرباط', lat: 34.0209, lng: -6.8416, angle: 19 },
  { id: 'ma-fes', group: 'المغرب العربي', label: 'فاس', lat: 34.0181, lng: -5.0078, angle: 19 },
  { id: 'ma-marr', group: 'المغرب العربي', label: 'مراكش', lat: 31.6295, lng: -7.9811, angle: 19 },
  { id: 'ly-trip', group: 'المغرب العربي', label: 'طرابلس', lat: 32.8872, lng: 13.1913, angle: 18 },
  { id: 'mr-nouak', group: 'المغرب العربي', label: 'نواكشوط', lat: 18.0735, lng: -15.9582, angle: 18 },
  { id: 'eg-cairo', group: 'الشرق الأوسط', label: 'القاهرة', lat: 30.0444, lng: 31.2357, angle: 19.5 },
  { id: 'sa-makkah', group: 'الشرق الأوسط', label: 'مكة المكرمة', lat: 21.3891, lng: 39.8579, angle: 18.5 },
  { id: 'sa-madinah', group: 'الشرق الأوسط', label: 'المدينة المنورة', lat: 24.5247, lng: 39.5692, angle: 18.5 },
  { id: 'sa-riyadh', group: 'الشرق الأوسط', label: 'الرياض', lat: 24.7136, lng: 46.6753, angle: 18.5 },
  { id: 'eu-paris', group: 'أوروبا', label: 'باريس', lat: 48.8566, lng: 2.3522, angle: 18 },
  { id: 'eu-marseille', group: 'أوروبا', label: 'مرسيليا', lat: 43.2965, lng: 5.3698, angle: 18 },
  { id: 'eu-lyon', group: 'أوروبا', label: 'ليون', lat: 45.764, lng: 4.8357, angle: 18 },
  { id: 'eu-brussels', group: 'أوروبا', label: 'بروكسل', lat: 50.8503, lng: 4.3517, angle: 18 },
  { id: 'eu-madrid', group: 'أوروبا', label: 'مدريد', lat: 40.4168, lng: -3.7038, angle: 18 },
  { id: 'eu-london', group: 'أوروبا', label: 'لندن', lat: 51.5074, lng: -0.1278, angle: 18 },
];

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

function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const dLat = degToRad(lat2 - lat1);
  const dLng = degToRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(degToRad(lat1)) *
      Math.cos(degToRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/** Find nearest known city/Wilaya to display a meaningful Arabic name alongside exact GPS coords */
export function findNearestPresetCity(lat: number, lng: number): PresetCity | null {
  let best: PresetCity | null = null;
  let bestDist = Infinity;
  for (const c of PRESET_CITIES) {
    const d = haversineKm(lat, lng, c.lat, c.lng);
    if (d < bestDist) {
      bestDist = d;
      best = c;
    }
  }
  return best && bestDist <= 180 ? best : null;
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
        label: parsed.label || 'موقعك الدقيق',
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

export function setPresetCityLocation(cityId: string): PrayerLocation | null {
  const city = PRESET_CITIES.find((c) => c.id === cityId);
  if (!city) return null;
  const loc: PrayerLocation = {
    lat: city.lat,
    lng: city.lng,
    label: city.label.replace(/^\d+\s*-\s*/, ''),
    fajrAngle: city.angle,
    source: 'city',
  };
  savePrayerLocation(loc);
  return loc;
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

function getCurrentPositionOnce(options: PositionOptions): Promise<GeolocationPosition> {
  return new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(resolve, reject, options);
  });
}

/**
 * Request exact device GPS coordinates (tries high accuracy first, falls back to network/coarse).
 * Never blocks app launch; saves exact lat/lng and resolves the nearest Arabic city name.
 */
export async function requestGpsPrayerLocation(): Promise<PrayerLocation | null> {
  if (typeof navigator === 'undefined' || !navigator.geolocation) {
    return null;
  }

  let pos: GeolocationPosition | null = null;
  try {
    pos = await getCurrentPositionOnce({
      enableHighAccuracy: true,
      timeout: 12000,
      maximumAge: 300_000,
    });
  } catch {
    try {
      pos = await getCurrentPositionOnce({
        enableHighAccuracy: false,
        timeout: 8000,
        maximumAge: 3_600_000,
      });
    } catch {
      return null;
    }
  }

  const lat = Number(pos.coords.latitude.toFixed(4));
  const lng = Number(pos.coords.longitude.toFixed(4));
  const nearest = findNearestPresetCity(lat, lng);
  const current = resolvePrayerLocation();
  const label = nearest
    ? `قرب ${nearest.label.replace(/^\d+\s*-\s*/, '')}`
    : 'موقعك الدقيق';

  const loc: PrayerLocation = {
    lat,
    lng,
    label,
    fajrAngle: nearest?.angle ?? current.fajrAngle ?? 18,
    source: 'gps',
  };
  savePrayerLocation(loc);
  return loc;
}

/**
 * Silently update GPS coordinates on app open strictly when permission is already granted
 * and the user hasn't explicitly chosen a fixed city. Zero unexpected permission popups.
 */
export async function silentlyRefreshGpsIfGranted(): Promise<PrayerLocation | null> {
  const saved = loadSavedPrayerLocation();
  if (saved?.source === 'city') return null;
  if (typeof navigator === 'undefined' || !navigator.permissions?.query) return null;
  try {
    const status = await navigator.permissions.query({ name: 'geolocation' as PermissionName });
    if (status.state !== 'granted') return null;
    return await requestGpsPrayerLocation();
  } catch {
    return null;
  }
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

  const localTzOffsetHours = -date.getTimezoneOffset() / 60;
  const jd = jd0 + (5 - localTzOffsetHours) / 24;
  const D = jd - 2451545.0;

  const g = fixAngle(357.529 + 0.98560028 * D);
  const q = fixAngle(280.459 + 0.98564736 * D);
  const L = fixAngle(
    q + 1.915 * Math.sin(degToRad(g)) + 0.02 * Math.sin(degToRad(2 * g)),
  );

  const e = 23.439 - 0.00000036 * D;
  const RA =
    radToDeg(
      Math.atan2(
        Math.cos(degToRad(e)) * Math.sin(degToRad(L)),
        Math.cos(degToRad(L)),
      ),
    ) / 15;
  const RAfixed = ((RA % 24) + 24) % 24;

  const decl = radToDeg(Math.asin(Math.sin(degToRad(e)) * Math.sin(degToRad(L))));

  const eqTime = q / 15 - RAfixed;
  const eqTimeWrapped =
    eqTime > 12 ? eqTime - 24 : eqTime < -12 ? eqTime + 24 : eqTime;

  const noon = 12 + localTzOffsetHours - loc.lng / 15 - eqTimeWrapped;

  const cosH =
    (-Math.sin(degToRad(loc.fajrAngle)) -
      Math.sin(degToRad(loc.lat)) * Math.sin(degToRad(decl))) /
    (Math.cos(degToRad(loc.lat)) * Math.cos(degToRad(decl)));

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
