/**
 * Exact Warsh 'an Nafi' Mushaf markers derived from bundled quran-pages.json:
 * - 60 Hizbs (الأحزاب)
 * - 240 Quarters (الأرباع والأنصاف والثلاثة أرباع)
 * - Athman (الأثمان - 1/8ths marked by ۞ between quarters)
 * - 11 Maliki/Warsh Sajdas (السجدات marked by ۩)
 */

export type MushafMarkerKind =
  | 'hizb'
  | 'rub'
  | 'nisf'
  | 'threeQuarters'
  | 'thumn'
  | 'sajda';

export interface MushafMarkerBadge {
  kind: MushafMarkerKind;
  /** Full readable label for frame header & tooltips */
  label: string;
  /** Concise label for inline Mushaf verse ornaments */
  shortLabel: string;
}

/**
 * Exact global ayah numbers (1..6214 in Warsh numbering) where each of the 240 Hizb quarters starts.
 * Index (hq - 1) corresponds to hizbQuarter = 1..240.
 */
const HIZB_QUARTER_START_GLOBAL_AYAHS: readonly number[] = [
  1, 32, 48, 66, 82, 98, 112, 130, 148, 164, 183, 195, 208, 224, 238, 248, 258,
  269, 278, 289, 307, 325, 343, 366, 383, 405, 425, 445, 463, 478, 498, 505,
  516, 528, 549, 565, 578, 591, 605, 621, 639, 657, 671, 680, 692, 710, 718,
  736, 751, 766, 780, 803, 826, 849, 870, 885, 901, 917, 930, 941, 960, 986,
  1002, 1024, 1043, 1072, 1098, 1112, 1127, 1144, 1167, 1184, 1203, 1223, 1243,
  1257, 1272, 1284, 1299, 1314, 1332, 1350, 1362, 1379, 1394, 1417, 1439, 1461,
  1483, 1501, 1518, 1538, 1560, 1582, 1608, 1631, 1651, 1675, 1699, 1714, 1730,
  1745, 1766, 1783, 1808, 1856, 1907, 1936, 1957, 1977, 1996, 2017, 2035, 2057,
  2084, 2104, 2133, 2161, 2174, 2193, 2218, 2242, 2270, 2308, 2349, 2402, 2429,
  2456, 2483, 2512, 2533, 2568, 2594, 2612, 2629, 2651, 2670, 2708, 2745, 2785,
  2809, 2823, 2839, 2849, 2871, 2895, 2928, 2977, 3038, 3108, 3159, 3180, 3211,
  3237, 3259, 3277, 3299, 3324, 3343, 3361, 3382, 3413, 3434, 3458, 3485, 3508,
  3528, 3545, 3558, 3576, 3587, 3610, 3624, 3646, 3669, 3695, 3727, 3759, 3804,
  3865, 3927, 3984, 4015, 4059, 4081, 4101, 4123, 4143, 4163, 4188, 4214, 4230,
  4252, 4270, 4284, 4307, 4332, 4372, 4422, 4467, 4491, 4510, 4535, 4558, 4581,
  4593, 4606, 4637, 4686, 4737, 4788, 4833, 4879, 4956, 5033, 5069, 5083, 5096,
  5114, 5134, 5155, 5174, 5195, 5207, 5219, 5268, 5319, 5393, 5428, 5473, 5529,
  5586, 5649, 5729, 5805, 5875, 5924, 6001, 6068, 6134,
];

const HQ_BY_GLOBAL_AYAH = new Map<number, number>(
  HIZB_QUARTER_START_GLOBAL_AYAHS.map((globalNum, idx) => [globalNum, idx + 1]),
);

function buildQuarterBadge(hq: number): MushafMarkerBadge {
  const hizb = Math.ceil(hq / 4);
  const qInHizb = ((hq - 1) % 4) + 1;
  if (qInHizb === 1) {
    return {
      kind: 'hizb',
      label: `بداية الحزب ${hizb}`,
      shortLabel: `الحزب ${hizb}`,
    };
  }
  if (qInHizb === 2) {
    return {
      kind: 'rub',
      label: `ربع الحزب ${hizb}`,
      shortLabel: 'ربع الحزب',
    };
  }
  if (qInHizb === 3) {
    return {
      kind: 'nisf',
      label: `نصف الحزب ${hizb}`,
      shortLabel: 'نصف الحزب',
    };
  }
  return {
    kind: 'threeQuarters',
    label: `ثلاثة أرباع الحزب ${hizb}`,
    shortLabel: 'ثلاثة أرباع',
  };
}

/**
 * Returns a quarter/hizb start badge if this global ayah begins a new Hizb quarter (hq = 2..240).
 * Skips hq = 1 (Surah Al-Fatihah 1:1) since the header already identifies Hizb 1.
 */
export function getQuarterStartMarker(globalAyahNumber: number): MushafMarkerBadge | null {
  const hq = HQ_BY_GLOBAL_AYAH.get(globalAyahNumber);
  if (!hq || hq <= 1) return null;
  return buildQuarterBadge(hq);
}

/**
 * Resolves what a `۞` (\u06DE) symbol inside an ayah represents:
 * either a Hizb / Rub / Nisf / Three-Quarters start, or an Eighth (ثمن) inside the current quarter.
 */
export function resolveRubSymbolMarker(
  globalAyahNumber: number,
  hizbQuarter: number,
): MushafMarkerBadge {
  const quarterStart = getQuarterStartMarker(globalAyahNumber);
  if (quarterStart) return quarterStart;

  const hizb = Math.max(1, Math.ceil((hizbQuarter || 1) / 4));
  return {
    kind: 'thumn',
    label: `ثمن الحزب ${hizb}`,
    shortLabel: 'ثمن',
  };
}

export function getSajdaMarker(): MushafMarkerBadge {
  return {
    kind: 'sajda',
    label: 'سجدة تلاوة',
    shortLabel: 'سجدة',
  };
}

export interface MarkerInspectItem {
  globalAyahNumber: number;
  hizbQuarter: number;
  text: string;
}

/**
 * Collects unique, ordered marker badges present on the currently visible Mushaf page or slide
 * so the reader immediately sees if there is a Sajdah, Hizb, Nisf, Rub, or Thumn on screen.
 */
export function collectPageMarkerBadges(items: MarkerInspectItem[]): MushafMarkerBadge[] {
  const out: MushafMarkerBadge[] = [];
  const seen = new Set<string>();

  const pushUnique = (badge: MushafMarkerBadge) => {
    const key = `${badge.kind}:${badge.shortLabel}`;
    if (seen.has(key)) return;
    seen.add(key);
    out.push(badge);
  };

  for (const item of items) {
    const quarterStart = getQuarterStartMarker(item.globalAyahNumber);
    if (quarterStart) {
      pushUnique(quarterStart);
    } else if (item.text.includes('\u06DE')) {
      pushUnique(resolveRubSymbolMarker(item.globalAyahNumber, item.hizbQuarter));
    }

    if (item.text.includes('\u06E9')) {
      pushUnique(getSajdaMarker());
    }
  }

  return out;
}
