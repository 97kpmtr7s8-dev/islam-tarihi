import { useMemo, useState } from "react";
import { ArrowLeftRight, ArrowRight, Calendar } from "lucide-react";

type ConversionDirection = "miladi-to-hijri" | "hijri-to-miladi";

const MILADI_MONTHS = [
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

const HIJRI_MONTHS = [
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

const WEEKDAYS_TR = [
  "Pazartesi",
  "Salı",
  "Çarşamba",
  "Perşembe",
  "Cuma",
  "Cumartesi",
  "Pazar",
] as const;

function isMiladiLeapYear(year: number): boolean {
  if (year < 1582) {
    return year % 4 === 0;
  }
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

function getMiladiMonthDays(year: number, month: number): number {
  if (month === 2) return isMiladiLeapYear(year) ? 29 : 28;
  if ([4, 6, 9, 11].includes(month)) return 30;
  return 31;
}

function isHijriLeapYear(year: number): boolean {
  const mod = ((year % 30) + 30) % 30;
  return [2, 5, 7, 10, 13, 16, 18, 21, 24, 26, 29].includes(mod);
}

function getHijriMonthDays(year: number, month: number): number {
  if (month === 12) return isHijriLeapYear(year) ? 30 : 29;
  return month % 2 === 1 ? 30 : 29;
}

// Historical Julian (< 15 Oct 1582) / Gregorian (>= 15 Oct 1582) to Julian Day Number
function miladiToJdn(year: number, month: number, day: number): number {
  let y = year;
  let m = month;
  if (m <= 2) {
    y -= 1;
    m += 12;
  }
  const isGregorian =
    year > 1582 || (year === 1582 && (month > 10 || (month === 10 && day >= 15)));
  const a = Math.floor(y / 100);
  const b = isGregorian ? 2 - a + Math.floor(a / 4) : 0;
  return (
    Math.floor(365.25 * (y + 4716)) +
    Math.floor(30.6001 * (m + 1)) +
    day +
    b -
    1524
  );
}

function jdnToMiladi(jdn: number): {
  year: number;
  month: number;
  day: number;
  isJulian: boolean;
} {
  const isJulian = jdn < 2299161;
  let a: number;
  if (isJulian) {
    a = jdn;
  } else {
    const alpha = Math.floor((jdn - 1867216.25) / 36524.25);
    a = jdn + 1 + alpha - Math.floor(alpha / 4);
  }
  const b = a + 1524;
  const c = Math.floor((b - 122.1) / 365.25);
  const d = Math.floor(365.25 * c);
  const e = Math.floor((b - d) / 30.6001);
  const day = b - d - Math.floor(30.6001 * e);
  const month = e < 14 ? e - 1 : e - 13;
  const year = month > 2 ? c - 4716 : c - 4715;
  return { year, month, day, isJulian };
}

// Tabular Islamic Calendar (Friday epoch: 1 Muharrem 1 = 16 Temmuz 622 Julian = JDN 1948440)
function hijriToJdn(year: number, month: number, day: number): number {
  return (
    day +
    Math.ceil(29.5 * (month - 1)) +
    (year - 1) * 354 +
    Math.floor((3 + 11 * year) / 30) +
    1948439
  );
}

function jdnToHijri(jdn: number): { year: number; month: number; day: number } {
  let y = Math.floor((30 * (jdn - 1948440) + 10646) / 10631);
  while (jdn < hijriToJdn(y, 1, 1)) y -= 1;
  while (jdn >= hijriToJdn(y + 1, 1, 1)) y += 1;

  let m = Math.min(
    12,
    Math.max(1, Math.ceil((jdn - 29 - hijriToJdn(y, 1, 1)) / 29.5) + 1)
  );
  while (m < 12 && jdn >= hijriToJdn(y, m + 1, 1)) m += 1;
  while (m > 1 && jdn < hijriToJdn(y, m, 1)) m -= 1;

  const d = jdn - hijriToJdn(y, m, 1) + 1;
  return { year: y, month: m, day: d };
}

function getWeekdayFromJdn(jdn: number): string {
  return WEEKDAYS_TR[((jdn % 7) + 7) % 7];
}

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

interface HijriMiladiConverterProps {
  onResearchDate?: (query: string) => void;
}

const HISTORICAL_PRESETS: Array<{
  label: string;
  direction: ConversionDirection;
  day: number;
  month: number;
  year: number;
}> = [
  { label: "Hicret (622)", direction: "miladi-to-hijri", day: 16, month: 7, year: 622 },
  { label: "Malazgirt (1071)", direction: "miladi-to-hijri", day: 26, month: 8, year: 1071 },
  { label: "Fetih (1453)", direction: "miladi-to-hijri", day: 29, month: 5, year: 1453 },
];

export function HijriMiladiConverter({ onResearchDate }: HijriMiladiConverterProps) {
  const [direction, setDirection] = useState<ConversionDirection>("miladi-to-hijri");
  const [day, setDay] = useState<number>(29);
  const [month, setMonth] = useState<number>(5);
  const [yearInput, setYearInput] = useState<string>("1453");

  const parsedYear = useMemo(() => {
    const num = Number.parseInt(yearInput, 10);
    if (!Number.isFinite(num)) return null;
    if (direction === "miladi-to-hijri") {
      if (num < 1 || num > 2600) return null;
      return num;
    }
    if (num < 1 || num > 2000) return null;
    return num;
  }, [yearInput, direction]);

  const maxDay = useMemo(() => {
    const safeYear = parsedYear ?? (direction === "miladi-to-hijri" ? 1453 : 857);
    return direction === "miladi-to-hijri"
      ? getMiladiMonthDays(safeYear, month)
      : getHijriMonthDays(safeYear, month);
  }, [direction, month, parsedYear]);

  const clampedDay = Math.min(day, maxDay);

  const result = useMemo(() => {
    if (parsedYear === null) return null;

    if (direction === "miladi-to-hijri") {
      const jdn = miladiToJdn(parsedYear, month, clampedDay);
      const hijri = jdnToHijri(jdn);
      const weekday = getWeekdayFromJdn(jdn);
      const isBeforeHijra = hijri.year <= 0;
      const hijriYearLabel = isBeforeHijra ? `H. Ö. ${1 - hijri.year}` : `H. ${hijri.year}`;
      const formattedMain = `${hijri.day} ${HIJRI_MONTHS[hijri.month - 1]} ${hijriYearLabel}`;
      const numericCode = isBeforeHijra
        ? `H. Ö. ${1 - hijri.year} · ${pad2(hijri.day)}.${pad2(hijri.month)}`
        : `H. ${pad2(hijri.day)}.${pad2(hijri.month)}.${hijri.year}`;
      const sourceNote =
        parsedYear < 1582 ||
        (parsedYear === 1582 && (month < 10 || (month === 10 && clampedDay < 15)))
          ? "Jülyen takvimi esas alındı"
          : "Gregoryen takvimi esas alındı";

      return {
        formattedMain,
        weekday,
        numericCode,
        sourceNote,
        researchYearLabel: `${hijriYearLabel} / M. ${parsedYear}`,
        targetDay: hijri.day,
        targetMonth: hijri.month,
        targetYear: hijri.year > 0 ? hijri.year : 1,
      };
    }

    const jdn = hijriToJdn(parsedYear, month, clampedDay);
    const miladi = jdnToMiladi(jdn);
    const weekday = getWeekdayFromJdn(jdn);
    const formattedMain = `${miladi.day} ${MILADI_MONTHS[miladi.month - 1]} ${miladi.year}`;
    const numericCode = `M. ${pad2(miladi.day)}.${pad2(miladi.month)}.${miladi.year}`;
    const sourceNote = miladi.isJulian
      ? "Jülyen (1582 öncesi tarihî Milâdî)"
      : "Gregoryen Milâdî takvim";

    return {
      formattedMain,
      weekday,
      numericCode,
      sourceNote,
      researchYearLabel: `H. ${parsedYear} / M. ${miladi.year}`,
      targetDay: miladi.day,
      targetMonth: miladi.month,
      targetYear: miladi.year,
    };
  }, [direction, parsedYear, month, clampedDay]);

  const handleSwapDirection = () => {
    const nextDirection: ConversionDirection =
      direction === "miladi-to-hijri" ? "hijri-to-miladi" : "miladi-to-hijri";
    if (result) {
      setDay(result.targetDay);
      setMonth(result.targetMonth);
      setYearInput(String(result.targetYear));
    }
    setDirection(nextDirection);
  };

  const handleSetToday = () => {
    const now = new Date();
    setDirection("miladi-to-hijri");
    setDay(now.getDate());
    setMonth(now.getMonth() + 1);
    setYearInput(String(now.getFullYear()));
  };

  const monthNames = direction === "miladi-to-hijri" ? MILADI_MONTHS : HIJRI_MONTHS;

  return (
    <div className="mt-8 bg-white border border-stone-200/90 p-4 sm:p-5">
      {/* Compact Header Row */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3.5 border-b border-stone-200/80">
        <div className="flex items-center gap-2">
          <Calendar className="w-3.5 h-3.5 text-[#9A6324] shrink-0" aria-hidden="true" />
          <h2 className="font-mono text-xs uppercase tracking-wider text-[#1A1918] font-semibold">
            Hicrî ↔ Milâdî Tarih Çevirici
          </h2>
          <span className="hidden sm:inline text-xs text-stone-400">·</span>
          <span className="hidden sm:inline text-xs text-stone-500">
            Tarihî ve güncel takvim dönüştürme aracı
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {HISTORICAL_PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => {
                setDirection(preset.direction);
                setDay(preset.day);
                setMonth(preset.month);
                setYearInput(String(preset.year));
              }}
              className="px-2 py-1 text-[11px] font-mono text-stone-600 bg-[#F3F1EC] hover:bg-stone-200/80 hover:text-[#1A1918] transition-colors cursor-pointer tabular-nums"
            >
              {preset.label}
            </button>
          ))}
          <button
            type="button"
            onClick={handleSetToday}
            className="px-2 py-1 text-[11px] font-mono text-[#1B3B6F] bg-[#F3F5F9] border border-[#1B3B6F]/20 hover:border-[#1B3B6F] transition-colors cursor-pointer"
          >
            Bugün
          </button>
        </div>
      </div>

      {/* Main Converter Body */}
      <div className="mt-4 grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
        {/* Direction + Input Controls */}
        <div className="lg:col-span-7 flex flex-col sm:flex-row sm:items-end gap-3">
          {/* Mode Switch */}
          <div className="shrink-0">
            <span className="block font-mono text-[10px] uppercase tracking-wider text-stone-500 mb-1.5">
              Dönüşüm Yönü
            </span>
            <div className="inline-flex border border-stone-300 bg-[#FAF9F6]">
              <button
                type="button"
                aria-pressed={direction === "miladi-to-hijri"}
                onClick={() => {
                  if (direction !== "miladi-to-hijri") handleSwapDirection();
                }}
                className={`px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  direction === "miladi-to-hijri"
                    ? "bg-[#1B3B6F] text-white"
                    : "text-stone-600 hover:text-[#1A1918]"
                }`}
              >
                Milâdî → Hicrî
              </button>
              <button
                type="button"
                aria-pressed={direction === "hijri-to-miladi"}
                onClick={() => {
                  if (direction !== "hijri-to-miladi") handleSwapDirection();
                }}
                className={`px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  direction === "hijri-to-miladi"
                    ? "bg-[#1B3B6F] text-white"
                    : "text-stone-600 hover:text-[#1A1918]"
                }`}
              >
                Hicrî → Milâdî
              </button>
            </div>
          </div>

          {/* Day / Month / Year Inputs */}
          <div className="flex-1 grid grid-cols-12 gap-2">
            <div className="col-span-3">
              <label
                htmlFor="converter-day"
                className="block font-mono text-[10px] uppercase tracking-wider text-stone-500 mb-1.5"
              >
                Gün
              </label>
              <select
                id="converter-day"
                value={clampedDay}
                onChange={(e) => setDay(Number(e.target.value))}
                className="w-full bg-[#FAF9F6] border border-stone-300 px-2 py-1.5 text-xs font-mono text-[#1A1918] focus:border-[#1B3B6F] cursor-pointer tabular-nums"
              >
                {Array.from({ length: maxDay }, (_, i) => i + 1).map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>

            <div className="col-span-5">
              <label
                htmlFor="converter-month"
                className="block font-mono text-[10px] uppercase tracking-wider text-stone-500 mb-1.5"
              >
                {direction === "miladi-to-hijri" ? "Milâdî Ay" : "Hicrî Ay"}
              </label>
              <select
                id="converter-month"
                value={month}
                onChange={(e) => setMonth(Number(e.target.value))}
                className="w-full bg-[#FAF9F6] border border-stone-300 px-2 py-1.5 text-xs text-[#1A1918] focus:border-[#1B3B6F] cursor-pointer"
              >
                {monthNames.map((name, idx) => (
                  <option key={name} value={idx + 1}>
                    {idx + 1}. {name}
                  </option>
                ))}
              </select>
            </div>

            <div className="col-span-4">
              <label
                htmlFor="converter-year"
                className="block font-mono text-[10px] uppercase tracking-wider text-stone-500 mb-1.5"
              >
                {direction === "miladi-to-hijri" ? "Milâdî Yıl" : "Hicrî Yıl"}
              </label>
              <input
                id="converter-year"
                type="number"
                inputMode="numeric"
                min={1}
                max={direction === "miladi-to-hijri" ? 2600 : 2000}
                value={yearInput}
                onChange={(e) => setYearInput(e.target.value)}
                placeholder={direction === "miladi-to-hijri" ? "1453" : "857"}
                className="w-full bg-[#FAF9F6] border border-stone-300 px-2.5 py-1.5 text-xs font-mono text-[#1A1918] focus:border-[#1B3B6F] tabular-nums"
              />
            </div>
          </div>

          <button
            type="button"
            onClick={handleSwapDirection}
            title="Tarihleri tersine çevir"
            aria-label="Dönüşüm yönünü tersine çevir"
            className="p-2 border border-stone-300 bg-[#FAF9F6] text-stone-600 hover:border-[#1B3B6F] hover:text-[#1B3B6F] transition-colors cursor-pointer self-start sm:self-end shrink-0"
          >
            <ArrowLeftRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Conversion Result Readout */}
        <div className="lg:col-span-5 bg-[#FAF9F6] border border-stone-200 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          {result ? (
            <>
              <div className="min-w-0">
                <p className="font-mono text-[10px] uppercase tracking-wider text-stone-500">
                  {direction === "miladi-to-hijri" ? "Hicrî Karşılığı" : "Milâdî Karşılığı"} ·{" "}
                  {result.weekday}
                </p>
                <p className="font-serif text-xl sm:text-[22px] font-semibold text-[#1B3B6F] leading-snug tabular-nums mt-0.5">
                  {result.formattedMain}
                </p>
                <p className="font-mono text-[10.5px] text-stone-500 tabular-nums mt-0.5">
                  {result.numericCode} · {result.sourceNote}
                </p>
              </div>
              {onResearchDate && (
                <button
                  type="button"
                  onClick={() =>
                    onResearchDate(
                      `${result.researchYearLabel} yılında İslam dünyasında meydana gelen başlıca siyasi, ilmî ve kültürel gelişmeleri klasik kaynaklar ışığında özetle.`
                    )
                  }
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#1B3B6F] hover:underline underline-offset-2 whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-center"
                >
                  <span>Bu Yılı Araştır</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </>
          ) : (
            <p className="text-xs text-stone-500">
              Geçerli bir yıl girin (
              {direction === "miladi-to-hijri" ? "M. 1 – 2600" : "H. 1 – 2000"}).
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
