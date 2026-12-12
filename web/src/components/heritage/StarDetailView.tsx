import React, {useState} from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CloudSun,
  Compass,
  Droplets,
  ScrollText,
  Sparkles,
  Sprout,
  Thermometer,
  Wind,
} from 'lucide-react';
import type {ShibamiStar, WeatherBundle} from '../../types/weather';
import {formatMmDdAr} from '../../utils/heritageCalendarLogic';

interface StarDetailViewProps {
  star: ShibamiStar;
  allStars: ShibamiStar[];
  activeStarId: string;
  dayInStar?: number;
  daysRemaining?: number;
  liveWeather: WeatherBundle | null;
  onSelectStar: (star: ShibamiStar) => void;
  onBack: () => void;
}

export const StarDetailView: React.FC<StarDetailViewProps> = ({
  star,
  allStars,
  activeStarId,
  dayInStar,
  daysRemaining,
  liveWeather,
  onSelectStar,
  onBack,
}) => {
  const [showAncestorsStory, setShowAncestorsStory] = useState(false);

  const prevStar = allStars.find((s) => s.id === star.prevStarId);
  const nextStar = allStars.find((s) => s.id === star.nextStarId);
  const isCurrent = star.id === activeStarId;

  const progressPct =
    isCurrent && dayInStar
      ? Math.min(100, Math.round((dayInStar / Math.max(1, star.durationDays)) * 100))
      : 0;

  const todayForecast = liveWeather?.daily?.[0];

  return (
    <div className="space-y-5">
      {/* Top Return & Prev/Next Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[40px] inline-flex items-center gap-2 rounded-xl bg-[#FAF4E6] dark:bg-[#182738] border border-[#795238]/25 dark:border-[#C5A46D]/30 px-4 py-2 text-xs font-bold text-[#34251B] dark:text-[#F0E5CD] hover:border-[#A87945] transition-colors"
        >
          <ArrowRight className="w-4 h-4" />
          <span>العودة لقائمة النجوم الشبامية</span>
        </button>

        <div className="flex items-center gap-2">
          {prevStar && (
            <button
              type="button"
              onClick={() => onSelectStar(prevStar)}
              className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl bg-[#FAF4E6] dark:bg-[#182738] border border-[#795238]/20 dark:border-[#C5A46D]/25 px-3 py-1.5 text-xs font-bold text-[#34251B] dark:text-[#F0E5CD] hover:border-[#A87945]"
            >
              <ArrowRight className="w-3.5 h-3.5" />
              <span>السابق: {prevStar.nameAr}</span>
            </button>
          )}
          {nextStar && (
            <button
              type="button"
              onClick={() => onSelectStar(nextStar)}
              className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl bg-[#FAF4E6] dark:bg-[#182738] border border-[#795238]/20 dark:border-[#C5A46D]/25 px-3 py-1.5 text-xs font-bold text-[#34251B] dark:text-[#F0E5CD] hover:border-[#A87945]"
            >
              <span>التالي: {nextStar.nameAr}</span>
              <ArrowLeft className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Hero Header Card */}
      <div className="rounded-3xl bg-[#152435] text-[#F0E5CD] border border-[#C5A46D]/40 p-6 shadow-xl relative overflow-hidden">
        <div className="heritage-shibam-pattern absolute inset-0 pointer-events-none opacity-40" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="px-2.5 py-1 rounded-lg bg-[#A87945] text-[#F0E5CD] font-extrabold tabular-nums">
                النجم رقم {star.orderIndex} من 28
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-white/10 text-[#D6BD94] font-bold">
                {star.seasonAr}
              </span>
              {star.verificationStatus !== 'verified' && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-900/60 border border-amber-400/40 text-amber-200 font-bold">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  بيانات غير معتمدة
                </span>
              )}
            </div>

            <h1 className="font-heritage text-3xl sm:text-4xl leading-[1.55] font-bold text-[#F0E5CD] flex items-center gap-3 pt-1">
              <span className="text-[#C5A46D]">{star.symbol}</span>
              <span>نجم {star.nameAr}</span>
            </h1>

            <p className="text-sm text-[#D6BD94] max-w-2xl leading-relaxed">
              {star.climateSummaryAr}
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2.5 shrink-0 text-center">
            <div className="rounded-2xl bg-white/5 border border-[#C5A46D]/25 p-3">
              <div className="text-[10px] text-[#D6BD94]">الدخول</div>
              <div className="text-xs sm:text-sm font-extrabold text-[#F0E5CD] mt-0.5">
                {formatMmDdAr(star.startMmDd)}
              </div>
            </div>
            <div className="rounded-2xl bg-white/5 border border-[#C5A46D]/25 p-3">
              <div className="text-[10px] text-[#D6BD94]">الخروج</div>
              <div className="text-xs sm:text-sm font-extrabold text-[#F0E5CD] mt-0.5">
                {formatMmDdAr(star.endMmDd)}
              </div>
            </div>
            <div className="rounded-2xl bg-white/5 border border-[#C5A46D]/25 p-3">
              <div className="text-[10px] text-[#D6BD94]">المدة</div>
              <div className="text-xs sm:text-sm font-extrabold text-[#C5A46D] mt-0.5 tabular-nums">
                {star.durationDays} يوماً
              </div>
            </div>
          </div>
        </div>

        {isCurrent && dayInStar !== undefined && (
          <div className="relative z-10 mt-5 pt-4 border-t border-[#C5A46D]/20 space-y-2">
            <div className="flex items-center justify-between text-xs font-bold">
              <span className="text-[#C5A46D]">النجم النشط اليوم</span>
              <span className="tabular-nums text-[#F0E5CD]">
                مضى {dayInStar} يوم · متبقي {daysRemaining ?? 0} يوم ({progressPct}%)
              </span>
            </div>
            <div className="w-full h-2.5 rounded-full bg-white/10 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-l from-[#C5A46D] to-[#A87945]"
                style={{width: `${progressPct}%`}}
              />
            </div>
          </div>
        )}
      </div>

      {/* Heritage vs Live Weather Comparison Panel (Strictly Separated & Badged) */}
      <div className="rounded-3xl bg-[#FAF4E6] dark:bg-[#182738] border border-[#795238]/25 dark:border-[#C5A46D]/30 p-5 sm:p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-heritage text-xl font-bold text-[#34251B] dark:text-[#F0E5CD] flex items-center gap-2">
            <CloudSun className="w-5 h-5 text-[#A87945]" />
            <span>مقارنة الموروث الشبامي بالرصد والتوقع الجوي</span>
          </h2>
          <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-bold">
            <span className="px-2 py-0.5 rounded bg-[#795238] text-[#F0E5CD]">موروث تراثي</span>
            <span className="px-2 py-0.5 rounded bg-[#A87945] text-[#F0E5CD]">متوسطات تاريخية</span>
            <span className="px-2 py-0.5 rounded bg-[#152435] text-[#F0E5CD]">رصد حالي</span>
            <span className="px-2 py-0.5 rounded bg-[#52664A] text-[#F0E5CD]">توقعات جوية</span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 text-xs">
          <div className="rounded-2xl bg-[#F0E5CD]/65 dark:bg-[#152435]/70 border border-[#795238]/20 dark:border-[#C5A46D]/20 p-4 space-y-1.5">
            <span className="inline-block px-2 py-0.5 rounded bg-[#795238] text-[#F0E5CD] text-[10px] font-bold">
              موروث تراثي
            </span>
            <div className="font-bold text-[#34251B] dark:text-[#F0E5CD]">ملامح النجم التقليدية</div>
            <p className="text-[#795238] dark:text-[#D6BD94] leading-relaxed">{star.tempProfileAr}</p>
          </div>

          <div className="rounded-2xl bg-[#F0E5CD]/65 dark:bg-[#152435]/70 border border-[#795238]/20 dark:border-[#C5A46D]/20 p-4 space-y-1.5">
            <span className="inline-block px-2 py-0.5 rounded bg-[#A87945] text-[#F0E5CD] text-[10px] font-bold">
              متوسطات تاريخية
            </span>
            <div className="font-bold text-[#34251B] dark:text-[#F0E5CD]">المعدل المناخي للنجم</div>
            <div dir="ltr" className="inline-block text-lg font-extrabold tabular-nums text-[#34251B] dark:text-[#C5A46D]">
              {star.avgHighC}° / {star.avgLowC}°C
            </div>
            <p className="text-[#795238] dark:text-[#D6BD94]">{star.rainProfileAr}</p>
          </div>

          <div className="rounded-2xl bg-[#F0E5CD]/65 dark:bg-[#152435]/70 border border-[#795238]/20 dark:border-[#C5A46D]/20 p-4 space-y-1.5">
            <span className="inline-block px-2 py-0.5 rounded bg-[#152435] text-[#F0E5CD] text-[10px] font-bold">
              رصد حالي
            </span>
            <div className="font-bold text-[#34251B] dark:text-[#F0E5CD]">
              {liveWeather?.city.nameAr ?? 'اليمن'} الآن
            </div>
            <div dir="ltr" className="inline-block text-lg font-extrabold tabular-nums text-[#34251B] dark:text-[#F0E5CD]">
              {liveWeather && liveWeather.current.tempC !== null
                ? `${Math.round(liveWeather.current.tempC)}°C`
                : '--'}
            </div>
            <p className="text-[#795238] dark:text-[#D6BD94] tabular-nums">
              {liveWeather
                ? `رطوبة ${liveWeather.current.humidity !== null ? `${liveWeather.current.humidity}%` : '--'} · رياح ${liveWeather.current.windSpeedKmh !== null ? `${Math.round(liveWeather.current.windSpeedKmh)} كم/س` : '--'}`
                : 'بانتظار تحديث الرصد الحي'}
            </p>
          </div>

          <div className="rounded-2xl bg-[#F0E5CD]/65 dark:bg-[#152435]/70 border border-[#795238]/20 dark:border-[#C5A46D]/20 p-4 space-y-1.5">
            <span className="inline-block px-2 py-0.5 rounded bg-[#52664A] text-[#F0E5CD] text-[10px] font-bold">
              توقعات جوية
            </span>
            <div className="font-bold text-[#34251B] dark:text-[#F0E5CD]">توقع النماذج لليوم</div>
            <div dir="ltr" className="inline-block text-lg font-extrabold tabular-nums text-[#34251B] dark:text-[#F0E5CD]">
              {todayForecast && todayForecast.highC !== null && todayForecast.lowC !== null
                ? `${Math.round(todayForecast.highC)}° / ${Math.round(todayForecast.lowC)}°C`
                : '--'}
            </div>
            <p className="text-[#795238] dark:text-[#D6BD94] tabular-nums">
              {todayForecast
                ? `فرصة هطول ${todayForecast.precipProbability !== null ? `${todayForecast.precipProbability}%` : '--'} (${todayForecast.precipSumMm !== null ? `${todayForecast.precipSumMm} مم` : '--'})`
                : 'توقعات النماذج غير محملة'}
            </p>
          </div>
        </div>

        <p className="text-[11px] text-[#795238] dark:text-[#D6BD94] pt-2 border-t border-[#795238]/15 dark:border-[#C5A46D]/15">
          تنويه علمي وتراثي: بيانات النجوم الشبامية توثق الموروث المناخي والإيقاع الزراعي التاريخي في حضرموت، ولا تُعد تنبؤاً جوياً قطعياً بديلاً عن نشرات الأرصاد.
        </p>
      </div>

      {/* Climate Features + Earth & Wadi State */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="rounded-3xl bg-[#FAF4E6] dark:bg-[#182738] border border-[#795238]/20 dark:border-[#C5A46D]/25 p-5 space-y-3">
          <h3 className="font-heritage text-xl font-bold text-[#34251B] dark:text-[#F0E5CD] flex items-center gap-2">
            <Thermometer className="w-5 h-5 text-[#A87945]" />
            <span>السمات المناخية المعتادة في النجم</span>
          </h3>
          <div className="space-y-2.5 text-xs">
            <div className="flex items-start gap-2.5">
              <Thermometer className="w-4 h-4 text-[#795238] dark:text-[#C5A46D] shrink-0 mt-0.5" />
              <div>
                <div className="font-bold text-[#34251B] dark:text-[#F0E5CD]">الحرارة</div>
                <div className="text-[#795238] dark:text-[#D6BD94]">{star.tempProfileAr}</div>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <Wind className="w-4 h-4 text-[#795238] dark:text-[#C5A46D] shrink-0 mt-0.5" />
              <div>
                <div className="font-bold text-[#34251B] dark:text-[#F0E5CD]">الرياح</div>
                <div className="text-[#795238] dark:text-[#D6BD94]">{star.windProfileAr}</div>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <Droplets className="w-4 h-4 text-[#795238] dark:text-[#C5A46D] shrink-0 mt-0.5" />
              <div>
                <div className="font-bold text-[#34251B] dark:text-[#F0E5CD]">الأمطار والرطوبة</div>
                <div className="text-[#795238] dark:text-[#D6BD94]">
                  {star.rainProfileAr} · {star.humidityProfileAr}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="rounded-3xl bg-[#FAF4E6] dark:bg-[#182738] border border-[#795238]/20 dark:border-[#C5A46D]/25 p-5 space-y-3">
          <h3 className="font-heritage text-xl font-bold text-[#34251B] dark:text-[#F0E5CD] flex items-center gap-2">
            <Compass className="w-5 h-5 text-[#52664A] dark:text-[#C5A46D]" />
            <span>حالة الأرض والطبيعة والأودية</span>
          </h3>
          <p className="text-xs sm:text-sm text-[#34251B]/90 dark:text-[#F0E5CD]/90 leading-relaxed">
            {star.natureAndWadiAr}
          </p>
          <div className="rounded-2xl bg-[#52664A]/15 dark:bg-[#52664A]/25 border border-[#52664A]/30 p-3.5 text-xs">
            <div className="font-bold text-[#34251B] dark:text-[#F0E5CD] mb-1">
              المعرفة الشعبية المرتبطة بالنجم
            </div>
            <p className="text-[#34251B]/85 dark:text-[#D6BD94] leading-relaxed">{star.folkLoreAr}</p>
          </div>
        </div>
      </div>

      {/* Traditional Agriculture & Palm Care */}
      <div className="rounded-3xl bg-[#FAF4E6] dark:bg-[#182738] border border-[#795238]/20 dark:border-[#C5A46D]/25 p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-heritage text-xl font-bold text-[#34251B] dark:text-[#F0E5CD] flex items-center gap-2">
            <Sprout className="w-5 h-5 text-[#52664A]" />
            <span>الزراعة التقليدية ورعاية النخيل في نجم {star.nameAr}</span>
          </h3>
          <span className="text-[11px] font-bold text-[#52664A] dark:text-[#C5A46D]">
            إرشاد فلاحي تراثي حضرمي
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 text-xs">
          {[
            {title: 'الأعمال الزراعية العامة', value: star.agricultureAr},
            {title: 'الغرس والبذر', value: star.plantingAr},
            {title: 'السقي وتنظيم الماء', value: star.irrigationAr},
            {title: 'الحصاد والجني', value: star.harvestAr},
            {title: 'رعاية النخيل', value: star.palmCareAr},
            {title: 'توصيات المحاصيل', value: star.cropRecommendationsAr},
          ].map((box) => (
            <div
              key={box.title}
              className="rounded-2xl bg-[#F0E5CD]/60 dark:bg-[#152435]/65 border border-[#795238]/15 dark:border-[#C5A46D]/20 p-3.5"
            >
              <div className="font-extrabold text-[#795238] dark:text-[#C5A46D] mb-1">
                {box.title}
              </div>
              <p className="text-[#34251B] dark:text-[#F0E5CD] leading-relaxed">{box.value}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Hadrami Proverbs & Interactive "من ذاكرة الأجداد" Button */}
      <div className="rounded-3xl bg-[#34251B] text-[#F0E5CD] border border-[#C5A46D]/35 p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-heritage text-xl font-bold flex items-center gap-2 text-[#C5A46D]">
            <ScrollText className="w-5 h-5" />
            <span>الأمثال الحضرمية والذاكرة الشعبية</span>
          </h3>

          <button
            type="button"
            onClick={() => setShowAncestorsStory((v) => !v)}
            className="min-h-[40px] inline-flex items-center gap-2 rounded-xl bg-[#C5A46D] hover:bg-[#D6BD94] text-[#152435] px-4 py-2 text-xs font-extrabold transition-colors"
          >
            <BookOpen className="w-4 h-4" />
            <span>{showAncestorsStory ? 'إخفاء قصة الأجداد' : 'من ذاكرة الأجداد'}</span>
          </button>
        </div>

        <div className="space-y-3">
          {star.proverbs.map((prov, idx) => (
            <div
              key={idx}
              className="rounded-2xl bg-black/20 border border-[#C5A46D]/25 p-4 space-y-1.5"
            >
              <p className="font-heritage text-xl text-[#F0E5CD]">{prov.textAr}</p>
              <p className="text-xs text-[#D6BD94]">{prov.meaningAr}</p>
              <p className="text-[10px] text-[#C5A46D]">المصدر: {prov.sourceAr}</p>
            </div>
          ))}
        </div>

        {showAncestorsStory && (
          <div className="rounded-2xl bg-[#152435] border border-[#C5A46D]/40 p-5 space-y-2">
            <div className="flex items-center gap-2 text-xs font-extrabold text-[#C5A46D]">
              <Sparkles className="w-4 h-4" />
              <span>حكاية من ذاكرة الأجداد حول نجم {star.nameAr}</span>
            </div>
            <p className="font-heritage text-lg text-[#F0E5CD] leading-loose">
              {star.ancestorsMemoryAr}
            </p>
            <div className="text-[11px] text-[#D6BD94] pt-2 border-t border-[#C5A46D]/15">
              المرجع المعتمد: {star.sourceRefAr}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
