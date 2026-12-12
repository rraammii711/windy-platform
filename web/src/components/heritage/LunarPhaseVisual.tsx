import React, {useEffect, useMemo, useState} from 'react';
import {Calendar, Moon, Pause, Play, RotateCcw} from 'lucide-react';
import type {HijriMethod, MoonPhaseInfo, ShibamiStar} from '../../types/weather';
import {
  buildHijriMonthGridForDate,
  getHijriDate,
  getMoonPhaseForDate,
  GREGORIAN_MONTHS_AR,
} from '../../utils/heritageCalendarLogic';

interface MoonDiscSvgProps {
  ageDays: number;
  size?: number;
  className?: string;
}

export const MoonDiscSvg: React.FC<MoonDiscSvgProps> = ({
  ageDays,
  size = 64,
  className = '',
}) => {
  const synodic = 29.53058867;
  const phase = ((ageDays % synodic) + synodic) % synodic / synodic; // 0..1
  const r = 42;
  const cx = 50;
  const cy = 50;

  // Build lit path on dark lunar sphere
  // phase 0 = new, 0.25 = first quarter (right half lit), 0.5 = full, 0.75 = last quarter (left half lit)
  const litPath = useMemo(() => {
    if (phase <= 0.015 || phase >= 0.985) {
      return '';
    }
    if (Math.abs(phase - 0.5) < 0.015) {
      return `M ${cx} ${cy - r} A ${r} ${r} 0 1 1 ${cx} ${cy + r} A ${r} ${r} 0 1 1 ${cx} ${cy - r} Z`;
    }
    const rx = Math.abs(Math.cos(phase * 2 * Math.PI)) * r;
    const isWaxing = phase < 0.5;
    // Outer limb sweep: right half if waxing, left half if waning
    const outerSweep = isWaxing ? 1 : 0;
    // Inner terminator ellipse sweep: flips at quarter phases
    let innerSweep: number;
    if (isWaxing) {
      innerSweep = phase < 0.25 ? 0 : 1;
    } else {
      innerSweep = phase < 0.75 ? 0 : 1;
    }
    return `M ${cx} ${cy - r} A ${r} ${r} 0 0 ${outerSweep} ${cx} ${cy + r} A ${rx.toFixed(2)} ${r} 0 0 ${innerSweep} ${cx} ${cy - r} Z`;
  }, [phase]);

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      className={className}
      role="img"
      aria-label={`طور القمر بعمر ${ageDays.toFixed(1)} يوماً`}
    >
      <defs>
        <radialGradient id="moonDarkGrad" cx="40%" cy="35%" r="65%">
          <stop offset="0%" stopColor="#263B52" />
          <stop offset="100%" stopColor="#101C2A" />
        </radialGradient>
        <radialGradient id="moonLitGrad" cx="38%" cy="32%" r="70%">
          <stop offset="0%" stopColor="#FFF7E2" />
          <stop offset="60%" stopColor="#E6CFA3" />
          <stop offset="100%" stopColor="#C5A46D" />
        </radialGradient>
      </defs>
      {/* Brass outer ring */}
      <circle cx="50" cy="50" r="46" fill="none" stroke="#C5A46D" strokeOpacity="0.45" strokeWidth="1.2" />
      {/* Dark lunar disc */}
      <circle cx="50" cy="50" r={r} fill="url(#moonDarkGrad)" stroke="#A87945" strokeOpacity="0.4" strokeWidth="1" />
      {/* Subtle lunar maria */}
      <circle cx="38" cy="40" r="8" fill="#182A3D" opacity="0.45" />
      <circle cx="58" cy="56" r="10" fill="#182A3D" opacity="0.35" />
      {/* Illuminated limb */}
      {litPath && <path d={litPath} fill="url(#moonLitGrad)" />}
    </svg>
  );
};

function formatIsoShortAr(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return iso;
  return `${d} ${GREGORIAN_MONTHS_AR[m - 1] || m} ${y}`;
}

interface MoonAndNightsViewProps {
  selectedDate: Date;
  hijriMethod: HijriMethod;
  sightingOffsetDays: number;
  stars: ShibamiStar[];
  onSelectDate?: (d: Date) => void;
}

export const MoonAndNightsView: React.FC<MoonAndNightsViewProps> = ({
  selectedDate,
  hijriMethod,
  sightingOffsetDays,
  stars,
  onSelectDate,
}) => {
  const currentMoon: MoonPhaseInfo = useMemo(
    () => getMoonPhaseForDate(selectedDate),
    [selectedDate],
  );
  const currentHijri = useMemo(
    () => getHijriDate(selectedDate, hijriMethod, sightingOffsetDays),
    [selectedDate, hijriMethod, sightingOffsetDays],
  );

  // Scrubber state for interactive phase exploration
  const [scrubberAge, setScrubberAge] = useState<number>(currentMoon.ageDays);
  const [autoPlay, setAutoPlay] = useState(false);

  useEffect(() => {
    setScrubberAge(currentMoon.ageDays);
  }, [currentMoon.ageDays]);

  useEffect(() => {
    if (!autoPlay) return;
    const timer = window.setInterval(() => {
      setScrubberAge((prev) => {
        const next = prev + 0.45;
        return next >= 29.53 ? 0 : Number(next.toFixed(2));
      });
    }, 120);
    return () => window.clearInterval(timer);
  }, [autoPlay]);

  const scrubberInfo = useMemo(() => {
    const synodic = 29.53058867;
    const frac = (scrubberAge % synodic) / synodic;
    const illum = Math.round(((1 - Math.cos(frac * Math.PI * 2)) / 2) * 100);
    let labelAr = 'المحاق';
    if (scrubberAge >= 1.2 && scrubberAge < 6.4) labelAr = 'هلال أول الشهر';
    else if (scrubberAge >= 6.4 && scrubberAge < 8.4) labelAr = 'التربيع الأول';
    else if (scrubberAge >= 8.4 && scrubberAge < 13.7) labelAr = 'الأحدب المتزايد';
    else if (scrubberAge >= 13.7 && scrubberAge < 15.8) labelAr = 'البدر المكتمل';
    else if (scrubberAge >= 15.8 && scrubberAge < 21.1) labelAr = 'الأحدب المتناقص';
    else if (scrubberAge >= 21.1 && scrubberAge < 23.1) labelAr = 'التربيع الثاني';
    else if (scrubberAge >= 23.1 && scrubberAge < 28.5) labelAr = 'الهلال الأخير';
    return {illum, labelAr};
  }, [scrubberAge]);

  const hijriMonthGrid = useMemo(
    () => buildHijriMonthGridForDate(selectedDate, stars, hijriMethod, sightingOffsetDays),
    [selectedDate, stars, hijriMethod, sightingOffsetDays],
  );

  const nextCrescentHijri = useMemo(
    () => getHijriDate(new Date(`${currentMoon.nextCrescentIso}T12:00:00Z`), hijriMethod, sightingOffsetDays),
    [currentMoon.nextCrescentIso, hijriMethod, sightingOffsetDays],
  );
  const nextFullHijri = useMemo(
    () => getHijriDate(new Date(`${currentMoon.nextFullIso}T12:00:00Z`), hijriMethod, sightingOffsetDays),
    [currentMoon.nextFullIso, hijriMethod, sightingOffsetDays],
  );
  const nextNewHijri = useMemo(
    () => getHijriDate(new Date(`${currentMoon.nextNewIso}T12:00:00Z`), hijriMethod, sightingOffsetDays),
    [currentMoon.nextNewIso, hijriMethod, sightingOffsetDays],
  );

  return (
    <div className="space-y-6">
      {/* Top Hero Card: Live Moon + Upcoming Key Phases */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 rounded-3xl bg-[#152435] text-[#F0E5CD] border border-[#C5A46D]/30 p-6 shadow-md flex flex-col justify-between gap-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-wide text-[#C5A46D]">
                <Moon className="w-3.5 h-3.5" />
                رصد القمر والليالي
              </span>
              <h2 className="font-heritage text-2xl sm:text-3xl font-bold mt-1 text-[#F0E5CD]">
                {currentMoon.nameAr}
              </h2>
              <p className="text-xs text-[#D6BD94] mt-1">
                {currentHijri.formattedAr} · متبقي على نهاية الشهر {currentHijri.daysRemainingInMonth} يوماً
              </p>
            </div>
            <MoonDiscSvg ageDays={currentMoon.ageDays} size={88} className="shrink-0" />
          </div>

          <div className="grid grid-cols-3 gap-3 pt-4 border-t border-[#C5A46D]/20 text-center">
            <div className="rounded-2xl bg-white/5 border border-[#C5A46D]/15 p-3">
              <div className="text-[11px] text-[#D6BD94]">عمر القمر</div>
              <div className="text-base font-extrabold tabular-nums text-[#F0E5CD] mt-0.5">
                {currentMoon.ageDays} يوم
              </div>
            </div>
            <div className="rounded-2xl bg-white/5 border border-[#C5A46D]/15 p-3">
              <div className="text-[11px] text-[#D6BD94]">نسبة الإضاءة</div>
              <div className="text-base font-extrabold tabular-nums text-[#C5A46D] mt-0.5">
                {currentMoon.illuminationPct}%
              </div>
            </div>
            <div className="rounded-2xl bg-white/5 border border-[#C5A46D]/15 p-3">
              <div className="text-[11px] text-[#D6BD94]">الزاوية القمرية</div>
              <div className="text-base font-extrabold tabular-nums text-[#F0E5CD] mt-0.5">
                {currentMoon.lunarAngleDeg}°
              </div>
            </div>
          </div>
        </div>

        {/* Interactive Lunar Cycle Scrubber & Upcoming Events */}
        <div className="lg:col-span-7 rounded-3xl bg-[#FAF4E6] dark:bg-[#182738] border border-[#795238]/20 dark:border-[#C5A46D]/25 p-6 shadow-sm flex flex-col justify-between gap-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-heritage text-xl font-bold text-[#34251B] dark:text-[#F0E5CD]">
                محاكي مراحل القمر على مدار الشهر القمري
              </h3>
              <p className="text-xs text-[#795238] dark:text-[#D6BD94] mt-0.5">
                حرّك المؤشر لاستكشاف انتقال القمر من المحاق إلى الهلال فالبدر
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setAutoPlay((v) => !v)}
                className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl bg-[#795238] hover:bg-[#5E3E29] text-[#F0E5CD] px-3.5 py-1.5 text-xs font-bold transition-colors"
              >
                {autoPlay ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                <span>{autoPlay ? 'إيقاف الحركة' : 'تشغيل الدورة'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setAutoPlay(false);
                  setScrubberAge(currentMoon.ageDays);
                }}
                className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl border border-[#795238]/30 dark:border-[#C5A46D]/30 px-3 py-1.5 text-xs font-bold text-[#34251B] dark:text-[#F0E5CD] hover:bg-[#D6BD94]/30 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>لليوم</span>
              </button>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-5 rounded-2xl bg-[#152435] text-[#F0E5CD] p-4 border border-[#C5A46D]/25">
            <MoonDiscSvg ageDays={scrubberAge} size={74} className="shrink-0" />
            <div className="flex-1 w-full space-y-2.5">
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="text-[#C5A46D]">{scrubberInfo.labelAr}</span>
                <span className="tabular-nums text-[#D6BD94]">
                  عمر {scrubberAge.toFixed(1)} يوم · إضاءة {scrubberInfo.illum}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={29.5}
                step={0.1}
                value={scrubberAge}
                onChange={(e) => {
                  setAutoPlay(false);
                  setScrubberAge(Number(e.target.value));
                }}
                aria-label="شريط مراحل القمر"
                className="w-full accent-[#C5A46D] cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-[#D6BD94]/80">
                <span>المحاق (0)</span>
                <span>التربيع الأول (7)</span>
                <span>البدر (15)</span>
                <span>التربيع الثاني (22)</span>
                <span>المحاق (29.5)</span>
              </div>
            </div>
          </div>

          {/* Upcoming Crescent / Full / New Moon Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="rounded-2xl border border-[#795238]/20 dark:border-[#C5A46D]/25 bg-[#F0E5CD]/55 dark:bg-[#152435]/70 p-3.5">
              <div className="text-[11px] font-bold text-[#A87945] dark:text-[#C5A46D]">الهلال القادم</div>
              <div className="text-sm font-extrabold text-[#34251B] dark:text-[#F0E5CD] mt-1 tabular-nums">
                {formatIsoShortAr(currentMoon.nextCrescentIso)}
              </div>
              <div className="text-[11px] text-[#795238] dark:text-[#D6BD94] mt-0.5">
                {nextCrescentHijri.formattedAr}
              </div>
            </div>

            <div className="rounded-2xl border border-[#795238]/20 dark:border-[#C5A46D]/25 bg-[#F0E5CD]/55 dark:bg-[#152435]/70 p-3.5">
              <div className="text-[11px] font-bold text-[#A87945] dark:text-[#C5A46D]">البدر المكتمل القادم</div>
              <div className="text-sm font-extrabold text-[#34251B] dark:text-[#F0E5CD] mt-1 tabular-nums">
                {formatIsoShortAr(currentMoon.nextFullIso)}
              </div>
              <div className="text-[11px] text-[#795238] dark:text-[#D6BD94] mt-0.5">
                {nextFullHijri.formattedAr}
              </div>
            </div>

            <div className="rounded-2xl border border-[#795238]/20 dark:border-[#C5A46D]/25 bg-[#F0E5CD]/55 dark:bg-[#152435]/70 p-3.5">
              <div className="text-[11px] font-bold text-[#A87945] dark:text-[#C5A46D]">المحاق القادم</div>
              <div className="text-sm font-extrabold text-[#34251B] dark:text-[#F0E5CD] mt-1 tabular-nums">
                {formatIsoShortAr(currentMoon.nextNewIso)}
              </div>
              <div className="text-[11px] text-[#795238] dark:text-[#D6BD94] mt-0.5">
                {nextNewHijri.formattedAr}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Full Lunar Month Strip synced with Hijri & Shibami Star */}
      <div className="rounded-3xl bg-[#FAF4E6] dark:bg-[#182738] border border-[#795238]/20 dark:border-[#C5A46D]/25 p-5 sm:p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-heritage text-xl font-bold text-[#34251B] dark:text-[#F0E5CD] flex items-center gap-2">
              <Calendar className="w-5 h-5 text-[#A87945]" />
              <span>
                أيام شهر {hijriMonthGrid.monthNameAr} {hijriMonthGrid.hijriYear} هـ ومنازل القمر
              </span>
            </h3>
            <p className="text-xs text-[#795238] dark:text-[#D6BD94] mt-0.5">
              من {formatIsoShortAr(hijriMonthGrid.startGregorianIso)} إلى{' '}
              {formatIsoShortAr(hijriMonthGrid.endGregorianIso)} ({hijriMonthGrid.days.length} يوماً)
            </p>
          </div>
        </div>

        <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-6 lg:grid-cols-10 gap-2.5">
          {hijriMonthGrid.days.map((cell) => {
            const isSelected = cell.isoDate === selectedDate.toISOString().slice(0, 10);
            return (
              <button
                key={cell.isoDate}
                type="button"
                onClick={() => onSelectDate?.(cell.date)}
                className={`rounded-2xl p-2.5 text-center border transition-all flex flex-col items-center gap-1 ${
                  isSelected
                    ? 'bg-[#152435] text-[#F0E5CD] border-[#C5A46D] shadow-sm'
                    : 'bg-[#F0E5CD]/50 dark:bg-[#152435]/60 text-[#34251B] dark:text-[#F0E5CD] border-[#795238]/15 dark:border-[#C5A46D]/20 hover:border-[#A87945]'
                }`}
              >
                <div className="text-xs font-extrabold tabular-nums">{cell.hijri.day} هـ</div>
                <MoonDiscSvg ageDays={cell.moon.ageDays} size={30} />
                <div className="text-[10px] font-bold tabular-nums opacity-85">
                  {cell.moon.illuminationPct}%
                </div>
                <div className="text-[10px] text-[#795238] dark:text-[#D6BD94] truncate max-w-full">
                  {cell.star?.nameAr}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
