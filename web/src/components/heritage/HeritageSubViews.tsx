import React, {useEffect, useMemo, useState} from 'react';
import {
  AlertTriangle,
  Bell,
  BookOpen,
  CalendarRange,
  CheckCircle2,
  Edit3,
  History,
  Lock,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Sprout,
  UploadCloud,
} from 'lucide-react';
import {useApp} from '../../context/AppContext';
import {HERITAGE_MEMORY_CATEGORIES} from '../../data/shibamiHeritageData';
import type {
  HeritageAlertPreferences,
  HeritageCalendarBundle,
  HeritageCalendarVersion,
  HeritageMemoryCategory,
  HeritageMemoryEntry,
  HeritageSeasonId,
  HeritageSeasonInfo,
  MoonPhaseInfo,
  ShibamiStar,
  StarValidationReport,
} from '../../types/weather';
import {
  formatMmDdAr,
  isLeapYear,
  validateShibamiStarsCycle,
} from '../../utils/heritageCalendarLogic';

// 1. 28 Stars + "العام الشبامي" Annual Calendar + Year Comparison View

interface StarsAndYearViewProps {
  mode: 'stars' | 'annual_year';
  stars: ShibamiStar[];
  seasons: HeritageSeasonInfo[];
  activeStarId: string;
  nextStarId: string;
  selectedYear: number;
  onYearChange: (y: number) => void;
  onOpenStarDetail: (star: ShibamiStar) => void;
}

export const StarsAndYearView: React.FC<StarsAndYearViewProps> = ({
  mode,
  stars,
  seasons,
  activeStarId,
  nextStarId,
  selectedYear,
  onYearChange,
  onOpenStarDetail,
}) => {
  const [seasonFilter, setSeasonFilter] = useState<'all' | HeritageSeasonId>('all');
  const [searchText, setSearchText] = useState('');
  const [compareYear, setCompareYear] = useState<number>(selectedYear === 2028 ? 2026 : 2028);

  const ordered = useMemo(
    () => [...stars].sort((a, b) => a.orderIndex - b.orderIndex),
    [stars],
  );
  const activeIdx = ordered.findIndex((s) => s.id === activeStarId);

  const filtered = useMemo(() => {
    const q = searchText.trim();
    return ordered.filter((st) => {
      if (seasonFilter !== 'all' && st.seasonId !== seasonFilter) return false;
      if (!q) return true;
      return (
        st.nameAr.includes(q) ||
        st.climateSummaryAr.includes(q) ||
        st.agricultureAr.includes(q) ||
        st.proverbs.some((p) => p.textAr.includes(q))
      );
    });
  }, [ordered, seasonFilter, searchText]);

  const selectedLeap = isLeapYear(selectedYear);
  const compareLeap = isLeapYear(compareYear);

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="rounded-3xl bg-[#FAF4E6] dark:bg-[#182738] border border-[#795238]/20 dark:border-[#C5A46D]/25 p-5 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-heritage text-2xl font-bold text-[#34251B] dark:text-[#F0E5CD]">
              {mode === 'annual_year'
                ? `العام الشبامي الكامل (${selectedYear} م)`
                : 'التقويم النجمي والمواسم الزراعية (28 نجماً)'}
            </h2>
            <p className="text-xs text-[#795238] dark:text-[#D6BD94] mt-0.5">
              التقويم النجمي الزراعي السنوي بدءاً من 1 يناير حتى 31 ديسمبر — وحدة مستقلة للمواسم والنجوم في اليمن.
            </p>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <span className="px-2.5 py-1 rounded-lg bg-[#A87945] text-[#F0E5CD] font-bold">
              الحالي: إطار نحاسي ذهبي
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-[#D6BD94]/70 text-[#34251B] font-bold">
              القادم: رمل دافئ
            </span>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSeasonFilter('all')}
              className={`min-h-[36px] rounded-xl px-3 py-1.5 text-xs font-bold border transition-colors ${
                seasonFilter === 'all'
                  ? 'bg-[#795238] text-[#F0E5CD] border-[#795238]'
                  : 'bg-[#F0E5CD]/60 dark:bg-[#152435] text-[#34251B] dark:text-[#F0E5CD] border-[#795238]/20 dark:border-[#C5A46D]/20'
              }`}
            >
              جميع الفصول (28)
            </button>
            {seasons.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setSeasonFilter(s.id)}
                className={`min-h-[36px] rounded-xl px-3 py-1.5 text-xs font-bold border transition-colors ${
                  seasonFilter === s.id
                    ? 'bg-[#795238] text-[#F0E5CD] border-[#795238]'
                    : 'bg-[#F0E5CD]/60 dark:bg-[#152435] text-[#34251B] dark:text-[#F0E5CD] border-[#795238]/20 dark:border-[#C5A46D]/20'
                }`}
              >
                {s.nameAr}
              </button>
            ))}
          </div>

          <div className="relative min-w-[220px]">
            <Search className="w-4 h-4 text-[#795238] dark:text-[#D6BD94] absolute top-2.5 start-3 pointer-events-none" />
            <input
              type="text"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="ابحث باسم النجم أو الزراعة..."
              className="w-full h-9 rounded-xl bg-white/80 dark:bg-[#152435] border border-[#795238]/25 dark:border-[#C5A46D]/30 ps-9 pe-3 text-xs text-[#34251B] dark:text-[#F0E5CD]"
            />
          </div>
        </div>
      </div>

      {/* Annual Year Comparison Panel */}
      {mode === 'annual_year' && (
        <div className="rounded-3xl bg-[#152435] text-[#F0E5CD] border border-[#C5A46D]/35 p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-heritage text-xl font-bold text-[#C5A46D] flex items-center gap-2">
                <CalendarRange className="w-5 h-5" />
                <span>مقارنة الأعوام الشبامية (سنة بسيطة مقابل كبيسة)</span>
              </h3>
              <p className="text-xs text-[#D6BD94] mt-0.5">
                تغطي النجوم الـ 28 دورة 365 يوماً في السنة البسيطة و366 يوماً في السنة الكبيسة بتمدد نجم الجبهة (22 فبراير – 6 مارس).
              </p>
            </div>

            <div className="flex items-center gap-2 text-xs">
              <label className="flex items-center gap-1.5">
                <span className="text-[#D6BD94]">السنة المختارة:</span>
                <select
                  value={selectedYear}
                  onChange={(e) => onYearChange(Number(e.target.value))}
                  className="rounded-lg bg-white/10 border border-[#C5A46D]/30 px-2.5 py-1 font-bold text-[#F0E5CD]"
                >
                  {[2025, 2026, 2027, 2028].map((y) => (
                    <option key={y} value={y} className="text-slate-900">
                      {y}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex items-center gap-1.5">
                <span className="text-[#D6BD94]">مقارنة مع:</span>
                <select
                  value={compareYear}
                  onChange={(e) => setCompareYear(Number(e.target.value))}
                  className="rounded-lg bg-white/10 border border-[#C5A46D]/30 px-2.5 py-1 font-bold text-[#F0E5CD]"
                >
                  {[2025, 2026, 2027, 2028].map((y) => (
                    <option key={y} value={y} className="text-slate-900">
                      {y}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="rounded-2xl bg-white/5 border border-[#C5A46D]/25 p-4 space-y-1">
              <div className="font-extrabold text-[#C5A46D] tabular-nums">
                عام {selectedYear} م ({selectedLeap ? 'سنة كبيسة — 366 يوماً' : 'سنة بسيطة — 365 يوماً'})
              </div>
              <p className="text-[#D6BD94]">
                مدة نجم الجبهة: {selectedLeap ? '14 يوماً (تشمل 29 فبراير)' : '13 يوماً (حتى 28 فبراير)'} · ختام الهقعة: 14 يوماً.
              </p>
            </div>
            <div className="rounded-2xl bg-white/5 border border-[#C5A46D]/25 p-4 space-y-1">
              <div className="font-extrabold text-[#C5A46D] tabular-nums">
                عام {compareYear} م ({compareLeap ? 'سنة كبيسة — 366 يوماً' : 'سنة بسيطة — 365 يوماً'})
              </div>
              <p className="text-[#D6BD94]">
                مدة نجم الجبهة: {compareLeap ? '14 يوماً (تشمل 29 فبراير)' : '13 يوماً (حتى 28 فبراير)'} · بقية الـ 26 نجماً ثابتة بمعدل 13 يوماً.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* 28 Stars Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {filtered.map((star) => {
          const idx = ordered.findIndex((s) => s.id === star.id);
          const isCurrent = star.id === activeStarId;
          const isNext = star.id === nextStarId;
          const isPast = activeIdx !== -1 && idx < activeIdx;

          return (
            <button
              key={star.id}
              type="button"
              onClick={() => onOpenStarDetail(star)}
              className={`rounded-2xl p-4 text-start border transition-all flex flex-col justify-between gap-3 ${
                isCurrent
                  ? 'bg-[#152435] text-[#F0E5CD] border-2 border-[#C5A46D] shadow-lg'
                  : isNext
                    ? 'bg-[#D6BD94]/70 dark:bg-[#34251B] text-[#34251B] dark:text-[#F0E5CD] border-[#A87945]'
                    : isPast
                      ? 'bg-[#F0E5CD]/45 dark:bg-[#152435]/45 text-[#795238] dark:text-[#D6BD94]/70 border-[#795238]/15 dark:border-[#C5A46D]/15'
                      : 'bg-[#FAF4E6] dark:bg-[#182738] text-[#34251B] dark:text-[#F0E5CD] border-[#795238]/20 dark:border-[#C5A46D]/25 hover:border-[#A87945]'
              }`}
            >
              <div className="flex items-start justify-between gap-2 w-full">
                <div>
                  <span
                    className={`text-[10px] font-extrabold tabular-nums ${
                      isCurrent ? 'text-[#C5A46D]' : 'text-[#A87945] dark:text-[#C5A46D]'
                    }`}
                  >
                    #{star.orderIndex} · {star.seasonAr}
                  </span>
                  <h3 className="font-heritage text-xl font-bold mt-0.5 flex items-center gap-1.5">
                    <span>{star.symbol}</span>
                    <span>{star.nameAr}</span>
                  </h3>
                </div>

                {isCurrent && (
                  <span className="px-2 py-0.5 rounded bg-[#C5A46D] text-[#152435] text-[10px] font-extrabold shrink-0">
                    الحالي
                  </span>
                )}
                {isNext && !isCurrent && (
                  <span className="px-2 py-0.5 rounded bg-[#795238] text-[#F0E5CD] text-[10px] font-extrabold shrink-0">
                    القادم
                  </span>
                )}
                {star.verificationStatus !== 'verified' && (
                  <span className="px-1.5 py-0.5 rounded bg-amber-700 text-white text-[9px] font-bold shrink-0">
                    بيانات غير معتمدة
                  </span>
                )}
              </div>

              <p className="text-[11px] leading-relaxed opacity-85 line-clamp-2">
                {star.climateSummaryAr}
              </p>

              <div className="flex items-center justify-between text-[11px] font-bold pt-2 border-t border-current/10 w-full tabular-nums">
                <span>
                  {formatMmDdAr(star.startMmDd)} – {formatMmDdAr(star.endMmDd)}
                </span>
                <span>{star.durationDays} ي</span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};

// 2. Agricultural Seasons View ("مواسم الأرض")

interface SeasonsViewProps {
  seasons: HeritageSeasonInfo[];
  stars: ShibamiStar[];
  activeSeasonId: HeritageSeasonId;
  onOpenStarDetail: (star: ShibamiStar) => void;
}

export const SeasonsView: React.FC<SeasonsViewProps> = ({
  seasons,
  stars,
  activeSeasonId,
  onOpenStarDetail,
}) => {
  const [selectedSeasonId, setSelectedSeasonId] = useState<HeritageSeasonId>(activeSeasonId);
  const season = seasons.find((s) => s.id === selectedSeasonId) || seasons[0];
  const seasonStars = useMemo(
    () =>
      stars
        .filter((st) => st.seasonId === selectedSeasonId)
        .sort((a, b) => a.orderIndex - b.orderIndex),
    [stars, selectedSeasonId],
  );

  return (
    <div className="space-y-6">
      {/* 4 Seasons Tabs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {seasons.map((s) => {
          const isSelected = s.id === selectedSeasonId;
          const isActive = s.id === activeSeasonId;
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => setSelectedSeasonId(s.id)}
              className={`rounded-2xl p-4 text-start border transition-all ${
                isSelected
                  ? 'bg-[#152435] text-[#F0E5CD] border-[#C5A46D] shadow-md'
                  : 'bg-[#FAF4E6] dark:bg-[#182738] text-[#34251B] dark:text-[#F0E5CD] border-[#795238]/20 dark:border-[#C5A46D]/25 hover:border-[#A87945]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-heritage text-xl font-bold">{s.nameAr}</span>
                {isActive && (
                  <span className="px-2 py-0.5 rounded bg-[#C5A46D] text-[#152435] text-[10px] font-extrabold">
                    الموسم الحالي
                  </span>
                )}
              </div>
              <p className="text-[11px] opacity-80 mt-1">{s.subtitleAr}</p>
            </button>
          );
        })}
      </div>

      {season && (
        <div className="space-y-5">
          {/* Season Overview + 7 Stars */}
          <div className="rounded-3xl bg-[#FAF4E6] dark:bg-[#182738] border border-[#795238]/20 dark:border-[#C5A46D]/25 p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="font-heritage text-2xl font-bold text-[#34251B] dark:text-[#F0E5CD]">
                  {season.nameAr} — {season.subtitleAr}
                </h2>
                <p className="text-xs sm:text-sm text-[#795238] dark:text-[#D6BD94] mt-1 leading-relaxed max-w-3xl">
                  {season.descriptionAr}
                </p>
              </div>
              <div className="rounded-2xl bg-[#34251B] text-[#F0E5CD] px-4 py-2.5 text-xs font-heritage">
                {season.proverbAr}
              </div>
            </div>

            <div className="pt-2">
              <div className="text-xs font-extrabold text-[#795238] dark:text-[#C5A46D] mb-2">
                النجوم السبعة التابعة لهذا الفصل (اضغط لفتح التفاصيل):
              </div>
              <div className="flex flex-wrap gap-2">
                {seasonStars.map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => onOpenStarDetail(st)}
                    className="min-h-[38px] rounded-xl bg-[#F0E5CD] dark:bg-[#152435] border border-[#795238]/25 dark:border-[#C5A46D]/30 px-3.5 py-1.5 text-xs font-bold text-[#34251B] dark:text-[#F0E5CD] hover:border-[#A87945] flex items-center gap-1.5"
                  >
                    <span className="text-[#A87945]">{st.symbol}</span>
                    <span>{st.nameAr}</span>
                    <span className="text-[10px] opacity-75">
                      ({formatMmDdAr(st.startMmDd)})
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Strict Split: Traditional Heritage vs Modern Agronomy */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="rounded-3xl bg-[#34251B] text-[#F0E5CD] border border-[#C5A46D]/35 p-5 space-y-2.5">
              <span className="inline-block px-2.5 py-0.5 rounded bg-[#A87945] text-[10px] font-extrabold">
                موروث زراعي تراثي
              </span>
              <h3 className="font-heritage text-xl font-bold text-[#F0E5CD]">
                الفلاحة الحضرمية التقليدية في {season.nameAr}
              </h3>
              <p className="text-xs sm:text-sm text-[#F0E5CD]/90 leading-relaxed">
                {season.traditionalFarmingAr}
              </p>
              <p className="text-xs text-[#D6BD94] pt-2 border-t border-[#C5A46D]/20">
                <strong className="text-[#C5A46D]">السمة المناخية:</strong> {season.climateCharacteristicsAr}
              </p>
            </div>

            <div className="rounded-3xl bg-[#52664A] text-[#F0E5CD] border border-[#C5A46D]/30 p-5 space-y-2.5">
              <span className="inline-block px-2.5 py-0.5 rounded bg-[#152435] text-[10px] font-extrabold">
                إرشاد زراعي حديث
              </span>
              <h3 className="font-heritage text-xl font-bold text-[#F0E5CD]">
                التوصيات الزراعية المعاصرة
              </h3>
              <p className="text-xs sm:text-sm text-[#F0E5CD]/95 leading-relaxed">
                {season.modernGuidanceAr}
              </p>
              <p className="text-[11px] text-[#F0E5CD]/80 pt-2 border-t border-white/15">
                يُفصل هذا الإرشاد الحديث عن الروايات التراثية لضمان الجمع بين الأصالة والسلامة الزراعية الحديثة.
              </p>
            </div>
          </div>

          {/* Annual Operations Schedule Across All 4 Seasons */}
          <div className="rounded-3xl bg-[#FAF4E6] dark:bg-[#182738] border border-[#795238]/20 dark:border-[#C5A46D]/25 p-5 sm:p-6 space-y-4">
            <h3 className="font-heritage text-xl font-bold text-[#34251B] dark:text-[#F0E5CD] flex items-center gap-2">
              <Sprout className="w-5 h-5 text-[#52664A]" />
              <span>جدول الزراعة والغرس والسقي والحصاد والنخيل على مدار العام</span>
            </h3>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-start border-collapse">
                <thead>
                  <tr className="border-b border-[#795238]/20 dark:border-[#C5A46D]/25 text-[#795238] dark:text-[#C5A46D]">
                    <th className="py-2.5 px-3 text-start font-extrabold">الفصل</th>
                    <th className="py-2.5 px-3 text-start font-extrabold">مواعيد الغرس</th>
                    <th className="py-2.5 px-3 text-start font-extrabold">السقي</th>
                    <th className="py-2.5 px-3 text-start font-extrabold">الحصاد</th>
                    <th className="py-2.5 px-3 text-start font-extrabold">مواسم النخيل</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#795238]/15 dark:divide-[#C5A46D]/15">
                  {seasons.map((row) => (
                    <tr
                      key={row.id}
                      className={
                        row.id === selectedSeasonId
                          ? 'bg-[#D6BD94]/35 dark:bg-[#C5A46D]/10 font-bold'
                          : ''
                      }
                    >
                      <td className="py-3 px-3 font-heritage text-sm font-bold text-[#34251B] dark:text-[#F0E5CD] whitespace-nowrap">
                        {row.nameAr}
                      </td>
                      <td className="py-3 px-3 text-[#34251B] dark:text-[#F0E5CD]">{row.plantingScheduleAr}</td>
                      <td className="py-3 px-3 text-[#34251B] dark:text-[#F0E5CD]">{row.irrigationScheduleAr}</td>
                      <td className="py-3 px-3 text-[#34251B] dark:text-[#F0E5CD]">{row.harvestScheduleAr}</td>
                      <td className="py-3 px-3 text-[#34251B] dark:text-[#F0E5CD]">{row.palmSeasonAr}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// 3. Hadramout Memory Manuscript Encyclopedia ("ذاكرة حضرموت")

interface MemoryEncyclopediaViewProps {
  entries: HeritageMemoryEntry[];
  stars: ShibamiStar[];
  onOpenStarDetail: (star: ShibamiStar) => void;
}

export const MemoryEncyclopediaView: React.FC<MemoryEncyclopediaViewProps> = ({
  entries,
  stars,
  onOpenStarDetail,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<'all' | HeritageMemoryCategory>('all');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim();
    return entries.filter((entry) => {
      if (selectedCategory !== 'all' && entry.category !== selectedCategory) return false;
      if (!q) return true;
      const relatedStar = stars.find((s) => s.id === entry.relatedStarId);
      return (
        entry.titleAr.includes(q) ||
        entry.bodyAr.includes(q) ||
        entry.sourceAr.includes(q) ||
        (relatedStar?.nameAr.includes(q) ?? false)
      );
    });
  }, [entries, selectedCategory, query, stars]);

  return (
    <div className="space-y-5">
      <div className="rounded-3xl bg-[#FAF4E6] dark:bg-[#182738] border border-[#795238]/20 dark:border-[#C5A46D]/25 p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-heritage text-2xl font-bold text-[#34251B] dark:text-[#F0E5CD] flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-[#A87945]" />
              <span>ذاكرة حضرموت — موسوعة الموروث الزمني والزراعي</span>
            </h2>
            <p className="text-xs text-[#795238] dark:text-[#D6BD94] mt-0.5">
              توثيق المخطوطات والأمثال ومواسم الأمطار والنخيل والأودية وطرق الحساب الشبامي
            </p>
          </div>

          <div className="relative min-w-[240px]">
            <Search className="w-4 h-4 text-[#795238] dark:text-[#D6BD94] absolute top-2.5 start-3 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="ابحث بالكلمة أو النجم أو المثل..."
              className="w-full h-9 rounded-xl bg-white/85 dark:bg-[#152435] border border-[#795238]/25 dark:border-[#C5A46D]/30 ps-9 pe-3 text-xs text-[#34251B] dark:text-[#F0E5CD]"
            />
          </div>
        </div>

        {/* All 10 Category Filter Buttons */}
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setSelectedCategory('all')}
            className={`min-h-[34px] rounded-xl px-3 py-1 text-xs font-bold border transition-colors ${
              selectedCategory === 'all'
                ? 'bg-[#795238] text-[#F0E5CD] border-[#795238]'
                : 'bg-[#F0E5CD]/60 dark:bg-[#152435] text-[#34251B] dark:text-[#F0E5CD] border-[#795238]/20 dark:border-[#C5A46D]/20'
            }`}
          >
            الكل ({entries.length})
          </button>
          {HERITAGE_MEMORY_CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategory(cat.id)}
              className={`min-h-[34px] rounded-xl px-3 py-1 text-xs font-bold border transition-colors ${
                selectedCategory === cat.id
                  ? 'bg-[#795238] text-[#F0E5CD] border-[#795238]'
                  : 'bg-[#F0E5CD]/60 dark:bg-[#152435] text-[#34251B] dark:text-[#F0E5CD] border-[#795238]/20 dark:border-[#C5A46D]/20'
              }`}
            >
              {cat.labelAr}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-3xl bg-[#FAF4E6] dark:bg-[#182738] border border-[#795238]/20 p-8 text-center text-sm text-[#795238] dark:text-[#D6BD94]">
          لا توجد نصوص مطابقة للبحث في الذاكرة الحضرمية. جرّب كلمة أخرى.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((entry) => {
            const catLabel =
              HERITAGE_MEMORY_CATEGORIES.find((c) => c.id === entry.category)?.labelAr ||
              entry.category;
            const relatedStar = stars.find((s) => s.id === entry.relatedStarId);

            return (
              <article
                key={entry.id}
                className="rounded-3xl bg-[#FAF4E6] dark:bg-[#182738] border border-[#795238]/20 dark:border-[#C5A46D]/25 p-5 shadow-sm flex flex-col justify-between gap-3"
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="px-2.5 py-0.5 rounded-lg bg-[#795238]/15 dark:bg-[#C5A46D]/20 text-[#795238] dark:text-[#C5A46D] text-[11px] font-bold">
                      {catLabel}
                    </span>
                    {entry.verificationStatus !== 'verified' && (
                      <span className="px-2 py-0.5 rounded bg-amber-700 text-white text-[10px] font-bold">
                        بيانات غير معتمدة
                      </span>
                    )}
                  </div>

                  <h3 className="font-heritage text-xl font-bold text-[#34251B] dark:text-[#F0E5CD]">
                    {entry.titleAr}
                  </h3>
                  <p className="text-xs sm:text-sm text-[#34251B]/90 dark:text-[#F0E5CD]/90 leading-relaxed">
                    {entry.bodyAr}
                  </p>
                </div>

                <div className="pt-3 border-t border-[#795238]/15 dark:border-[#C5A46D]/15 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <span className="text-[#795238] dark:text-[#D6BD94]">
                    المصدر: {entry.sourceAr}
                  </span>
                  {relatedStar && (
                    <button
                      type="button"
                      onClick={() => onOpenStarDetail(relatedStar)}
                      className="rounded-lg bg-[#152435] hover:bg-[#1D334A] text-[#F0E5CD] px-3 py-1 font-bold transition-colors"
                    >
                      نجم {relatedStar.nameAr}
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};

// 4. Heritage Alerts & Admin Calendar Management View

interface AlertsAndAdminProps {
  mode: 'alerts' | 'admin';
  alertPrefs: HeritageAlertPreferences;
  onUpdateAlertPrefs: (next: HeritageAlertPreferences) => void;
  activeStar: ShibamiStar | null;
  nextStar: ShibamiStar | null;
  daysRemaining: number;
  moon: MoonPhaseInfo;
  activeSeason: HeritageSeasonInfo | null;
  bundle: HeritageCalendarBundle;
  onBundleUpdated: (next: HeritageCalendarBundle) => void;
}

const ALERT_OPTIONS: Array<{
  key: keyof HeritageAlertPreferences;
  title: string;
  desc: string;
}> = [
  {key: 'starEntry', title: 'تنبيه دخول نجم جديد', desc: 'إشعار تراثي فور حلول أول يوم في النجم الشبامي'},
  {key: 'starApproaching', title: 'تنبيه اقتراب نجم قادم', desc: 'تنبيه مسبق قبل دخول النجم القادم بيومين'},
  {key: 'starExit', title: 'تنبيه قرب انتهاء النجم الحالي', desc: 'تذكير في الأيام الأخيرة من النجم الحالي'},
  {key: 'seasonStart', title: 'تنبيه بداية كل فصل', desc: 'دخول الشتاء أو الربيع أو الصيف أو الخريف'},
  {key: 'lunarEvents', title: 'تنبيه الأحداث القمرية', desc: 'متابعة منازل القمر وتحولات الشهر الهجري'},
  {key: 'crescentMoon', title: 'تنبيه الهلال', desc: 'تذكير بموعد تحري الهلال وبداية الشهر القمري'},
  {key: 'fullMoon', title: 'تنبيه البدر', desc: 'إشعار عند اكتمال القمر في منتصف الشهر'},
  {key: 'farmingSeason', title: 'تنبيه مواسم الزراعة', desc: 'إشعارات مواعيد التلقيح والحراثة وبذر المحاصيل'},
  {key: 'seasonalRain', title: 'تنبيه مواسم الأمطار', desc: 'تذكير بفترات الغيث التاريخية في الوادي والساحل'},
  {key: 'farmingReminder', title: 'تذكير زراعي موسمي', desc: 'رسائل العناية بالنخيل وتنظيم السقي'},
];

export const HeritageAlertsAndAdminView: React.FC<AlertsAndAdminProps> = ({
  mode,
  alertPrefs,
  onUpdateAlertPrefs,
  activeStar,
  nextStar,
  daysRemaining,
  moon,
  activeSeason,
  bundle,
  onBundleUpdated,
}) => {
  // Admin state (in-memory session unified via AppContext)
  const {adminToken: token, setAdminSessionToken} = useApp();
  const [passcode, setPasscode] = useState('');
  const [confirmPasscode, setConfirmPasscode] = useState('');
  const [needsSetup, setNeedsSetup] = useState(false);
  const [statusLoading, setStatusLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [adminStatus, setAdminStatus] = useState<string | null>(null);
  const [adminVersions, setAdminVersions] = useState<HeritageCalendarVersion[]>([]);
  const [adminValidation, setAdminValidation] = useState<StarValidationReport>(bundle.validation);

  // Star editing form
  const [editingStarId, setEditingStarId] = useState<string>(bundle.stars[0]?.id || '');
  const selectedStar =
    bundle.stars.find((s) => s.id === editingStarId) || bundle.stars[0];

  const [editNameAr, setEditNameAr] = useState(selectedStar?.nameAr || '');
  const [editSymbol, setEditSymbol] = useState(selectedStar?.symbol || '✦');
  const [editOrder, setEditOrder] = useState(selectedStar?.orderIndex || 1);
  const [editStart, setEditStart] = useState(selectedStar?.startMmDd || '01-01');
  const [editEnd, setEditEnd] = useState(selectedStar?.endMmDd || '01-13');
  const [editDuration, setEditDuration] = useState(selectedStar?.durationDays || 13);
  const [editSeasonId, setEditSeasonId] = useState<HeritageSeasonId>(
    selectedStar?.seasonId || 'winter',
  );
  const [editClimate, setEditClimate] = useState(selectedStar?.climateSummaryAr || '');
  const [editFarming, setEditFarming] = useState(selectedStar?.agricultureAr || '');
  const [editSourceRef, setEditSourceRef] = useState(selectedStar?.sourceRefAr || '');
  const [publishNote, setPublishNote] = useState('');

  // New memory entry form
  const [memTitle, setMemTitle] = useState('');
  const [memBody, setMemBody] = useState('');
  const [memCat, setMemCat] = useState<HeritageMemoryCategory>('proverbs');
  const [memSource, setMemSource] = useState('');

  const selectStarToEdit = (st: ShibamiStar) => {
    setEditingStarId(st.id);
    setEditNameAr(st.nameAr);
    setEditSymbol(st.symbol);
    setEditOrder(st.orderIndex);
    setEditStart(st.startMmDd);
    setEditEnd(st.endMmDd);
    setEditDuration(st.durationDays);
    setEditSeasonId(st.seasonId);
    setEditClimate(st.climateSummaryAr);
    setEditFarming(st.agricultureAr);
    setEditSourceRef(st.sourceRefAr);
  };

  const loadAdminState = async (t: string) => {
    const res = await fetch(`/api/heritage/admin/state?year=${bundle.year}`, {
      headers: {Authorization: `Bearer ${t}`},
    });
    if (res.status === 401) {
      setAdminSessionToken(null);
      return;
    }
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data.versions)) setAdminVersions(data.versions);
      if (data.validation) setAdminValidation(data.validation);
    }
  };

  useEffect(() => {
    if (mode !== 'admin') return;
    if (token) {
      setStatusLoading(false);
      loadAdminState(token);
      return;
    }
    setStatusLoading(true);
    fetch('/api/admin/status')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d && typeof d.needsSetup === 'boolean') {
          setNeedsSetup(d.needsSetup);
        }
      })
      .catch(() => {})
      .finally(() => setStatusLoading(false));
  }, [token, mode, bundle.year]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    if (needsSetup) {
      if (passcode.trim().length < 6) {
        setAuthError('يجب أن يتكون رمز المرور من 6 أحرف على الأقل.');
        return;
      }
      if (passcode !== confirmPasscode) {
        setAuthError('كلمتا المرور غير متطابقتين.');
        return;
      }
      const res = await fetch('/api/admin/setup', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({passcode: passcode.trim()}),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || 'تعذر حفظ رمز المرور.');
        if (res.status === 409) setNeedsSetup(false);
        return;
      }
      setNeedsSetup(false);
      setPasscode('');
      setConfirmPasscode('');
      setAdminSessionToken(data.token);
      await loadAdminState(data.token);
      return;
    }

    const res = await fetch('/api/admin/login', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({passcode: passcode.trim()}),
    });
    const data = await res.json();
    if (!res.ok) {
      setAuthError('رمز الدخول غير صحيح، تحقق من رمز الإدارة.');
      return;
    }
    setPasscode('');
    setAdminSessionToken(data.token);
    await loadAdminState(data.token);
  };

  const handleSaveStar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !selectedStar) return;
    setAdminStatus(null);
    const verificationStatus = editSourceRef.trim() ? 'verified' : 'unverified';
    const res = await fetch(`/api/heritage/admin/stars/${encodeURIComponent(selectedStar.id)}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        ...selectedStar,
        nameAr: editNameAr,
        symbol: editSymbol,
        orderIndex: Number(editOrder),
        startMmDd: editStart,
        endMmDd: editEnd,
        durationDays: Number(editDuration),
        seasonId: editSeasonId,
        climateSummaryAr: editClimate,
        agricultureAr: editFarming,
        sourceRefAr: editSourceRef,
        verificationStatus,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      const updatedStars = bundle.stars.map((s) => (s.id === data.star.id ? data.star : s));
      const report = validateShibamiStarsCycle(updatedStars, bundle.year);
      setAdminValidation(report);
      onBundleUpdated({...bundle, stars: updatedStars, validation: report});
      setAdminStatus(
        verificationStatus === 'verified'
          ? 'تم حفظ تعديلات النجم في المسودة بنجاح.'
          : 'تم الحفظ وتم تصنيف النجم كـ «بيانات غير معتمدة» لغياب المرجع.',
      );
      if (data.state?.versions) setAdminVersions(data.state.versions);
    } else {
      setAdminStatus(data.error || 'فشل الحفظ');
    }
  };

  const handlePublishVersion = async () => {
    if (!token) return;
    setAdminStatus(null);
    const res = await fetch('/api/heritage/admin/publish', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({calendarYear: bundle.year, noteAr: publishNote}),
    });
    const data = await res.json();
    if (!res.ok) {
      setAdminStatus(data.error || 'تعذر اعتماد النسخة بسبب أخطاء التحقق.');
      return;
    }
    if (data.bundle) onBundleUpdated(data.bundle);
    if (data.state?.versions) setAdminVersions(data.state.versions);
    if (data.state?.validation) setAdminValidation(data.state.validation);
    setPublishNote('');
    setAdminStatus(`تم اعتماد ونشر النسخة ${data.version?.versionTag} بنجاح.`);
  };

  const handleRestoreVersion = async (versionId: string) => {
    if (!token) return;
    const res = await fetch(`/api/heritage/admin/restore/${encodeURIComponent(versionId)}`, {
      method: 'POST',
      headers: {Authorization: `Bearer ${token}`},
    });
    const data = await res.json();
    if (res.ok && data.bundle) {
      onBundleUpdated(data.bundle);
      if (data.state?.versions) setAdminVersions(data.state.versions);
      if (data.state?.validation) setAdminValidation(data.state.validation);
      setAdminStatus('تمت استعادة النسخة المحفوظة بنجاح.');
    }
  };

  const handleAddMemory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !memTitle.trim() || !memBody.trim()) return;
    const res = await fetch('/api/heritage/admin/memory', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        category: memCat,
        titleAr: memTitle.trim(),
        bodyAr: memBody.trim(),
        sourceAr: memSource.trim(),
      }),
    });
    const data = await res.json();
    if (res.ok && data.entry) {
      onBundleUpdated({
        ...bundle,
        memoryEntries: [data.entry, ...bundle.memoryEntries],
      });
      setMemTitle('');
      setMemBody('');
      setMemSource('');
      setAdminStatus('تمت إضافة المادة التراثية إلى ذاكرة حضرموت.');
    }
  };

  if (mode === 'alerts') {
    const activePreview: Array<{title: string; body: string}> = [];
    if (alertPrefs.starEntry && activeStar) {
      activePreview.push({
        title: `نجم ${activeStar.nameAr} نشط الآن`,
        body: `بدأ في ${formatMmDdAr(activeStar.startMmDd)} وينتهي في ${formatMmDdAr(activeStar.endMmDd)}.`,
      });
    }
    if (alertPrefs.starApproaching && nextStar && daysRemaining <= 3) {
      activePreview.push({
        title: `اقترب دخول نجم ${nextStar.nameAr}`,
        body: `متبقي ${daysRemaining + 1} أيام على طلوع النجم القادم في ${formatMmDdAr(nextStar.startMmDd)}.`,
      });
    }
    if (alertPrefs.lunarEvents) {
      activePreview.push({
        title: `طور القمر اليوم: ${moon.nameAr}`,
        body: `نسبة الإضاءة ${moon.illuminationPct}% — الهلال القادم ${moon.nextCrescentIso} والبدر ${moon.nextFullIso}.`,
      });
    }
    if (alertPrefs.farmingSeason && activeSeason && activeStar) {
      activePreview.push({
        title: `توجيه زراعي (${activeSeason.nameAr})`,
        body: activeStar.agricultureAr,
      });
    }

    return (
      <div className="space-y-6">
        <div className="rounded-3xl bg-[#FAF4E6] dark:bg-[#182738] border border-[#795238]/20 dark:border-[#C5A46D]/25 p-5 sm:p-6 space-y-4">
          <div>
            <h2 className="font-heritage text-2xl font-bold text-[#34251B] dark:text-[#F0E5CD] flex items-center gap-2">
              <Bell className="w-5 h-5 text-[#A87945]" />
              <span>التنبيهات التراثية والفلكية المستقلة</span>
            </h2>
            <p className="text-xs text-[#795238] dark:text-[#D6BD94] mt-0.5">
              فعّل أو أوقف التنبيهات الخاصة بنجوم التقويم الشبامي والأحداث القمرية والمواسم الزراعية.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {ALERT_OPTIONS.map((opt) => {
              const enabled = alertPrefs[opt.key];
              return (
                <button
                  key={opt.key}
                  type="button"
                  role="switch"
                  aria-checked={enabled}
                  onClick={() =>
                    onUpdateAlertPrefs({...alertPrefs, [opt.key]: !enabled})
                  }
                  className={`rounded-2xl p-4 text-start border transition-all flex items-center justify-between gap-3 ${
                    enabled
                      ? 'bg-[#F0E5CD]/80 dark:bg-[#152435] border-[#A87945] text-[#34251B] dark:text-[#F0E5CD]'
                      : 'bg-white/50 dark:bg-[#152435]/40 border-[#795238]/15 dark:border-[#C5A46D]/15 text-[#795238] dark:text-[#D6BD94]/70'
                  }`}
                >
                  <div>
                    <div className="text-xs sm:text-sm font-extrabold">{opt.title}</div>
                    <div className="text-[11px] opacity-80 mt-0.5">{opt.desc}</div>
                  </div>
                  <div
                    className={`w-11 h-6 rounded-full p-0.5 transition-colors shrink-0 ${
                      enabled ? 'bg-[#52664A]' : 'bg-[#795238]/30'
                    }`}
                  >
                    <div
                      className={`w-5 h-5 rounded-full bg-[#F0E5CD] transition-transform ${
                        enabled ? '-translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Live Preview of Today's Active Heritage Notifications */}
        <div className="rounded-3xl bg-[#152435] text-[#F0E5CD] border border-[#C5A46D]/35 p-5 sm:p-6 space-y-3">
          <h3 className="font-heritage text-xl font-bold text-[#C5A46D] flex items-center gap-2">
            <Sparkles className="w-5 h-5" />
            <span>التنبيهات النشطة حالياً بناءً على تفضيلاتك</span>
          </h3>
          {activePreview.length === 0 ? (
            <p className="text-xs text-[#D6BD94]">جميع التنبيهات التراثية متوقفة حالياً.</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {activePreview.map((item, idx) => (
                <div
                  key={idx}
                  className="rounded-2xl bg-white/5 border border-[#C5A46D]/20 p-4 space-y-1 text-xs"
                >
                  <div className="font-extrabold text-[#C5A46D]">{item.title}</div>
                  <p className="text-[#F0E5CD]/90 leading-relaxed">{item.body}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  // ADMIN CONSOLE MODE
  if (!token) {
    return (
      <div className="max-w-lg mx-auto rounded-3xl bg-[#FAF4E6] dark:bg-[#182738] border border-[#795238]/25 dark:border-[#C5A46D]/35 p-6 shadow-md space-y-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-[#152435] text-[#C5A46D] flex items-center justify-center">
            <Lock className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-heritage text-xl font-bold text-[#34251B] dark:text-[#F0E5CD]">
              {needsSetup
                ? 'إعداد رمز دخول المطور والإدارة'
                : 'إدارة التقويم النجمي وقاعدة البيانات المستقلة'}
            </h2>
            <p className="text-xs text-[#795238] dark:text-[#D6BD94]">
              {needsSetup
                ? 'عيّن رمز دخول خاصاً بك لحماية لوحة التحكم والتقويم النجمي'
                : 'سجّل دخولك لتعديل النجوم والتحقق من التسلسل الزمني ونشر النسخ المعتمدة'}
            </p>
          </div>
        </div>

        <form onSubmit={handleLogin} className="space-y-3">
          <label className="block text-xs font-bold text-[#34251B] dark:text-[#F0E5CD]">
            {needsSetup ? 'رمز الدخول الجديد (6 أحرف على الأقل)' : 'رمز مرور الإدارة'}
            <input
              type="password"
              value={passcode}
              onChange={(e) => setPasscode(e.target.value)}
              placeholder="أدخل رمز الإدارة..."
              className="mt-1 w-full h-10 rounded-xl bg-white dark:bg-[#152435] border border-[#795238]/30 dark:border-[#C5A46D]/30 px-3 text-xs text-[#34251B] dark:text-[#F0E5CD]"
              required
            />
          </label>
          {needsSetup && (
            <label className="block text-xs font-bold text-[#34251B] dark:text-[#F0E5CD]">
              تأكيد رمز الدخول
              <input
                type="password"
                value={confirmPasscode}
                onChange={(e) => setConfirmPasscode(e.target.value)}
                placeholder="أعد إدخال رمز الإدارة..."
                className="mt-1 w-full h-10 rounded-xl bg-white dark:bg-[#152435] border border-[#795238]/30 dark:border-[#C5A46D]/30 px-3 text-xs text-[#34251B] dark:text-[#F0E5CD]"
                required
              />
            </label>
          )}
          {authError && <div className="text-xs font-bold text-red-600">{authError}</div>}
          <button
            type="submit"
            disabled={statusLoading}
            className="w-full min-h-[42px] rounded-xl bg-[#795238] hover:bg-[#5E3E29] disabled:opacity-60 text-[#F0E5CD] text-xs font-extrabold transition-colors"
          >
            {needsSetup ? 'حفظ الرمز وفتح لوحة الإدارة' : 'فتح لوحة إدارة التقويم'}
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Validation Status Card */}
      <div className="rounded-3xl bg-[#152435] text-[#F0E5CD] border border-[#C5A46D]/35 p-5 sm:p-6 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-heritage text-2xl font-bold text-[#C5A46D]">
              محرك التحقق من صحة التقويم الشبامي
            </h2>
            <p className="text-xs text-[#D6BD94]">
              قاعدة بيانات مستقلة: <span className="font-mono">sama_heritage.db</span> · إجمالي الأيام المغطاة:{' '}
              <span className="tabular-nums font-bold">{adminValidation.totalDays}</span> يوماً
            </p>
          </div>
          <div className="flex items-center gap-2">
            {adminValidation.valid ? (
              <span className="inline-flex items-center gap-1.5 rounded-xl bg-[#52664A] px-3 py-1.5 text-xs font-bold text-[#F0E5CD]">
                <CheckCircle2 className="w-4 h-4" />
                سليم: لا توجد فجوات ولا تداخلات
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-xl bg-red-900/70 border border-red-400/50 px-3 py-1.5 text-xs font-bold text-red-100">
                <AlertTriangle className="w-4 h-4" />
                يوجد {adminValidation.errorsAr.length} خطأ يمنع النشر
              </span>
            )}
          </div>
        </div>

        {adminValidation.errorsAr.length > 0 && (
          <ul className="text-xs text-red-200 list-disc ps-5 space-y-1">
            {adminValidation.errorsAr.map((err, i) => (
              <li key={i}>{err}</li>
            ))}
          </ul>
        )}
        {adminValidation.warningsAr.length > 0 && (
          <ul className="text-xs text-amber-200 list-disc ps-5 space-y-1">
            {adminValidation.warningsAr.map((w, i) => (
              <li key={i}>{w}</li>
            ))}
          </ul>
        )}
        {adminStatus && (
          <div className="rounded-xl bg-[#A87945]/30 border border-[#C5A46D]/40 px-3.5 py-2 text-xs font-bold text-[#F0E5CD]">
            {adminStatus}
          </div>
        )}
      </div>

      {/* Edit Star Form + Publish */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <form
          onSubmit={handleSaveStar}
          className="lg:col-span-7 rounded-3xl bg-[#FAF4E6] dark:bg-[#182738] border border-[#795238]/20 dark:border-[#C5A46D]/25 p-5 space-y-4 text-xs"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-heritage text-xl font-bold text-[#34251B] dark:text-[#F0E5CD] flex items-center gap-2">
              <Edit3 className="w-4 h-4 text-[#A87945]" />
              <span>تعديل بيانات النجم الشبامي</span>
            </h3>
            <select
              value={editingStarId}
              onChange={(e) => {
                const found = bundle.stars.find((s) => s.id === e.target.value);
                if (found) selectStarToEdit(found);
              }}
              aria-label="اختر النجم للتعديل"
              className="h-9 rounded-xl bg-white dark:bg-[#152435] border border-[#795238]/30 dark:border-[#C5A46D]/30 px-3 font-bold text-[#34251B] dark:text-[#F0E5CD]"
            >
              {bundle.stars.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.orderIndex}. {s.nameAr}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <label className="font-bold text-[#34251B] dark:text-[#F0E5CD]">
              الاسم
              <input
                type="text"
                value={editNameAr}
                onChange={(e) => setEditNameAr(e.target.value)}
                className="mt-1 w-full h-9 rounded-lg bg-white dark:bg-[#152435] border border-[#795238]/25 px-2.5"
              />
            </label>
            <label className="font-bold text-[#34251B] dark:text-[#F0E5CD]">
              الرمز
              <input
                type="text"
                value={editSymbol}
                onChange={(e) => setEditSymbol(e.target.value)}
                className="mt-1 w-full h-9 rounded-lg bg-white dark:bg-[#152435] border border-[#795238]/25 px-2.5"
              />
            </label>
            <label className="font-bold text-[#34251B] dark:text-[#F0E5CD]">
              الترتيب
              <input
                type="number"
                min={1}
                max={28}
                value={editOrder}
                onChange={(e) => setEditOrder(Number(e.target.value))}
                className="mt-1 w-full h-9 rounded-lg bg-white dark:bg-[#152435] border border-[#795238]/25 px-2.5 tabular-nums"
              />
            </label>
            <label className="font-bold text-[#34251B] dark:text-[#F0E5CD]">
              المدة (أيام)
              <input
                type="number"
                min={1}
                max={30}
                value={editDuration}
                onChange={(e) => setEditDuration(Number(e.target.value))}
                className="mt-1 w-full h-9 rounded-lg bg-white dark:bg-[#152435] border border-[#795238]/25 px-2.5 tabular-nums"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="font-bold text-[#34251B] dark:text-[#F0E5CD]">
              تاريخ الدخول (MM-DD)
              <input
                type="text"
                value={editStart}
                onChange={(e) => setEditStart(e.target.value)}
                className="mt-1 w-full h-9 rounded-lg bg-white dark:bg-[#152435] border border-[#795238]/25 px-2.5 tabular-nums"
              />
            </label>
            <label className="font-bold text-[#34251B] dark:text-[#F0E5CD]">
              تاريخ الخروج (MM-DD)
              <input
                type="text"
                value={editEnd}
                onChange={(e) => setEditEnd(e.target.value)}
                className="mt-1 w-full h-9 rounded-lg bg-white dark:bg-[#152435] border border-[#795238]/25 px-2.5 tabular-nums"
              />
            </label>
            <label className="font-bold text-[#34251B] dark:text-[#F0E5CD]">
              الفصل
              <select
                value={editSeasonId}
                onChange={(e) => setEditSeasonId(e.target.value as HeritageSeasonId)}
                className="mt-1 w-full h-9 rounded-lg bg-white dark:bg-[#152435] border border-[#795238]/25 px-2.5"
              >
                <option value="winter">الشتاء</option>
                <option value="spring">الربيع</option>
                <option value="summer">الصيف</option>
                <option value="autumn">الخريف</option>
              </select>
            </label>
          </div>

          <label className="block font-bold text-[#34251B] dark:text-[#F0E5CD]">
            ملخص المناخ التراثي
            <textarea
              rows={2}
              value={editClimate}
              onChange={(e) => setEditClimate(e.target.value)}
              className="mt-1 w-full rounded-lg bg-white dark:bg-[#152435] border border-[#795238]/25 p-2.5"
            />
          </label>

          <label className="block font-bold text-[#34251B] dark:text-[#F0E5CD]">
            بيانات الزراعة التقليدية
            <textarea
              rows={2}
              value={editFarming}
              onChange={(e) => setEditFarming(e.target.value)}
              className="mt-1 w-full rounded-lg bg-white dark:bg-[#152435] border border-[#795238]/25 p-2.5"
            />
          </label>

          <label className="block font-bold text-[#34251B] dark:text-[#F0E5CD]">
            المرجع الموثق (تركه فارغاً يضع علامة «بيانات غير معتمدة»)
            <input
              type="text"
              value={editSourceRef}
              onChange={(e) => setEditSourceRef(e.target.value)}
              className="mt-1 w-full h-9 rounded-lg bg-white dark:bg-[#152435] border border-[#795238]/25 px-2.5"
            />
          </label>

          <button
            type="submit"
            className="min-h-[40px] rounded-xl bg-[#795238] hover:bg-[#5E3E29] text-[#F0E5CD] px-5 py-2 text-xs font-extrabold transition-colors"
          >
            حفظ تعديلات النجم في المسودة
          </button>
        </form>

        {/* Publish & Version History + Add Memory Entry */}
        <div className="lg:col-span-5 space-y-5 text-xs">
          <div className="rounded-3xl bg-[#FAF4E6] dark:bg-[#182738] border border-[#795238]/20 dark:border-[#C5A46D]/25 p-5 space-y-3">
            <h3 className="font-heritage text-xl font-bold text-[#34251B] dark:text-[#F0E5CD] flex items-center gap-2">
              <UploadCloud className="w-4 h-4 text-[#A87945]" />
              <span>اعتماد ونشر نسخة التقويم</span>
            </h3>
            <input
              type="text"
              value={publishNote}
              onChange={(e) => setPublishNote(e.target.value)}
              placeholder="ملاحظة الاعتماد السنوي (اختياري)..."
              className="w-full h-9 rounded-xl bg-white dark:bg-[#152435] border border-[#795238]/25 px-3"
            />
            <button
              type="button"
              onClick={handlePublishVersion}
              className="w-full min-h-[40px] rounded-xl bg-[#52664A] hover:bg-[#41523A] text-[#F0E5CD] font-extrabold transition-colors"
            >
              اعتماد النسخة وحفظ لقطة احتياطية
            </button>

            <div className="pt-2 border-t border-[#795238]/15 space-y-2">
              <div className="font-bold text-[#795238] dark:text-[#C5A46D] flex items-center gap-1.5">
                <History className="w-3.5 h-3.5" />
                <span>سجل النسخ المعتمدة ({adminVersions.length})</span>
              </div>
              {adminVersions.map((ver) => (
                <div
                  key={ver.id}
                  className="rounded-xl bg-[#F0E5CD]/60 dark:bg-[#152435] p-2.5 flex items-center justify-between gap-2"
                >
                  <div>
                    <div className="font-bold text-[#34251B] dark:text-[#F0E5CD]">
                      {ver.versionTag} ({ver.calendarYear})
                    </div>
                    <div className="text-[10px] text-[#795238] dark:text-[#D6BD94]">
                      {ver.noteAr}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRestoreVersion(ver.id)}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#795238] text-[#F0E5CD] px-2.5 py-1 text-[10px] font-bold hover:bg-[#5E3E29]"
                  >
                    <RotateCcw className="w-3 h-3" />
                    استعادة
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Add Memory Entry */}
          <form
            onSubmit={handleAddMemory}
            className="rounded-3xl bg-[#FAF4E6] dark:bg-[#182738] border border-[#795238]/20 dark:border-[#C5A46D]/25 p-5 space-y-3"
          >
            <h3 className="font-heritage text-xl font-bold text-[#34251B] dark:text-[#F0E5CD] flex items-center gap-2">
              <Plus className="w-4 h-4 text-[#A87945]" />
              <span>إضافة مادة إلى ذاكرة حضرموت</span>
            </h3>
            <select
              value={memCat}
              onChange={(e) => setMemCat(e.target.value as HeritageMemoryCategory)}
              className="w-full h-9 rounded-xl bg-white dark:bg-[#152435] border border-[#795238]/25 px-3"
            >
              {HERITAGE_MEMORY_CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.labelAr}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={memTitle}
              onChange={(e) => setMemTitle(e.target.value)}
              placeholder="عنوان المثل أو المروية..."
              className="w-full h-9 rounded-xl bg-white dark:bg-[#152435] border border-[#795238]/25 px-3"
              required
            />
            <textarea
              rows={2}
              value={memBody}
              onChange={(e) => setMemBody(e.target.value)}
              placeholder="نص المعلومة أو الرواية التراثية..."
              className="w-full rounded-xl bg-white dark:bg-[#152435] border border-[#795238]/25 p-2.5"
              required
            />
            <input
              type="text"
              value={memSource}
              onChange={(e) => setMemSource(e.target.value)}
              placeholder="المصدر الموثق..."
              className="w-full h-9 rounded-xl bg-white dark:bg-[#152435] border border-[#795238]/25 px-3"
            />
            <button
              type="submit"
              className="w-full min-h-[38px] rounded-xl bg-[#A87945] hover:bg-[#8E6538] text-[#F0E5CD] font-extrabold transition-colors"
            >
              حفظ في ذاكرة حضرموت
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
