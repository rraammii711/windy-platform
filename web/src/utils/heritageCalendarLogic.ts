import type {
  HeritageSeasonInfo,
  HijriDateInfo,
  HijriMethod,
  MoonPhaseId,
  MoonPhaseInfo,
  ShibamiStar,
  StarValidationReport,
} from '../types/weather';

const SYNODIC_MONTH_DAYS = 29.53058867;
const NEW_MOON_EPOCH_MS = Date.UTC(2000, 0, 6, 18, 14, 0); // 2000-01-06 18:14 UTC

export const HIJRI_MONTHS_AR = [
  'محرم',
  'صفر',
  'ربيع الأول',
  'ربيع الآخر',
  'جمادى الأولى',
  'جمادى الآخرة',
  'رجب',
  'شعبان',
  'رمضان',
  'شوال',
  'ذو القعدة',
  'ذو الحجة',
];

export const HIJRI_MONTHS_EN = [
  'Muharram',
  'Safar',
  'Rabi I',
  'Rabi II',
  'Jumada I',
  'Jumada II',
  'Rajab',
  'Shaban',
  'Ramadan',
  'Shawwal',
  'Dhu al-Qadah',
  'Dhu al-Hijjah',
];

export const GREGORIAN_MONTHS_AR = [
  'يناير',
  'فبراير',
  'مارس',
  'أبريل',
  'مايو',
  'يونيو',
  'يوليو',
  'أغسطس',
  'سبتمبر',
  'أكتوبر',
  'نوفمبر',
  'ديسمبر',
];

export const WEEKDAYS_AR = [
  'الأحد',
  'الإثنين',
  'الثلاثاء',
  'الأربعاء',
  'الخميس',
  'الجمعة',
  'السبت',
];

export const WEEKDAYS_SHORT_AR = ['أحد', 'إثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت'];

export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

export function daysInGregorianMonth(year: number, monthIndex0: number): number {
  return new Date(Date.UTC(year, monthIndex0 + 1, 0)).getUTCDate();
}

export function getDayOfYear(date: Date): number {
  const start = Date.UTC(date.getUTCFullYear(), 0, 1);
  const current = Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
  return Math.floor((current - start) / 86400000) + 1;
}

export function mmDdToDayOfYear(mmDd: string, year: number): number {
  const [mmStr, ddStr] = mmDd.split('-');
  const m = Number(mmStr);
  const d = Number(ddStr);
  if (!m || !d || m < 1 || m > 12 || d < 1 || d > 31) return -1;
  const maxD = daysInGregorianMonth(year, m - 1);
  const clampedDay = Math.min(d, maxD);
  const start = Date.UTC(year, 0, 1);
  const target = Date.UTC(year, m - 1, clampedDay);
  return Math.floor((target - start) / 86400000) + 1;
}

export function dayOfYearToIsoDate(year: number, dayOfYear: number): string {
  const dt = new Date(Date.UTC(year, 0, dayOfYear));
  return dt.toISOString().slice(0, 10);
}

export function formatMmDdAr(mmDd: string): string {
  const [mmStr, ddStr] = mmDd.split('-');
  const m = Number(mmStr);
  const d = Number(ddStr);
  const mName = GREGORIAN_MONTHS_AR[m - 1] || mmStr;
  return `${d} ${mName}`;
}

export interface ActiveStarResolution {
  current: ShibamiStar;
  previous: ShibamiStar;
  next: ShibamiStar;
  dayInStar: number;
  daysRemaining: number;
  countdownToNext: number;
  effectiveDurationDays: number;
  yearProgressDeg: number;
}

export function resolveShibamiStarForDate(
  dateInput: Date,
  stars: ShibamiStar[],
): ActiveStarResolution | null {
  if (!stars || stars.length === 0) return null;
  const ordered = [...stars].sort((a, b) => a.orderIndex - b.orderIndex);
  const year = dateInput.getUTCFullYear();
  const doy = getDayOfYear(dateInput);
  const totalYearDays = isLeapYear(year) ? 366 : 365;

  let matchedIdx = -1;
  let matchedStartDoy = 1;
  let matchedEndDoy = 13;

  for (let i = 0; i < ordered.length; i++) {
    const st = ordered[i];
    const sDoy = mmDdToDayOfYear(st.startMmDd, year);
    const eDoy = mmDdToDayOfYear(st.endMmDd, year);
    if (sDoy <= eDoy) {
      if (doy >= sDoy && doy <= eDoy) {
        matchedIdx = i;
        matchedStartDoy = sDoy;
        matchedEndDoy = eDoy;
        break;
      }
    } else {
      // Wraps year boundary
      if (doy >= sDoy || doy <= eDoy) {
        matchedIdx = i;
        matchedStartDoy = sDoy;
        matchedEndDoy = eDoy + totalYearDays;
        break;
      }
    }
  }

  if (matchedIdx === -1) {
    matchedIdx = 0;
    matchedStartDoy = mmDdToDayOfYear(ordered[0].startMmDd, year);
    matchedEndDoy = mmDdToDayOfYear(ordered[0].endMmDd, year);
  }

  const current = ordered[matchedIdx];
  const previous = ordered[(matchedIdx - 1 + ordered.length) % ordered.length];
  const next = ordered[(matchedIdx + 1) % ordered.length];

  const effectiveDoy = doy < matchedStartDoy ? doy + totalYearDays : doy;
  const dayInStar = Math.max(1, effectiveDoy - matchedStartDoy + 1);
  const effectiveDurationDays = Math.max(1, matchedEndDoy - matchedStartDoy + 1);
  const daysRemaining = Math.max(0, effectiveDurationDays - dayInStar);
  const countdownToNext = daysRemaining + 1;
  const yearProgressDeg = Number((((doy - 1) / totalYearDays) * 360).toFixed(2));

  return {
    current,
    previous,
    next,
    dayInStar,
    daysRemaining,
    countdownToNext,
    effectiveDurationDays,
    yearProgressDeg,
  };
}

export function resolveSeasonForStar(
  star: ShibamiStar | null,
  seasons: HeritageSeasonInfo[],
): HeritageSeasonInfo | null {
  if (!star || seasons.length === 0) return seasons[0] ?? null;
  return seasons.find((s) => s.id === star.seasonId) ?? seasons[0];
}

// --- Hijri Conversion Engine (Tabular / Kuwaiti Algorithm + Intl umalqura) ---

function gregorianToTabularHijri(
  gy: number,
  gm: number,
  gd: number,
): {day: number; month: number; year: number} {
  // Fliegel-Van Flandern Julian Day -> Tabular Islamic Calendar
  const a = Math.floor((14 - gm) / 12);
  const y = gy + 4800 - a;
  const m = gm + 12 * a - 3;
  const jd =
    gd +
    Math.floor((153 * m + 2) / 5) +
    365 * y +
    Math.floor(y / 4) -
    Math.floor(y / 100) +
    Math.floor(y / 400) -
    32045;

  let l = jd - 1948440 + 10632;
  const n = Math.floor((l - 1) / 10631);
  l = l - 10631 * n + 354;
  const j =
    Math.floor((10985 - l) / 5316) * Math.floor((50 * l) / 17719) +
    Math.floor(l / 5670) * Math.floor((43 * l) / 15238);
  l =
    l -
    Math.floor((30 - j) / 15) * Math.floor((17719 * j) / 50) -
    Math.floor(j / 16) * Math.floor((15238 * j) / 43) +
    29;
  const month = Math.floor((24 * l) / 709);
  const day = l - Math.floor((709 * month) / 24);
  const year = 30 * n + j - 30;
  return {day, month, year};
}

function getRawHijriParts(
  utcDate: Date,
  method: HijriMethod,
): {day: number; month: number; year: number} {
  const calType = method === 'umalqura' ? 'islamic-umalqura' : 'islamic-civil';
  try {
    const fmt = new Intl.DateTimeFormat(`en-u-ca-${calType}`, {
      timeZone: 'UTC',
      day: 'numeric',
      month: 'numeric',
      year: 'numeric',
    });
    const parts = fmt.formatToParts(utcDate);
    const day = Number(parts.find((p) => p.type === 'day')?.value);
    const month = Number(parts.find((p) => p.type === 'month')?.value);
    const year = Number(parts.find((p) => p.type === 'year')?.value);
    if (day && month && year && month >= 1 && month <= 12) {
      return {day, month, year};
    }
  } catch {
    // Fall back to algorithmic conversion below
  }
  return gregorianToTabularHijri(
    utcDate.getUTCFullYear(),
    utcDate.getUTCMonth() + 1,
    utcDate.getUTCDate(),
  );
}

export function getHijriDate(
  dateInput: Date,
  method: HijriMethod = 'umalqura',
  sightingOffsetDays = 0,
): HijriDateInfo {
  const clampedOffset = Math.max(-2, Math.min(2, Math.round(sightingOffsetDays)));
  // Shifting local calendar reading by +1 day corresponds to looking 1 day ahead in the calendar calculation
  const shiftedUtc = new Date(
    Date.UTC(
      dateInput.getUTCFullYear(),
      dateInput.getUTCMonth(),
      dateInput.getUTCDate() + clampedOffset,
    ),
  );
  const parts = getRawHijriParts(shiftedUtc, method);

  // Determine actual days in this Hijri month by checking forward up to 30 days
  let daysInMonth = parts.day;
  for (let step = 1; step <= 31; step++) {
    const probe = new Date(shiftedUtc.getTime() + step * 86400000);
    const probeParts = getRawHijriParts(probe, method);
    if (probeParts.month === parts.month && probeParts.year === parts.year) {
      daysInMonth = probeParts.day;
    } else {
      break;
    }
  }
  daysInMonth = Math.max(29, Math.min(30, daysInMonth));

  const weekdayIdx = dateInput.getUTCDay();
  const weekdayAr = WEEKDAYS_AR[weekdayIdx];
  const weekdayEn = dateInput.toLocaleDateString('en-US', {weekday: 'long', timeZone: 'UTC'});
  const monthNameAr = HIJRI_MONTHS_AR[parts.month - 1] || '';
  const monthNameEn = HIJRI_MONTHS_EN[parts.month - 1] || '';
  const daysRemainingInMonth = Math.max(0, daysInMonth - parts.day);

  return {
    day: parts.day,
    month: parts.month,
    year: parts.year,
    monthNameAr,
    monthNameEn,
    weekdayAr,
    weekdayEn,
    formattedAr: `${parts.day} ${monthNameAr} ${parts.year} هـ`,
    formattedEn: `${parts.day} ${monthNameEn} ${parts.year} AH`,
    method,
    sightingOffsetDays: clampedOffset,
    daysInMonth,
    daysRemainingInMonth,
  };
}

// --- Lunar Phase & Upcoming Lunar Events Engine ---

export function getMoonPhaseForDate(dateInput: Date): MoonPhaseInfo {
  const noonUtcMs = Date.UTC(
    dateInput.getUTCFullYear(),
    dateInput.getUTCMonth(),
    dateInput.getUTCDate(),
    12,
    0,
    0,
  );
  const daysSinceEpoch = (noonUtcMs - NEW_MOON_EPOCH_MS) / 86400000;
  const lunations = daysSinceEpoch / SYNODIC_MONTH_DAYS;
  const fraction = lunations - Math.floor(lunations);
  const ageDays = Number((fraction * SYNODIC_MONTH_DAYS).toFixed(2));
  const angleRad = fraction * Math.PI * 2;
  const illuminationPct = Math.round(((1 - Math.cos(angleRad)) / 2) * 100);
  const lunarAngleDeg = Math.round(fraction * 360);

  let phaseId: MoonPhaseId;
  let nameAr: string;
  let nameEn: string;

  if (ageDays < 1.2 || ageDays >= SYNODIC_MONTH_DAYS - 1.0) {
    phaseId = 'new_moon';
    nameAr = 'المحاق';
    nameEn = 'New Moon';
  } else if (ageDays < 6.4) {
    phaseId = 'waxing_crescent';
    nameAr = 'هلال أول الشهر';
    nameEn = 'Waxing Crescent';
  } else if (ageDays < 8.4) {
    phaseId = 'first_quarter';
    nameAr = 'التربيع الأول';
    nameEn = 'First Quarter';
  } else if (ageDays < 13.7) {
    phaseId = 'waxing_gibbous';
    nameAr = 'الأحدب المتزايد';
    nameEn = 'Waxing Gibbous';
  } else if (ageDays < 15.8) {
    phaseId = 'full_moon';
    nameAr = 'البدر المكتمل';
    nameEn = 'Full Moon';
  } else if (ageDays < 21.1) {
    phaseId = 'waning_gibbous';
    nameAr = 'الأحدب المتناقص';
    nameEn = 'Waning Gibbous';
  } else if (ageDays < 23.1) {
    phaseId = 'last_quarter';
    nameAr = 'التربيع الثاني';
    nameEn = 'Last Quarter';
  } else {
    phaseId = 'waning_crescent';
    nameAr = 'الهلال الأخير';
    nameEn = 'Waning Crescent';
  }

  const daysUntilTarget = (targetAge: number): number => {
    let diff = targetAge - ageDays;
    if (diff <= 0.25) diff += SYNODIC_MONTH_DAYS;
    return diff;
  };

  const nextCrescentIso = new Date(
    noonUtcMs + daysUntilTarget(1.5) * 86400000,
  )
    .toISOString()
    .slice(0, 10);
  const nextFullIso = new Date(
    noonUtcMs + daysUntilTarget(SYNODIC_MONTH_DAYS / 2) * 86400000,
  )
    .toISOString()
    .slice(0, 10);
  const nextNewIso = new Date(
    noonUtcMs + daysUntilTarget(0) * 86400000,
  )
    .toISOString()
    .slice(0, 10);

  return {
    phaseId,
    nameAr,
    nameEn,
    ageDays,
    illuminationPct,
    lunarAngleDeg,
    nextCrescentIso,
    nextFullIso,
    nextNewIso,
  };
}

// --- Gregorian 12-Month Calendar Grid Builder ---

export interface CalendarDayCell {
  isoDate: string;
  date: Date;
  gregorianDay: number;
  inCurrentMonth: boolean;
  hijri: HijriDateInfo;
  moon: MoonPhaseInfo;
  star: ShibamiStar | null;
  dayInStar: number;
  isStarEntryDay: boolean;
}

export function buildGregorianMonthGrid(
  year: number,
  monthIndex0: number,
  stars: ShibamiStar[],
  hijriMethod: HijriMethod,
  sightingOffsetDays: number,
): CalendarDayCell[] {
  const firstOfMonth = new Date(Date.UTC(year, monthIndex0, 1));
  const totalDays = daysInGregorianMonth(year, monthIndex0);
  const leadingBlanks = firstOfMonth.getUTCDay(); // Sunday = 0

  const cells: CalendarDayCell[] = [];
  const totalSlots = Math.ceil((leadingBlanks + totalDays) / 7) * 7;

  for (let slot = 0; slot < totalSlots; slot++) {
    const dayNum = slot - leadingBlanks + 1;
    const cellDate = new Date(Date.UTC(year, monthIndex0, dayNum));
    const inCurrentMonth = dayNum >= 1 && dayNum <= totalDays;
    const resolved = resolveShibamiStarForDate(cellDate, stars);
    cells.push({
      isoDate: cellDate.toISOString().slice(0, 10),
      date: cellDate,
      gregorianDay: cellDate.getUTCDate(),
      inCurrentMonth,
      hijri: getHijriDate(cellDate, hijriMethod, sightingOffsetDays),
      moon: getMoonPhaseForDate(cellDate),
      star: resolved?.current ?? null,
      dayInStar: resolved?.dayInStar ?? 1,
      isStarEntryDay: resolved?.dayInStar === 1,
    });
  }

  return cells;
}

// --- Independent Hijri Month Grid Builder ---

export interface HijriMonthGridResult {
  hijriYear: number;
  hijriMonth: number;
  monthNameAr: string;
  monthNameEn: string;
  startGregorianIso: string;
  endGregorianIso: string;
  days: CalendarDayCell[];
}

export function buildHijriMonthGridForDate(
  anchorDate: Date,
  stars: ShibamiStar[],
  hijriMethod: HijriMethod,
  sightingOffsetDays: number,
): HijriMonthGridResult {
  const anchorHijri = getHijriDate(anchorDate, hijriMethod, sightingOffsetDays);
  // Walk backward to find day 1 of this Hijri month
  let startDate = new Date(
    Date.UTC(anchorDate.getUTCFullYear(), anchorDate.getUTCMonth(), anchorDate.getUTCDate()),
  );
  for (let i = 0; i < 32; i++) {
    const prev = new Date(startDate.getTime() - 86400000);
    const prevH = getHijriDate(prev, hijriMethod, sightingOffsetDays);
    if (prevH.month === anchorHijri.month && prevH.year === anchorHijri.year) {
      startDate = prev;
    } else {
      break;
    }
  }

  const monthDays: CalendarDayCell[] = [];
  for (let i = 0; i < 30; i++) {
    const cur = new Date(startDate.getTime() + i * 86400000);
    const curH = getHijriDate(cur, hijriMethod, sightingOffsetDays);
    if (curH.month !== anchorHijri.month || curH.year !== anchorHijri.year) break;
    const resolved = resolveShibamiStarForDate(cur, stars);
    monthDays.push({
      isoDate: cur.toISOString().slice(0, 10),
      date: cur,
      gregorianDay: cur.getUTCDate(),
      inCurrentMonth: true,
      hijri: curH,
      moon: getMoonPhaseForDate(cur),
      star: resolved?.current ?? null,
      dayInStar: resolved?.dayInStar ?? 1,
      isStarEntryDay: resolved?.dayInStar === 1,
    });
  }

  return {
    hijriYear: anchorHijri.year,
    hijriMonth: anchorHijri.month,
    monthNameAr: anchorHijri.monthNameAr,
    monthNameEn: anchorHijri.monthNameEn,
    startGregorianIso: monthDays[0]?.isoDate ?? anchorDate.toISOString().slice(0, 10),
    endGregorianIso:
      monthDays[monthDays.length - 1]?.isoDate ?? anchorDate.toISOString().slice(0, 10),
    days: monthDays,
  };
}

// --- Heritage Star Cycle Validation Rules (No gaps, no overlaps, valid sequence) ---

export function validateShibamiStarsCycle(
  stars: ShibamiStar[],
  year = 2026,
): StarValidationReport {
  const errorsAr: string[] = [];
  const warningsAr: string[] = [];

  if (stars.length === 0) {
    return {
      valid: false,
      errorsAr: ['لا توجد نجوم مسجلة في التقويم.'],
      warningsAr: [],
      totalDays: 0,
      unverifiedCount: 0,
    };
  }

  const ordered = [...stars].sort((a, b) => a.orderIndex - b.orderIndex);
  const yearDays = isLeapYear(year) ? 366 : 365;
  const coverage = new Array<number>(yearDays + 1).fill(0);

  let unverifiedCount = 0;
  let totalDays = 0;

  ordered.forEach((st, idx) => {
    if (st.orderIndex !== idx + 1) {
      errorsAr.push(`خلل في تسلسل النجم «${st.nameAr}»: ترتيبه (${st.orderIndex}) والمتوقع (${idx + 1}).`);
    }
    if (st.verificationStatus !== 'verified' || !st.sourceRefAr.trim()) {
      unverifiedCount++;
      warningsAr.push(`النجم «${st.nameAr}» يحمل حالة «بيانات غير معتمدة» لغياب المرجع الموثق.`);
    }

    const sDoy = mmDdToDayOfYear(st.startMmDd, year);
    const eDoy = mmDdToDayOfYear(st.endMmDd, year);
    if (sDoy < 1 || eDoy < 1) {
      errorsAr.push(`صيغة تاريخ غير صالحة للنجم «${st.nameAr}».`);
      return;
    }

    const span = sDoy <= eDoy ? eDoy - sDoy + 1 : yearDays - sDoy + 1 + eDoy;
    totalDays += span;

    if (Math.abs(span - st.durationDays) > 1) {
      errorsAr.push(
        `مدة النجم «${st.nameAr}» (${st.durationDays} يوماً) لا تتطابق مع تاريخي الدخول والخروج (${span} يوماً).`,
      );
    }

    for (let offset = 0; offset < span; offset++) {
      const d = ((sDoy - 1 + offset) % yearDays) + 1;
      coverage[d] += 1;
    }
  });

  const gapDays: number[] = [];
  const overlapDays: number[] = [];
  for (let d = 1; d <= yearDays; d++) {
    if (coverage[d] === 0) gapDays.push(d);
    if (coverage[d] > 1) overlapDays.push(d);
  }

  if (gapDays.length > 0) {
    errorsAr.push(`توجد فجوات زمنية غير مغطاة (${gapDays.length} يوماً، أولها ${dayOfYearToIsoDate(year, gapDays[0])}).`);
  }
  if (overlapDays.length > 0) {
    errorsAr.push(`يوجد تداخل زمني بين النجوم (${overlapDays.length} يوماً، أولها ${dayOfYearToIsoDate(year, overlapDays[0])}).`);
  }

  return {
    valid: errorsAr.length === 0,
    errorsAr,
    warningsAr,
    totalDays,
    unverifiedCount,
  };
}
