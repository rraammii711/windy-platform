import React, {useEffect, useState} from 'react';
import {Anchor, Compass, Navigation, Ship, Thermometer, Waves, Wind} from 'lucide-react';
import {useApp} from '../context/AppContext';
import {convertTemp, convertWind, formatTemp, getWindCompass, windUnitLabel} from '../utils/weatherLogic';
import {formatUnavailableText} from '../utils/weatherSourcePolicy';
import type {WeatherBundle} from '../types/weather';

export const MarineView: React.FC = () => {
  const {lang, tempUnit, windUnit, weatherSource, cities, weather} = useApp();
  const coastalCities = cities.filter((c) => c.isCoastal);

  const [selectedCoastId, setSelectedCoastId] = useState<string>(
    weather?.city.isCoastal ? weather.city.id : 'mukalla',
  );
  const [coastBundle, setCoastBundle] = useState<WeatherBundle | null>(
    weather?.city.isCoastal ? weather : null,
  );
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setLoading(true);
    fetch(`/api/weather?cityId=${encodeURIComponent(selectedCoastId)}&source=${encodeURIComponent(weatherSource)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d) setCoastBundle(d);
      })
      .finally(() => setLoading(false));
  }, [selectedCoastId, weatherSource]);

  const activeBundle = coastBundle || weather;
  if (!activeBundle) return null;

  const {marine} = activeBundle;
  const unavailableText = formatUnavailableText(lang);

  const statusBadge = {
    safe: {
      ar: 'مناسب للصيد والملاحة',
      en: 'Safe for Fishing & Boating',
      cls: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200 border-emerald-200 dark:border-emerald-800',
    },
    caution: {
      ar: 'إبحار بحذر للقوارب الصغيرة',
      en: 'Caution for Small Craft',
      cls: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-200 border-amber-200 dark:border-amber-800',
    },
    danger: {
      ar: 'خطر — يُنصح بتأجيل الإبحار',
      en: 'Hazardous — Avoid Departure',
      cls: 'bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-200 border-red-200 dark:border-red-800',
    },
    unavailable: {
      ar: 'الرصد البحري غير متاح',
      en: 'Marine Data Unavailable',
      cls: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border-slate-200 dark:border-slate-700',
    },
  }[marine.fishingStatus];

  return (
    <div className="space-y-6">
      {/* Coastal Header & Station Selector */}
      <section className="app-card rounded-3xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-sky-500/12 dark:bg-sky-400/15 border border-sky-500/20 text-sky-700 dark:text-sky-300 flex items-center justify-center">
              <Anchor className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl font-extrabold text-[#0B234A] dark:text-white">
                {lang === 'ar' ? 'قسم البحر والملاحة البحرية' : 'Marine & Coastal Navigation'}
              </h1>
              <p className="text-xs text-slate-600 dark:text-sky-100/75">
                {lang === 'ar'
                  ? 'بيانات البحر الأحمر وخليج عدن وبحر العرب وسواحل اليمن وجزرها'
                  : 'Red Sea, Gulf of Aden, Arabian Sea & Yemen coastal telemetry'}
              </p>
            </div>
          </div>

          <span className={`px-3.5 py-1.5 rounded-xl border text-xs font-bold ${statusBadge.cls}`}>
            {lang === 'ar' ? statusBadge.ar : statusBadge.en}
          </span>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          {coastalCities.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setSelectedCoastId(c.id)}
              className={`min-h-[42px] px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition-all border ${
                selectedCoastId === c.id
                  ? 'bg-[#0B234A] dark:bg-sky-500 border-[#0B234A] dark:border-sky-400 text-white shadow-sm'
                  : 'bg-white/80 dark:bg-white/8 border-slate-200 dark:border-sky-300/18 text-slate-700 dark:text-sky-100 hover:border-sky-400/50'
              }`}
            >
              {lang === 'ar' ? c.nameAr : c.nameEn}
            </button>
          ))}
        </div>
      </section>

      {loading && (
        <div className="text-xs font-semibold text-sky-700 dark:text-sky-300">
          {lang === 'ar' ? 'جارٍ تحديث القراءات البحرية...' : 'Updating marine telemetry...'}
        </div>
      )}

      {/* Primary Marine Metrics */}
      <section className="grid grid-cols-2 lg:grid-cols-3 gap-4">
        <div className="app-card rounded-2xl p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
            <span>{lang === 'ar' ? 'ارتفاع الأمواج' : 'Wave Height'}</span>
            <Waves className="w-4 h-4 text-sky-600" />
          </div>
          <div className="mt-3 text-3xl font-extrabold text-slate-900 dark:text-white tabular-nums">
            {marine.waveHeightM !== null ? `${marine.waveHeightM} ${lang === 'ar' ? 'متر' : 'm'}` : unavailableText}
          </div>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
            {lang === 'ar'
              ? `ارتفاع الموج المتنامي: ${marine.swellHeightM !== null ? `${marine.swellHeightM} م` : '--'} · الدورة ${marine.wavePeriodS !== null ? `${marine.wavePeriodS} ث` : '--'}`
              : `Swell: ${marine.swellHeightM !== null ? `${marine.swellHeightM} m` : '--'} · Period ${marine.wavePeriodS !== null ? `${marine.wavePeriodS} s` : '--'}`}
          </p>
        </div>

        <div className="app-card rounded-2xl p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
            <span>{lang === 'ar' ? 'اتجاه الأمواج' : 'Wave Direction'}</span>
            <Compass className="w-4 h-4 text-sky-600" />
          </div>
          <div className="mt-3 text-3xl font-extrabold text-slate-900 dark:text-white tabular-nums">
            {getWindCompass(marine.waveDirectionDeg, lang)}
          </div>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 font-mono-tabular">
            {marine.waveDirectionDeg !== null ? `${Math.round(marine.waveDirectionDeg)}°` : '--'} ·{' '}
            {lang === 'ar' ? marine.seaStateAr : marine.seaStateEn}
          </p>
        </div>

        <div className="app-card rounded-2xl p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
            <span>{lang === 'ar' ? 'الرياح البحرية' : 'Marine Wind'}</span>
            <Wind className="w-4 h-4 text-sky-600" />
          </div>
          <div className="mt-3 text-3xl font-extrabold text-slate-900 dark:text-white tabular-nums">
            {marine.marineWindKmh !== null
              ? `${convertWind(marine.marineWindKmh, windUnit)} ${windUnitLabel(windUnit, lang)}`
              : unavailableText}
          </div>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
            {lang === 'ar' ? 'السرعة السطحية فوق البحر' : 'Surface marine wind speed'}
          </p>
        </div>

        <div className="app-card rounded-2xl p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
            <span>{lang === 'ar' ? 'درجة حرارة سطح البحر' : 'Sea Surface Temp'}</span>
            <Thermometer className="w-4 h-4 text-sky-600" />
          </div>
          <div className="mt-3 text-3xl font-extrabold text-slate-900 dark:text-white tabular-nums">
            {marine.seaSurfaceTempC !== null
              ? `${convertTemp(marine.seaSurfaceTempC, tempUnit)}°${tempUnit}`
              : unavailableText}
          </div>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
            {lang === 'ar' ? marine.coastNameAr : marine.coastNameEn}
          </p>
        </div>

        <div className="col-span-2 app-card rounded-2xl p-5 flex flex-col justify-between">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
            <Ship className="w-4 h-4 text-sky-600" />
            <span>{lang === 'ar' ? 'تقييم حالة البحر والصيد والتحذيرات البحرية' : 'Fishing Verdict & Marine Advisory'}</span>
          </div>
          <p className="mt-2 text-base font-bold text-slate-900 dark:text-white">
            {lang === 'ar' ? marine.fishingAdviceAr : marine.fishingAdviceEn}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {lang === 'ar'
              ? 'ينصح بحمل سترات النجاة ومتابعة تحديثات السواحل كل 3 ساعات.'
              : 'Carry life jackets and check coastal updates every 3 hours.'}
          </p>
        </div>
      </section>

      {/* Tides Schedule */}
      <section className="app-card rounded-3xl p-6 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Navigation className="w-4 h-4 text-sky-600" />
            <span>{lang === 'ar' ? 'جدول المد والجزر اليومي (تقدير فلكي)' : 'Daily Tide Schedule (Astronomical Estimate)'}</span>
          </h2>
          {marine.tidesEstimated && (
            <span className="px-2.5 py-1 rounded-lg bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-200 text-[11px] font-bold">
              {lang === 'ar' ? 'تقدير فلكي تقريبي' : 'Approximate Estimate'}
            </span>
          )}
        </div>
        {marine.tidesEstimated && (marine.tidesNoteAr || marine.tidesNoteEn) && (
          <p
            data-testid="marine-tide-estimate-note"
            className="text-xs font-semibold text-amber-800 dark:text-amber-300 bg-amber-50/90 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-xl px-3.5 py-2"
          >
            {lang === 'ar' ? marine.tidesNoteAr : marine.tidesNoteEn}
          </p>
        )}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {marine.tides.map((td, idx) => (
            <div
              key={`${td.type}-${idx}`}
              className="rounded-2xl bg-sky-50/80 dark:bg-slate-800/70 border border-sky-100 dark:border-slate-700 p-4 tabular-nums"
            >
              <span className="text-xs font-bold text-sky-700 dark:text-sky-400">
                {td.type === 'high'
                  ? lang === 'ar'
                    ? 'مد عالٍ'
                    : 'High Tide'
                  : lang === 'ar'
                    ? 'جزر منخفض'
                    : 'Low Tide'}
              </span>
              <div className="mt-1 text-xl font-extrabold text-slate-900 dark:text-white font-mono-tabular">
                {td.time}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                ~{td.heightM} {lang === 'ar' ? 'متر (تقديري)' : 'm (est.)'}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 5-Day Marine Forecast */}
      <section className="app-card rounded-3xl p-6">
        <h2 className="text-base font-bold text-slate-900 dark:text-white mb-4">
          {lang === 'ar' ? 'توقعات حالة البحر للأيام القادمة' : 'Multi-Day Marine Outlook'}
        </h2>
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {marine.dailyMarine.map((d) => (
            <div key={d.date} className="py-3.5 flex flex-wrap items-center justify-between gap-3 text-sm tabular-nums">
              <span className="font-bold text-slate-900 dark:text-white">
                {new Date(`${d.date}T12:00:00`).toLocaleDateString(lang === 'ar' ? 'ar-YE' : 'en-US', {
                  weekday: 'short',
                  month: 'short',
                  day: 'numeric',
                })}
              </span>
              <div className="flex items-center gap-4 text-xs text-slate-600 dark:text-slate-300">
                <span>
                  {lang === 'ar' ? 'الموج' : 'Wave'}:{' '}
                  <strong className="text-slate-900 dark:text-white">
                    {d.waveHeightMaxM !== null ? `${d.waveHeightMaxM}m` : '--'}
                  </strong>
                </span>
                <span>
                  {lang === 'ar' ? 'الرياح' : 'Wind'}:{' '}
                  <strong className="text-slate-900 dark:text-white">
                    {d.windMaxKmh !== null
                      ? `${convertWind(d.windMaxKmh, windUnit)} ${windUnitLabel(windUnit, lang)}`
                      : '--'}
                  </strong>
                </span>
                <span>
                  {lang === 'ar' ? 'البحر' : 'SST'}:{' '}
                  <strong className="text-slate-900 dark:text-white">{formatTemp(d.seaTempC, tempUnit)}</strong>
                </span>
              </div>
              <span
                className={`text-xs font-bold px-2.5 py-1 rounded-lg ${
                  d.status === 'safe'
                    ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200'
                    : d.status === 'caution'
                      ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-200'
                      : d.status === 'danger'
                        ? 'bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-200'
                        : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                {d.status === 'safe'
                  ? lang === 'ar'
                    ? 'مناسب'
                    : 'Calm'
                  : d.status === 'caution'
                    ? lang === 'ar'
                      ? 'حذر'
                      : 'Moderate'
                    : d.status === 'danger'
                      ? lang === 'ar'
                        ? 'خطر'
                        : 'Rough'
                      : unavailableText}
              </span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
