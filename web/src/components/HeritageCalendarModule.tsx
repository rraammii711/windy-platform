import React, {useEffect, useMemo, useState} from 'react';
import {
  ArrowRight,
  Bell,
  BookOpen,
  Calendar,
  CalendarRange,
  Compass,
  Moon,
  Settings,
  SlidersHorizontal,
  Sparkles,
  Sprout,
  Sun,
  WifiOff,
  X,
} from 'lucide-react';
import {useApp} from '../context/AppContext';
import {
  createDefaultShibamiStars,
  DEFAULT_HERITAGE_ALERT_PREFS,
  DEFAULT_HERITAGE_MEMORY_ENTRIES,
  HERITAGE_SEASONS,
} from '../data/shibamiHeritageData';
import type {
  HeritageAlertPreferences,
  HeritageCalendarBundle,
  HeritageSubView,
  HijriMethod,
  ShibamiStar,
} from '../types/weather';
import {
  formatMmDdAr,
  getHijriDate,
  getMoonPhaseForDate,
  GREGORIAN_MONTHS_AR,
  resolveSeasonForStar,
  resolveShibamiStarForDate,
  validateShibamiStarsCycle,
} from '../utils/heritageCalendarLogic';
import {AnnualStarWheel} from './heritage/AnnualStarWheel';
import {DualCalendarView} from './heritage/DualCalendarView';
import {
  HeritageAlertsAndAdminView,
  MemoryEncyclopediaView,
  SeasonsView,
  StarsAndYearView,
} from './heritage/HeritageSubViews';
import {MoonAndNightsView, MoonDiscSvg} from './heritage/LunarPhaseVisual';
import {StarDetailView} from './heritage/StarDetailView';

function buildFallbackBundle(year: number): HeritageCalendarBundle {
  const stars = createDefaultShibamiStars(year);
  return {
    year,
    activeVersion: {
      id: `local-${year}`,
      versionTag: 'الشبامي الموثق 1.0',
      calendarYear: year,
      noteAr: 'نسخة محلية محفوظة للاستخدام دون اتصال.',
      publishedBy: 'مؤقتو شبام',
      status: 'approved',
      createdAt: new Date().toISOString(),
    },
    stars,
    seasons: HERITAGE_SEASONS,
    memoryEntries: DEFAULT_HERITAGE_MEMORY_ENTRIES,
    validation: validateShibamiStarsCycle(stars, year),
    updatedAt: new Date().toISOString(),
  };
}

export const HeritageCalendarModule: React.FC = () => {
  const {setActiveTab, theme, setTheme, weather, isOnline} = useApp();

  const [subView, setSubView] = useState<HeritageSubView>('dashboard');
  const [selectedYear, setSelectedYear] = useState<number>(() => new Date().getUTCFullYear());
  const [selectedDate, setSelectedDate] = useState<Date>(() => {
    const now = new Date();
    return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  });

  const [hijriMethod, setHijriMethod] = useState<HijriMethod>(
    () => (localStorage.getItem('sama_heritage_hijri_method') as HijriMethod) || 'umalqura',
  );
  const [sightingOffsetDays, setSightingOffsetDays] = useState<number>(
    () => Number(localStorage.getItem('sama_heritage_hijri_offset') || '0') || 0,
  );
  const [alertPrefs, setAlertPrefs] = useState<HeritageAlertPreferences>(() => {
    try {
      const raw = localStorage.getItem('sama_heritage_alert_prefs');
      return raw ? {...DEFAULT_HERITAGE_ALERT_PREFS, ...JSON.parse(raw)} : DEFAULT_HERITAGE_ALERT_PREFS;
    } catch {
      return DEFAULT_HERITAGE_ALERT_PREFS;
    }
  });

  const [settingsOpen, setSettingsOpen] = useState(false);

  const [bundle, setBundle] = useState<HeritageCalendarBundle>(() => {
    try {
      const cached = localStorage.getItem(`sama_heritage_bundle_${selectedYear}`);
      if (cached) return JSON.parse(cached) as HeritageCalendarBundle;
    } catch {
      // ignore parse failure
    }
    return buildFallbackBundle(selectedYear);
  });

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/heritage/calendar?year=${selectedYear}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data: HeritageCalendarBundle | null) => {
        if (!cancelled && data && Array.isArray(data.stars) && data.stars.length > 0) {
          setBundle(data);
          try {
            localStorage.setItem(`sama_heritage_bundle_${selectedYear}`, JSON.stringify(data));
          } catch {
            // ignore quota
          }
        }
      })
      .catch(() => {
        // Keep local cache / default verified bundle offline
      });
    return () => {
      cancelled = true;
    };
  }, [selectedYear]);

  const updateHijriMethod = (m: HijriMethod) => {
    setHijriMethod(m);
    localStorage.setItem('sama_heritage_hijri_method', m);
  };

  const updateSightingOffset = (offset: number) => {
    const clamped = Math.max(-2, Math.min(2, Math.round(offset)));
    setSightingOffsetDays(clamped);
    localStorage.setItem('sama_heritage_hijri_offset', String(clamped));
  };

  const updateAlertPrefs = (next: HeritageAlertPreferences) => {
    setAlertPrefs(next);
    localStorage.setItem('sama_heritage_alert_prefs', JSON.stringify(next));
  };

  const todayStarRes = useMemo(
    () => resolveShibamiStarForDate(selectedDate, bundle.stars),
    [selectedDate, bundle.stars],
  );
  const activeStar = todayStarRes?.current ?? bundle.stars[0] ?? null;
  const nextStar = todayStarRes?.next ?? bundle.stars[1] ?? null;
  const activeSeason = useMemo(
    () => resolveSeasonForStar(activeStar, bundle.seasons),
    [activeStar, bundle.seasons],
  );
  const hijriToday = useMemo(
    () => getHijriDate(selectedDate, hijriMethod, sightingOffsetDays),
    [selectedDate, hijriMethod, sightingOffsetDays],
  );
  const moonToday = useMemo(() => getMoonPhaseForDate(selectedDate), [selectedDate]);

  const [wheelSelectedStarId, setWheelSelectedStarId] = useState<string>(
    activeStar?.id || 'al-hanaah',
  );
  const [detailStarId, setDetailStarId] = useState<string>(activeStar?.id || 'al-hanaah');

  useEffect(() => {
    if (activeStar) {
      setWheelSelectedStarId(activeStar.id);
    }
  }, [activeStar?.id]);

  const openStarDetail = (star: ShibamiStar) => {
    setDetailStarId(star.id);
    setSubView('star_detail');
  };

  const detailStar =
    bundle.stars.find((s) => s.id === detailStarId) || activeStar || bundle.stars[0];

  const handleYearChange = (y: number) => {
    setSelectedYear(y);
    setSelectedDate((prev) => {
      const m = prev.getUTCMonth();
      const d = Math.min(prev.getUTCDate(), m === 1 ? 28 : 30);
      return new Date(Date.UTC(y, m, d));
    });
  };

  const navItems: Array<{
    id: HeritageSubView;
    label: string;
    icon: React.ComponentType<{className?: string}>;
  }> = [
    {id: 'dashboard', label: 'لوحة الزمن', icon: Sparkles},
    {id: 'wheel', label: 'دائرة النجوم', icon: Compass},
    {id: 'calendar', label: 'التقويم', icon: Calendar},
    {id: 'stars', label: 'النجوم (28)', icon: Compass},
    {id: 'annual_year', label: 'العام الشبامي', icon: CalendarRange},
    {id: 'seasons', label: 'مواسم الأرض', icon: Sprout},
    {id: 'moon', label: 'القمر والليالي', icon: Moon},
    {id: 'memory', label: 'ذاكرة حضرموت', icon: BookOpen},
    {id: 'alerts', label: 'التنبيهات', icon: Bell},
    {id: 'admin', label: 'إدارة التقويم', icon: SlidersHorizontal},
  ];

  const activeAlertCount = Object.values(alertPrefs).filter(Boolean).length;

  return (
    <section
      aria-label="التقويم النجمي | النجوم والمواسم"
      className="rounded-[28px] bg-[#F0E5CD] dark:bg-[#0F1A27] text-[#34251B] dark:text-[#F0E5CD] border border-[#795238]/30 dark:border-[#C5A46D]/30 shadow-2xl overflow-hidden"
    >
      {/* Royal Heritage Header */}
      <header className="bg-[#34251B] dark:bg-[#152435] text-[#F0E5CD] border-b border-[#C5A46D]/35 px-4 sm:px-7 py-5 relative overflow-hidden">
        <div className="heritage-shibam-pattern absolute inset-0 pointer-events-none opacity-40" />

        <div className="relative z-10 flex flex-col gap-4">
          <div className="flex flex-wrap items-start justify-between gap-4">
            {/* Title + Astrolabe Emblem */}
            <div className="flex items-start gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-[#152435] dark:bg-[#34251B] border border-[#C5A46D]/50 flex items-center justify-center shrink-0 shadow-inner">
                <Compass className="w-6 h-6 text-[#C5A46D]" />
              </div>
              <div>
                <h1 className="font-heritage text-2xl sm:text-3xl font-bold text-[#F0E5CD] tracking-wide">
                  التقويم النجمي | النجوم والمواسم
                </h1>
                <p className="text-xs sm:text-sm text-[#D6BD94] mt-0.5">
                  النجوم والمواسم الزراعية في اليمن · الحساب الفلكي والمناخي الموثق
                </p>
              </div>
            </div>

            {/* Header Actions: Year Switcher, Settings, Return to Weather */}
            <div className="flex flex-wrap items-center gap-2">
              {!isOnline && (
                <span className="inline-flex items-center gap-1 rounded-xl bg-amber-900/60 border border-amber-400/40 px-2.5 py-1.5 text-[11px] font-bold text-amber-100">
                  <WifiOff className="w-3.5 h-3.5" />
                  نسخة محفوظة
                </span>
              )}

              <label className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 border border-[#C5A46D]/30 px-2.5 py-1.5 text-xs font-bold">
                <span className="text-[#D6BD94]">السنة:</span>
                <select
                  value={selectedYear}
                  onChange={(e) => handleYearChange(Number(e.target.value))}
                  aria-label="تغيير السنة الميلادية"
                  className="bg-transparent text-[#F0E5CD] font-extrabold tabular-nums outline-none cursor-pointer"
                >
                  {[2025, 2026, 2027, 2028].map((y) => (
                    <option key={y} value={y} className="text-slate-900">
                      {y}
                    </option>
                  ))}
                </select>
              </label>

              <button
                type="button"
                onClick={() => setSettingsOpen((v) => !v)}
                aria-label="إعدادات التقويم التراثي"
                className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl bg-white/10 hover:bg-white/15 border border-[#C5A46D]/30 px-3 py-1.5 text-xs font-bold text-[#F0E5CD] transition-colors"
              >
                <Settings className="w-4 h-4 text-[#C5A46D]" />
                <span className="hidden sm:inline">الإعدادات</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('home')}
                className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl bg-[#A87945] hover:bg-[#8E6538] px-3.5 py-1.5 text-xs font-extrabold text-[#F0E5CD] transition-colors"
              >
                <ArrowRight className="w-4 h-4" />
                <span>العودة للطقس</span>
              </button>
            </div>
          </div>

          {/* Synced Gregorian + Hijri + Weekday Strip */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#C5A46D]/20 text-xs">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
              <span className="font-extrabold text-[#C5A46D]">{hijriToday.weekdayAr}</span>
              <span className="text-[#D6BD94] tabular-nums">
                {selectedDate.getUTCDate()} {GREGORIAN_MONTHS_AR[selectedDate.getUTCMonth()]}{' '}
                {selectedDate.getUTCFullYear()} م
              </span>
              <span className="text-[#F0E5CD] font-bold">{hijriToday.formattedAr}</span>
              {activeStar && (
                <span className="text-[#D6BD94]">
                  النجم: <strong className="text-[#C5A46D]">{activeStar.nameAr}</strong>
                </span>
              )}
            </div>

            {bundle.activeVersion && (
              <span className="text-[11px] text-[#D6BD94]/85">
                الإصدار: {bundle.activeVersion.versionTag}
              </span>
            )}
          </div>
        </div>
      </header>

      {/* Optional Settings Drawer */}
      {settingsOpen && (
        <div className="bg-[#FAF4E6] dark:bg-[#182738] border-b border-[#795238]/25 dark:border-[#C5A46D]/25 px-4 sm:px-7 py-4">
          <div className="flex flex-wrap items-center justify-between gap-4 text-xs">
            <div className="flex flex-wrap items-center gap-4">
              <div className="flex items-center gap-2">
                <span className="font-bold">الحساب الهجري:</span>
                <button
                  type="button"
                  onClick={() => updateHijriMethod('umalqura')}
                  className={`px-3 py-1 rounded-lg font-bold border ${
                    hijriMethod === 'umalqura'
                      ? 'bg-[#795238] text-[#F0E5CD] border-[#795238]'
                      : 'border-[#795238]/30'
                  }`}
                >
                  أم القرى
                </button>
                <button
                  type="button"
                  onClick={() => updateHijriMethod('civil')}
                  className={`px-3 py-1 rounded-lg font-bold border ${
                    hijriMethod === 'civil'
                      ? 'bg-[#795238] text-[#F0E5CD] border-[#795238]'
                      : 'border-[#795238]/30'
                  }`}
                >
                  فلكي
                </button>
              </div>

              <div className="flex items-center gap-1.5">
                <span className="font-bold">تعديل الرؤية:</span>
                {[-2, -1, 0, 1, 2].map((off) => (
                  <button
                    key={off}
                    type="button"
                    onClick={() => updateSightingOffset(off)}
                    className={`min-w-[28px] h-7 rounded-lg font-bold tabular-nums border ${
                      sightingOffsetDays === off
                        ? 'bg-[#A87945] text-[#F0E5CD] border-[#A87945]'
                        : 'border-[#795238]/25'
                    }`}
                  >
                    {off > 0 ? `+${off}` : off}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#795238]/30 dark:border-[#C5A46D]/30 px-3 py-1 font-bold"
              >
                {theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
                <span>{theme === 'dark' ? 'الوضع النهاري التراثي' : 'الوضع الليلي الفلكي'}</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => setSettingsOpen(false)}
              aria-label="إغلاق الإعدادات"
              className="p-1.5 rounded-lg hover:bg-[#795238]/15"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Independent Sub-Navigation */}
      <nav
        aria-label="التنقل داخل التقويم النجمي"
        className="bg-[#E6D5B4] dark:bg-[#132030] border-b border-[#795238]/20 dark:border-[#C5A46D]/20 px-4 sm:px-6 py-2.5 overflow-x-auto md:overflow-visible no-scrollbar"
      >
        <div className="flex items-center gap-1.5 min-w-max md:min-w-0 md:flex-wrap">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active =
              subView === item.id ||
              (subView === 'star_detail' && item.id === 'stars');
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSubView(item.id)}
                className={`min-h-[38px] inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-extrabold whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-[#34251B] dark:bg-[#A87945] text-[#F0E5CD] shadow-sm'
                    : 'text-[#34251B] dark:text-[#D6BD94] hover:bg-[#D6BD94]/55 dark:hover:bg-white/10'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{item.label}</span>
                {item.id === 'alerts' && activeAlertCount > 0 && (
                  <span className="px-1.5 py-0.2 rounded bg-[#C5A46D] text-[#152435] text-[10px] tabular-nums">
                    {activeAlertCount}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </nav>

      {/* Main Standalone Workspace */}
      <div className="p-4 sm:p-6 space-y-6">
        {subView === 'dashboard' && (
          <div className="space-y-6">
            {/* 5 Core Heritage Cards ("لوحة الزمن الحضرمي") */}
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-4">
              {/* Card 1: النجم الشبامي الحالي */}
              {activeStar && (
                <div className="rounded-3xl bg-[#152435] text-[#F0E5CD] border border-[#C5A46D]/45 p-5 shadow-md flex flex-col justify-between gap-3">
                  <div className="space-y-1.5">
                    <span className="block text-[11px] font-bold text-[#C5A46D]">
                      النجم الشبامي الحالي (#{activeStar.orderIndex})
                    </span>
                    <h2 className="font-heritage text-2xl leading-[1.55] font-bold flex items-center gap-2 pt-0.5">
                      <span className="text-[#C5A46D]">{activeStar.symbol}</span>
                      <span>{activeStar.nameAr}</span>
                    </h2>
                    <p className="text-xs text-[#D6BD94] tabular-nums">
                      {formatMmDdAr(activeStar.startMmDd)} – {formatMmDdAr(activeStar.endMmDd)}
                    </p>
                  </div>
                  <div className="space-y-2">
                    <div className="text-xs text-[#F0E5CD]/90 tabular-nums">
                      اليوم {todayStarRes?.dayInStar ?? 1} من {todayStarRes?.effectiveDurationDays ?? activeStar.durationDays}
                    </div>
                    <button
                      type="button"
                      onClick={() => openStarDetail(activeStar)}
                      className="w-full min-h-[36px] rounded-xl bg-[#C5A46D] hover:bg-[#D6BD94] text-[#152435] text-xs font-extrabold transition-colors"
                    >
                      تفاصيل النجم
                    </button>
                  </div>
                </div>
              )}

              {/* Card 2: النجم القادم */}
              {nextStar && (
                <div className="rounded-3xl bg-[#FAF4E6] dark:bg-[#182738] border border-[#795238]/25 dark:border-[#C5A46D]/25 p-5 shadow-sm flex flex-col justify-between gap-3">
                  <div className="space-y-1.5">
                    <span className="block text-[11px] font-bold text-[#A87945] dark:text-[#C5A46D]">
                      النجم القادم
                    </span>
                    <h2 className="font-heritage text-2xl leading-[1.55] font-bold text-[#34251B] dark:text-[#F0E5CD] flex items-center gap-2 pt-0.5">
                      <span>{nextStar.symbol}</span>
                      <span>{nextStar.nameAr}</span>
                    </h2>
                    <p className="text-xs text-[#795238] dark:text-[#D6BD94]">
                      يدخل في {formatMmDdAr(nextStar.startMmDd)}
                    </p>
                  </div>
                  <div className="space-y-2">
                    <div className="text-xs font-extrabold text-[#795238] dark:text-[#C5A46D] tabular-nums">
                      {(todayStarRes?.countdownToNext ?? 1) === 1
                        ? 'العد التنازلي: يدخل غداً'
                        : (todayStarRes?.countdownToNext ?? 1) === 2
                          ? 'العد التنازلي: خلال يومين'
                          : (todayStarRes?.countdownToNext ?? 1) <= 10
                            ? `العد التنازلي: خلال ${todayStarRes?.countdownToNext} أيام`
                            : `العد التنازلي: خلال ${todayStarRes?.countdownToNext} يوماً`}
                    </div>
                    <button
                      type="button"
                      onClick={() => openStarDetail(nextStar)}
                      className="w-full min-h-[36px] rounded-xl border border-[#795238]/30 dark:border-[#C5A46D]/30 hover:bg-[#D6BD94]/30 text-xs font-bold transition-colors"
                    >
                      استعراض النجم القادم
                    </button>
                  </div>
                </div>
              )}

              {/* Card 3: القمر */}
              <div className="rounded-3xl bg-[#FAF4E6] dark:bg-[#182738] border border-[#795238]/25 dark:border-[#C5A46D]/25 p-5 shadow-sm flex flex-col justify-between gap-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[11px] font-bold text-[#A87945] dark:text-[#C5A46D]">
                      القمر اليوم
                    </span>
                    <h2 className="font-heritage text-xl font-bold text-[#34251B] dark:text-[#F0E5CD] mt-0.5">
                      {moonToday.nameAr}
                    </h2>
                    <p className="text-xs text-[#795238] dark:text-[#D6BD94] mt-1 tabular-nums">
                      عمر {moonToday.ageDays} ي · إضاءة {moonToday.illuminationPct}%
                    </p>
                  </div>
                  <MoonDiscSvg ageDays={moonToday.ageDays} size={50} className="shrink-0" />
                </div>

                <button
                  type="button"
                  onClick={() => setSubView('moon')}
                  className="w-full min-h-[36px] rounded-xl border border-[#795238]/30 dark:border-[#C5A46D]/30 hover:bg-[#D6BD94]/30 text-xs font-bold transition-colors"
                >
                  القمر والليالي
                </button>
              </div>

              {/* Card 4: الموسم الزراعي */}
              {activeSeason && (
                <div className="rounded-3xl bg-[#52664A] text-[#F0E5CD] border border-[#C5A46D]/30 p-5 shadow-sm flex flex-col justify-between gap-3">
                  <div className="space-y-1">
                    <span className="text-[11px] font-bold text-[#D6BD94]">الموسم الزراعي</span>
                    <h2 className="font-heritage text-xl font-bold">{activeSeason.nameAr}</h2>
                    <p className="text-xs text-[#F0E5CD]/90 leading-relaxed line-clamp-2">
                      {activeSeason.subtitleAr}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSubView('seasons')}
                    className="w-full min-h-[36px] rounded-xl bg-white/15 hover:bg-white/25 text-xs font-extrabold transition-colors"
                  >
                    مواسم الأرض والزراعة
                  </button>
                </div>
              )}

              {/* Card 5: التاريخ + زر التقويم الكامل */}
              <div className="rounded-3xl bg-[#34251B] text-[#F0E5CD] border border-[#C5A46D]/35 p-5 shadow-sm flex flex-col justify-between gap-3">
                <div className="space-y-1">
                  <span className="text-[11px] font-bold text-[#C5A46D]">التاريخ الموحّد</span>
                  <div className="font-heritage text-xl font-bold">{hijriToday.formattedAr}</div>
                  <div className="text-xs text-[#D6BD94] tabular-nums">
                    {hijriToday.weekdayAr} · {selectedDate.getUTCDate()}{' '}
                    {GREGORIAN_MONTHS_AR[selectedDate.getUTCMonth()]} {selectedDate.getUTCFullYear()} م
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSubView('calendar')}
                  className="w-full min-h-[36px] rounded-xl bg-[#A87945] hover:bg-[#8E6538] text-[#F0E5CD] text-xs font-extrabold transition-colors"
                >
                  التقويم الكامل
                </button>
              </div>
            </div>

            {/* Interactive Annual Star Wheel Centerpiece */}
            {activeStar && nextStar && (
              <AnnualStarWheel
                stars={bundle.stars}
                activeStarId={activeStar.id}
                nextStarId={nextStar.id}
                selectedStarId={wheelSelectedStarId}
                onSelectStar={(st) => setWheelSelectedStarId(st.id)}
                onOpenStarDetail={openStarDetail}
                moon={moonToday}
                dayInStar={todayStarRes?.dayInStar ?? 1}
                countdownToNext={todayStarRes?.countdownToNext ?? 1}
              />
            )}
          </div>
        )}

        {subView === 'wheel' && activeStar && nextStar && (
          <AnnualStarWheel
            stars={bundle.stars}
            activeStarId={activeStar.id}
            nextStarId={nextStar.id}
            selectedStarId={wheelSelectedStarId}
            onSelectStar={(st) => setWheelSelectedStarId(st.id)}
            onOpenStarDetail={openStarDetail}
            moon={moonToday}
            dayInStar={todayStarRes?.dayInStar ?? 1}
            countdownToNext={todayStarRes?.countdownToNext ?? 1}
          />
        )}

        {subView === 'calendar' && (
          <DualCalendarView
            stars={bundle.stars}
            seasons={bundle.seasons}
            selectedYear={selectedYear}
            onYearChange={handleYearChange}
            selectedDate={selectedDate}
            onSelectDate={setSelectedDate}
            hijriMethod={hijriMethod}
            onChangeHijriMethod={updateHijriMethod}
            sightingOffsetDays={sightingOffsetDays}
            onChangeSightingOffset={updateSightingOffset}
            onOpenStarDetail={openStarDetail}
            liveWeather={weather}
          />
        )}

        {(subView === 'stars' || subView === 'annual_year') && activeStar && nextStar && (
          <StarsAndYearView
            mode={subView}
            stars={bundle.stars}
            seasons={bundle.seasons}
            activeStarId={activeStar.id}
            nextStarId={nextStar.id}
            selectedYear={selectedYear}
            onYearChange={handleYearChange}
            onOpenStarDetail={openStarDetail}
          />
        )}

        {subView === 'star_detail' && detailStar && (
          <StarDetailView
            star={detailStar}
            allStars={bundle.stars}
            activeStarId={activeStar?.id || ''}
            dayInStar={todayStarRes?.dayInStar}
            daysRemaining={todayStarRes?.daysRemaining}
            liveWeather={weather}
            onSelectStar={(st) => setDetailStarId(st.id)}
            onBack={() => setSubView('stars')}
          />
        )}

        {subView === 'seasons' && activeSeason && (
          <SeasonsView
            seasons={bundle.seasons}
            stars={bundle.stars}
            activeSeasonId={activeSeason.id}
            onOpenStarDetail={openStarDetail}
          />
        )}

        {subView === 'moon' && (
          <MoonAndNightsView
            selectedDate={selectedDate}
            hijriMethod={hijriMethod}
            sightingOffsetDays={sightingOffsetDays}
            stars={bundle.stars}
            onSelectDate={setSelectedDate}
          />
        )}

        {subView === 'memory' && (
          <MemoryEncyclopediaView
            entries={bundle.memoryEntries}
            stars={bundle.stars}
            onOpenStarDetail={openStarDetail}
          />
        )}

        {(subView === 'alerts' || subView === 'admin') && (
          <HeritageAlertsAndAdminView
            mode={subView}
            alertPrefs={alertPrefs}
            onUpdateAlertPrefs={updateAlertPrefs}
            activeStar={activeStar}
            nextStar={nextStar}
            daysRemaining={todayStarRes?.daysRemaining ?? 0}
            moon={moonToday}
            activeSeason={activeSeason}
            bundle={bundle}
            onBundleUpdated={(next) => {
              setBundle(next);
              try {
                localStorage.setItem(`sama_heritage_bundle_${next.year}`, JSON.stringify(next));
              } catch {
                // ignore storage quota
              }
            }}
          />
        )}
      </div>
    </section>
  );
};
