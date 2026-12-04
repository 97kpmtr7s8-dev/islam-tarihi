export const HIJRI_MONTHS_TR = [
  "Muharrem",
  "Safer",
  "Rebîülevvel",
  "Rebîülâhir",
  "Cemâziyelevvel",
  "Cemâziyelâhir",
  "Recep",
  "Şaban",
  "Ramazan",
  "Şevval",
  "Zilkade",
  "Zilhicce",
] as const;

export const GREGORIAN_MONTHS_TR = [
  "Ocak",
  "Şubat",
  "Mart",
  "Nisan",
  "Mayıs",
  "Haziran",
  "Temmuz",
  "Ağustos",
  "Eylül",
  "Ekim",
  "Kasım",
  "Aralık",
] as const;

export interface CalendarDate {
  year: number;
  month: number; // 1-12
  day: number; // 1-31
}

/**
 * Astronomical / Tabular Islamic (Kuwaiti) algorithm via Julian Day Number.
 * Handles historical dates across the entire Islamic era (M. 622+).
 */
export function gregorianToJulianDay(year: number, month: number, day: number): number {
  let y = year;
  let m = month;
  if (m <= 2) {
    y -= 1;
    m += 12;
  }
  const isJulian = year < 1582 || (year === 1582 && (month < 10 || (month === 10 && day < 15)));
  const a = Math.floor(y / 100);
  const b = isJulian ? 0 : 2 - a + Math.floor(a / 4);
  return (
    Math.floor(365.25 * (y + 4716)) +
    Math.floor(30.6001 * (m + 1)) +
    day +
    b -
    1524
  );
}

export function julianDayToGregorian(jd: number): CalendarDate {
  let a: number;
  if (jd >= 2299161) {
    const alpha = Math.floor((jd - 1867216.25) / 36524.25);
    a = jd + 1 + alpha - Math.floor(alpha / 4);
  } else {
    a = jd;
  }
  const b = a + 1524;
  const c = Math.floor((b - 122.1) / 365.25);
  const d = Math.floor(365.25 * c);
  const e = Math.floor((b - d) / 30.6001);

  const day = b - d - Math.floor(30.6001 * e);
  const month = e < 14 ? e - 1 : e - 13;
  const year = month > 2 ? c - 4716 : c - 4715;

  return { year, month, day };
}

export function hijriToJulianDay(year: number, month: number, day: number): number {
  return (
    day +
    Math.ceil(29.5 * (month - 1)) +
    (year - 1) * 354 +
    Math.floor((3 + 11 * year) / 30) +
    1948439
  );
}

export function julianDayToHijri(jd: number): CalendarDate {
  const l0 = jd - 1948440 + 10632;
  const n = Math.floor((l0 - 1) / 10631);
  const l1 = l0 - 10631 * n + 354;
  const j =
    Math.floor((10985 - l1) / 5316) * Math.floor((50 * l1) / 17719) +
    Math.floor(l1 / 5670) * Math.floor((43 * l1) / 15238);
  const l2 =
    l1 -
    Math.floor((30 - j) / 15) * Math.floor((17719 * j) / 50) -
    Math.floor(j / 16) * Math.floor((15238 * j) / 43) +
    29;
  const month = Math.floor((24 * l2) / 709);
  const day = l2 - Math.floor((709 * month) / 24);
  const year = 30 * n + j - 30;

  return { year, month, day };
}

export function convertGregorianToHijri(year: number, month = 1, day = 1): CalendarDate {
  const jd = gregorianToJulianDay(year, month, day);
  return julianDayToHijri(jd);
}

export function convertHijriToGregorian(year: number, month = 1, day = 1): CalendarDate {
  const jd = hijriToJulianDay(year, month, day);
  return julianDayToGregorian(jd);
}

export function getHijriYearSpanInMiladi(hijriYear: number): {
  start: CalendarDate;
  end: CalendarDate;
} {
  return {
    start: convertHijriToGregorian(hijriYear, 1, 1),
    end: convertHijriToGregorian(hijriYear, 12, 29),
  };
}

export function getMiladiYearSpanInHijri(miladiYear: number): {
  start: CalendarDate;
  end: CalendarDate;
} {
  return {
    start: convertGregorianToHijri(miladiYear, 1, 1),
    end: convertGregorianToHijri(miladiYear, 12, 31),
  };
}

export function formatHijriDateTr(d: CalendarDate): string {
  const monthName = HIJRI_MONTHS_TR[Math.max(0, Math.min(11, d.month - 1))];
  return `${d.day} ${monthName} ${d.year}`;
}

export function formatGregorianDateTr(d: CalendarDate): string {
  const monthName = GREGORIAN_MONTHS_TR[Math.max(0, Math.min(11, d.month - 1))];
  return `${d.day} ${monthName} ${d.year}`;
}
