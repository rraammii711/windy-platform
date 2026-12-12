import React, {useEffect, useMemo, useState} from 'react';
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  CloudSun,
  Compass,
  Info,
  Moon,
  Sparkles,
  Sprout,
} from 'lucide-react';
import type {
  HeritageSeasonInfo,
  HijriMethod,
  ShibamiStar,
  WeatherBundle,
} from '../../types/weather';
import {
  buildGregorianMonthGrid,
  buildHijriMonthGridForDate,
  formatMmDdAr,
  getHijriDate,
  getMoonPhaseForDate,
  GREGORIAN_MONTHS_AR,
  resolveSeasonForStar,
  resolveShibamiStarForDate,
  WEEKDAYS_SHORT_AR,
  type CalendarDayCell,
} from '../../utils/heritageCalendarLogic';
import {MoonDiscSvg} from './LunarPhaseVisual';

interface HistoryWeatherResponse {
  available: boolean;
  kind?: 'historical' | 'forecast';
  date: string;
  highC?: number;
  lowC?: number;
  precipMm?: number;
  windMaxKmh?: number;
  sourceAr?: string;
  reasonAr?: string;
}

interface DualCalendarViewProps {
  stars: ShibamiStar[];
  seasons: HeritageSeasonInfo[];
  selectedYear: number;
  onYearChange: (year: number) => void;
  selectedDate: Date;
  onSelectDate: (d: Date) => void;
  hijriMethod: HijriMethod;
  onChangeHijriMethod: (m: HijriMethod) => void;
  sightingOffsetDays: number;
  onChangeSightingOffset: (offset: number) => void;
  onOpenStarDetail: (star: ShibamiStar) => void;
  liveWeather: WeatherBundle | null;
}

export const DualCalendarView: React.FC<DualCalendarViewProps> = ({
  stars,
  seasons,
  selectedYear,
  onYearChange,
  selectedDate,
  onSelectDate,
  hijriMethod,
  onChangeHijriMethod,
  sightingOffsetDays,
  onChangeSightingOffset,
  onOpenStarDetail,
  liveWeather,
}) => {
  const [calMode, setCalMode] = useState<'dual' | 'gregorian' | 'hijri'>('dual');
  const [viewMonth0, setViewMonth0] = useState<number>(selectedDate.getUTCMonth());

  // Sync viewed month when user changes year or jumps to today
  useEffect(() => {
    setViewMonth0(selectedDate.getUTCMonth());
  }, [selectedDate]);

  const gregorianGrid = useMemo(
    () =>
      buildGregorianMonthGrid(
        selectedYear,
        viewMonth0,
        stars,
        hijriMethod,
        sightingOffsetDays,
      ),
    [selectedYear, viewMonth0, stars, hijriMethod, sightingOffsetDays],
  );

  const hijriMonthGrid = useMemo(
    () =>
      buildHijriMonthGridForDate(
        selectedDate,
        stars,
        hijriMethod,
        sightingOffsetDays,
      ),
    [selectedDate, stars, hijriMethod, sightingOffsetDays],
  );

  const selectedIso = selectedDate.toISOString().slice(0, 10);
  const selectedStarRes = useMemo(
    () => resolveShibamiStarForDate(selectedDate, stars),
    [selectedDate, stars],
  );
  const selectedSeason = useMemo(
    () => resolveSeasonForStar(selectedStarRes?.current ?? null, seasons),
    [selectedStarRes, seasons],
  );
  const selectedHijri = useMemo(
    () => getHijriDate(selectedDate, hijriMethod, sightingOffsetDays),
    [selectedDate, hijriMethod, sightingOffsetDays],
  );
  const selectedMoon = useMemo(() => getMoonPhaseForDate(selectedDate), [selectedDate]);

  // Historical or forecast weather lookup for the clicked date
  const [historyWeather, setHistoryWeather] = useState<HistoryWeatherResponse | null>(null);
  const [historyLoading, setHistoryLoading] = useState(false);

  const cityLat = liveWeather?.city.lat ?? 15.94;
  const cityLon = liveWeather?.city.lon ?? 48.79;
  const cityNameAr = liveWeather?.city.nameAr ?? 'اليمن';

  useEffect(() => {
    let cancelled = false;
    setHistoryLoading(true);
    fetch(
      `/api/heritage/history-weather?date=${encodeURIComponent(selectedIso)}&lat=${cityLat}&lon=${cityLon}`,
    )
      .then((r) => (r.ok ? r.json() : null))
      .then((data: HistoryWeatherResponse | null) => {
        if (!cancelled) {
          setHistoryWeather(data);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setHistoryWeather({
            available: false,
            date: selectedIso,
            reasonAr: 'السجل التاريخي غير متاح دون اتصال بالإنترنت.',
          });
        }
      })
      .finally(() => {
        if (!cancelled) setHistoryLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [selectedIso, cityLat, cityLon]);

  const handlePrevGregorianMonth = () => {
    if (viewMonth0 === 0) {
      onYearChange(selectedYear - 1);
      setViewMonth0(11);
    } else {
      setViewMonth0((m) => m - 1);
    }
  };

  const handleNextGregorianMonth = () => {
    if (viewMonth0 === 11) {
      onYearChange(selectedYear + 1);
      setViewMonth0(0);
    } else {
      setViewMonth0((m) => m + 1);
    }
  };

  const handleShiftHijriMonth = (deltaMonths: number) => {
    const stepDays = deltaMonths > 0 ? 30 : -29;
    const nextDate = new Date(selectedDate.getTime() + stepDays * 86400000);
    onYearChange(nextDate.getUTCFullYear());
    onSelectDate(nextDate);
  };

  const handleJumpToday = () => {
    const now = new Date();
    const todayUtc = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
    );
    onYearChange(todayUtc.getUTCFullYear());
    setViewMonth0(todayUtc.getUTCMonth());
    onSelectDate(todayUtc);
  };

  const todayIso = new Date().toISOString().slice(0, 10);

  const renderDayCellButton = (cell: CalendarDayCell, mode: 'gregorian' | 'hijri') => {
    const isSelected = cell.isoDate === selectedIso;
    const isToday = cell.isoDate === todayIso;
    const muted = mode === 'gregorian' && !cell.inCurrentMonth;
    return (
      <button
        key={`${mode}-${cell.isoDate}`}
        type="button"
        onClick={() => onSelectDate(cell.date)}
        aria-label={`${cell.gregorianDay} ${GREGORIAN_MONTHS_AR[cell.date.getUTCMonth()]} الموافق ${cell.hijri.formattedAr}`}
        className={`relative rounded-xl p-1.5 sm:p-2 text-start border transition-all min-h-[64px] sm:min-h-[72px] flex flex-col justify-between ${
          isSelected
            ? 'bg-[#152435] text-[#F0E5CD] border-[#C5A46D] shadow-sm'
            : isToday
              ? 'bg-[#A87945]/20 dark:bg-[#A87945]/25 border-[#A87945] text-[#34251B] dark:text-[#F0E5CD]'
              : muted
                ? 'bg-[#F0E5CD]/25 dark:bg-[#152435]/30 border-transparent text-[#795238]/45 dark:text-[#D6BD94]/35'
                : 'bg-[#F0E5CD]/55 dark:bg-[#152435]/65 border-[#795238]/15 dark:border-[#C5A46D]/20 text-[#34251B] dark:text-[#F0E5CD] hover:border-[#A87945]'
        }`}
      >
        <div className="flex items-center justify-between gap-1 w-full">
          <span className="text-xs sm:text-sm font-extrabold tabular-nums">
            {mode === 'gregorian' ? cell.gregorianDay : `${cell.hijri.day} هـ`}
          </span>
          <span className="text-[10px] font-semibold tabular-nums opacity-80">
            {mode === 'gregorian' ? `${cell.hijri.day}` : `${cell.gregorianDay}/${cell.date.getUTCMonth() + 1}`}
          </span>
        </div>

        <div className="w-full space-y-0.5 mt-1">
          {cell.isStarEntryDay && (
            <span className="inline-block px-1 py-0.2 rounded bg-[#C5A46D] text-[#152435] text-[9px] font-extrabold leading-tight">
              دخول
            </span>
          )}
          <div className="text-[9px] sm:text-[10px] font-bold truncate opacity-85">
            {cell.star?.nameAr}
          </div>
        </div>
      </button>
    );
  };

  return (
    <div className="space-y-6">
      {/* Top Controls + Hijri Method & Sighting Bar */}
      <div className="rounded-3xl bg-[#FAF4E6] dark:bg-[#182738] border border-[#795238]/20 dark:border-[#C5A46D]/25 p-5 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                {id: 'dual', label: 'التقويم المزدوج (ميلادي + هجري)'},
                {id: 'gregorian', label: 'الميلادي التفاعلي (12 شهراً)'},
                {id: 'hijri', label: 'الهجري المستقل'},
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setCalMode(opt.id)}
                className={`min-h-[38px] rounded-xl px-3.5 py-1.5 text-xs font-bold transition-colors border ${
                  calMode === opt.id
                    ? 'bg-[#795238] text-[#F0E5CD] border-[#795238]'
                    : 'bg-[#F0E5CD]/60 dark:bg-[#152435] text-[#34251B] dark:text-[#F0E5CD] border-[#795238]/20 dark:border-[#C5A46D]/25 hover:border-[#A87945]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleJumpToday}
            className="min-h-[38px] rounded-xl bg-[#A87945] hover:bg-[#8E6538] text-[#F0E5CD] px-4 py-1.5 text-xs font-bold transition-colors"
          >
            الانتقال لليوم
          </button>
        </div>

        {/* Hijri Method & Sighting Offset Controls */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pt-3 border-t border-[#795238]/15 dark:border-[#C5A46D]/20 text-xs">
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-bold text-[#34251B] dark:text-[#F0E5CD]">طريقة الحساب الهجري:</span>
            <div className="inline-flex rounded-xl bg-[#F0E5CD] dark:bg-[#152435] p-1 border border-[#795238]/20 dark:border-[#C5A46D]/25">
              <button
                type="button"
                onClick={() => onChangeHijriMethod('umalqura')}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition-colors ${
                  hijriMethod === 'umalqura'
                    ? 'bg-[#795238] text-[#F0E5CD]'
                    : 'text-[#34251B] dark:text-[#D6BD94]'
                }`}
              >
                أم القرى
              </button>
              <button
                type="button"
                onClick={() => onChangeHijriMethod('civil')}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition-colors ${
                  hijriMethod === 'civil'
                    ? 'bg-[#795238] text-[#F0E5CD]'
                    : 'text-[#34251B] dark:text-[#D6BD94]'
                }`}
              >
                فلكي جدولي
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              <span className="font-bold text-[#34251B] dark:text-[#F0E5CD]">تعديل الرؤية المحلية:</span>
              {[-2, -1, 0, 1, 2].map((off) => (
                <button
                  key={off}
                  type="button"
                  onClick={() => onChangeSightingOffset(off)}
                  className={`min-w-[30px] h-7 rounded-lg text-xs font-bold tabular-nums border transition-colors ${
                    sightingOffsetDays === off
                      ? 'bg-[#A87945] text-[#F0E5CD] border-[#A87945]'
                      : 'bg-[#0B234A] hover:bg-[#113163] text-white border-[#1E4480]'
                  }`}
                >
                  {off > 0 ? `+${off}` : off}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-1.5 text-[11px] text-[#795238] dark:text-[#D6BD94]">
            <Info className="w-3.5 h-3.5 shrink-0 text-[#A87945]" />
            <span>
              الفرق بين الحساب الفلكي والرؤية الشرعية: التعديل المحلي تقديري ولا يُغني عن إعلان الرؤية الشرعية.
            </span>
          </div>
        </div>
      </div>

      {/* Calendar Grids + Day Detail Panel */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <div className="xl:col-span-8 space-y-5">
          {/* Gregorian Calendar Card */}
          {(calMode === 'dual' || calMode === 'gregorian') && (
            <div className="rounded-3xl bg-[#FAF4E6] dark:bg-[#182738] border border-[#795238]/20 dark:border-[#C5A46D]/25 p-4 sm:p-5 shadow-sm space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-[#A87945]" />
                  <h2 className="font-heritage text-xl font-bold text-[#34251B] dark:text-[#F0E5CD]">
                    {GREGORIAN_MONTHS_AR[viewMonth0]} {selectedYear} م
                  </h2>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handlePrevGregorianMonth}
                    aria-label="الشهر الميلادي السابق"
                    className="w-9 h-9 rounded-xl border border-[#795238]/25 dark:border-[#C5A46D]/30 flex items-center justify-center text-[#34251B] dark:text-[#F0E5CD] hover:bg-[#D6BD94]/30"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                  <select
                    value={viewMonth0}
                    onChange={(e) => setViewMonth0(Number(e.target.value))}
                    aria-label="اختر الشهر الميلادي"
                    className="h-9 rounded-xl border border-[#795238]/25 dark:border-[#C5A46D]/30 bg-white/70 dark:bg-[#152435] px-2.5 text-xs font-bold text-[#34251B] dark:text-[#F0E5CD]"
                  >
                    {GREGORIAN_MONTHS_AR.map((mName, idx) => (
                      <option key={mName} value={idx}>
                        {mName}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={handleNextGregorianMonth}
                    aria-label="الشهر الميلادي التالي"
                    className="w-9 h-9 rounded-xl border border-[#795238]/25 dark:border-[#C5A46D]/30 flex items-center justify-center text-[#34251B] dark:text-[#F0E5CD] hover:bg-[#D6BD94]/30"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] font-extrabold text-[#795238] dark:text-[#C5A46D]">
                {WEEKDAYS_SHORT_AR.map((d) => (
                  <div key={d} className="py-1">
                    {d}
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-7 gap-1.5">
                {gregorianGrid.map((cell) => renderDayCellButton(cell, 'gregorian'))}
              </div>
            </div>
          )}

          {/* Independent Hijri Calendar Card */}
          {(calMode === 'dual' || calMode === 'hijri') && (
            <div className="rounded-3xl bg-[#FAF4E6] dark:bg-[#182738] border border-[#795238]/20 dark:border-[#C5A46D]/25 p-4 sm:p-5 shadow-sm space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-heritage text-xl font-bold text-[#34251B] dark:text-[#F0E5CD] flex items-center gap-2">
                    <Moon className="w-4 h-4 text-[#A87945]" />
                    <span>
                      التقويم الهجري المستقل — {hijriMonthGrid.monthNameAr} {hijriMonthGrid.hijriYear} هـ
                    </span>
                  </h2>
                  <p className="text-[11px] text-[#795238] dark:text-[#D6BD94] mt-0.5 tabular-nums">
                    يبدأ {hijriMonthGrid.startGregorianIso} · ينتهي {hijriMonthGrid.endGregorianIso} ({hijriMonthGrid.days.length} يوماً)
                  </p>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleShiftHijriMonth(-1)}
                    aria-label="الشهر الهجري السابق"
                    className="min-h-[36px] inline-flex items-center gap-1 rounded-xl border border-[#795238]/25 dark:border-[#C5A46D]/30 px-2.5 py-1 text-xs font-bold text-[#34251B] dark:text-[#F0E5CD] hover:bg-[#D6BD94]/30"
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                    <span>السابق</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleShiftHijriMonth(1)}
                    aria-label="الشهر الهجري التالي"
                    className="min-h-[36px] inline-flex items-center gap-1 rounded-xl border border-[#795238]/25 dark:border-[#C5A46D]/30 px-2.5 py-1 text-xs font-bold text-[#34251B] dark:text-[#F0E5CD] hover:bg-[#D6BD94]/30"
                  >
                    <span>التالي</span>
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-5 sm:grid-cols-7 gap-1.5">
                {hijriMonthGrid.days.map((cell) => renderDayCellButton(cell, 'hijri'))}
              </div>
            </div>
          )}
        </div>

        {/* Selected Day Inspector Drawer/Panel */}
        <aside className="xl:col-span-4 rounded-3xl bg-[#152435] text-[#F0E5CD] border border-[#C5A46D]/35 p-5 shadow-lg space-y-4 sticky top-4">
          <div className="flex items-start justify-between gap-3 pb-3 border-b border-[#C5A46D]/20">
            <div>
              <span className="text-[11px] font-bold text-[#C5A46D]">بطاقة اليوم المختار</span>
              <h3 className="font-heritage text-2xl font-bold text-[#F0E5CD] mt-0.5">
                {selectedHijri.weekdayAr} · {selectedDate.getUTCDate()}{' '}
                {GREGORIAN_MONTHS_AR[selectedDate.getUTCMonth()]} {selectedDate.getUTCFullYear()} م
              </h3>
              <p className="text-xs text-[#D6BD94] mt-0.5">
                {selectedHijri.formattedAr} · متبقي {selectedHijri.daysRemainingInMonth} ي من الشهر
              </p>
            </div>
            <MoonDiscSvg ageDays={selectedMoon.ageDays} size={52} className="shrink-0" />
          </div>

          {/* Active Shibami Star */}
          {selectedStarRes?.current && (
            <div className="rounded-2xl bg-white/5 border border-[#C5A46D]/25 p-3.5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-bold text-[#C5A46D]">
                  <Compass className="w-3.5 h-3.5" />
                  <span>النجم الشبامي</span>
                </div>
                <span className="text-[11px] text-[#D6BD94] tabular-nums">
                  اليوم {selectedStarRes.dayInStar} من {selectedStarRes.effectiveDurationDays}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="font-heritage text-xl font-bold text-[#F0E5CD]">
                  {selectedStarRes.current.symbol} {selectedStarRes.current.nameAr}
                </span>
                <button
                  type="button"
                  onClick={() => onOpenStarDetail(selectedStarRes.current)}
                  className="rounded-lg bg-[#C5A46D] hover:bg-[#D6BD94] text-[#152435] px-3 py-1 text-[11px] font-extrabold transition-colors"
                >
                  التفاصيل
                </button>
              </div>
              <p className="text-[11px] text-[#D6BD94]">
                من {formatMmDdAr(selectedStarRes.current.startMmDd)} إلى{' '}
                {formatMmDdAr(selectedStarRes.current.endMmDd)} · {selectedSeason?.nameAr}
              </p>
            </div>
          )}

          {/* Moon & Farming Note */}
          <div className="rounded-2xl bg-white/5 border border-[#C5A46D]/20 p-3.5 space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-bold text-[#C5A46D] flex items-center gap-1.5">
                <Moon className="w-3.5 h-3.5" />
                حالة القمر
              </span>
              <span className="font-bold text-[#F0E5CD] tabular-nums">
                {selectedMoon.nameAr} ({selectedMoon.illuminationPct}%)
              </span>
            </div>
            <div className="text-[11px] text-[#D6BD94]">
              عمر القمر {selectedMoon.ageDays} يوماً · الشهر الهجري ({selectedHijri.daysInMonth} يوماً)
            </div>
          </div>

          {selectedStarRes?.current && (
            <div className="rounded-2xl bg-[#34251B]/60 border border-[#C5A46D]/20 p-3.5 space-y-1.5 text-xs">
              <div className="font-bold text-[#C5A46D] flex items-center gap-1.5">
                <Sprout className="w-3.5 h-3.5" />
                الحدث الزراعي والموسمي التراثي
              </div>
              <p className="text-[#F0E5CD]/90 leading-relaxed">
                {selectedStarRes.current.agricultureAr}
              </p>
              <p className="text-[11px] text-[#D6BD94] pt-1 border-t border-[#C5A46D]/15">
                {selectedStarRes.current.palmCareAr}
              </p>
            </div>
          )}

          {/* Real Historical / Forecast Weather Card */}
          <div className="rounded-2xl bg-[#101C2A] border border-[#C5A46D]/25 p-3.5 space-y-2 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="font-bold text-[#C5A46D] flex items-center gap-1.5">
                <CloudSun className="w-3.5 h-3.5" />
                الطقس المرصود / المتوقع ({cityNameAr})
              </span>
              <span className="px-2 py-0.5 rounded bg-white/10 text-[10px] font-bold text-[#D6BD94]">
                {historyWeather?.kind === 'historical'
                  ? 'رصد تاريخي'
                  : historyWeather?.kind === 'forecast'
                    ? 'توقعات جوية'
                    : 'سجل الأرصاد'}
              </span>
            </div>

            {historyLoading ? (
              <div className="text-[11px] text-[#D6BD94]">جاري التحقق من سجل الأرصاد لهذا اليوم...</div>
            ) : historyWeather?.available ? (
              <div className="space-y-1.5">
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-xl bg-white/5 p-2">
                    <div className="text-[10px] text-[#D6BD94]">العظمى</div>
                    <div dir="ltr" className="font-extrabold tabular-nums text-[#F0E5CD]">
                      {historyWeather.highC}°C
                    </div>
                  </div>
                  <div className="rounded-xl bg-white/5 p-2">
                    <div className="text-[10px] text-[#D6BD94]">الصغرى</div>
                    <div dir="ltr" className="font-extrabold tabular-nums text-[#F0E5CD]">
                      {historyWeather.lowC}°C
                    </div>
                  </div>
                  <div className="rounded-xl bg-white/5 p-2">
                    <div className="text-[10px] text-[#D6BD94]">الأمطار</div>
                    <div className="font-extrabold tabular-nums text-[#C5A46D]">
                      {historyWeather.precipMm} مم
                    </div>
                  </div>
                </div>
                <div className="text-[10px] text-[#D6BD94]">{historyWeather.sourceAr}</div>
              </div>
            ) : (
              <div className="space-y-1 text-[11px] text-[#D6BD94]">
                <p>{historyWeather?.reasonAr || 'لا توجد بيانات يومية مسجلة.'}</p>
                {selectedStarRes?.current && (
                  <p className="text-[#C5A46D] flex items-center gap-1 pt-1">
                    <Sparkles className="w-3 h-3" />
                    متوسط النجم التاريخي: {selectedStarRes.current.avgHighC}° / {selectedStarRes.current.avgLowC}°م
                  </p>
                )}
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
};
