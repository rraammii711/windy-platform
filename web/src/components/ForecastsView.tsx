import React, {useState} from 'react';
import {Calendar, Clock, Droplets, Info, TrendingUp, Wind} from 'lucide-react';
import {useApp} from '../context/AppContext';
import {classifyWmoCode, convertTemp, convertWind, formatTemp, windUnitLabel} from '../utils/weatherLogic';
import {t} from '../utils/i18n';
import {WeatherIcon} from './WeatherIcon';

type ForecastTab = 'hourly' | 'daily' | 'longterm';

export const ForecastsView: React.FC = () => {
  const {lang, tempUnit, windUnit, weather} = useApp();
  const copy = t(lang);
  const [subTab, setSubTab] = useState<ForecastTab>('hourly');

  if (!weather) {
    return (
      <div className="rounded-3xl bg-white/85 dark:bg-slate-900/85 p-8 text-center text-slate-600 dark:text-slate-300">
        {lang === 'ar' ? 'جارٍ تحميل التوقعات الجوية...' : 'Loading forecasts...'}
      </div>
    );
  }

  const {hourly, daily, longTerm, city} = weather;

  // Compute SVG polyline points for 24h temperature trend (only finite points)
  const finiteHourlyTemps = hourly
    .map((h, i) => ({h, i}))
    .filter((entry): entry is {h: typeof hourly[number] & {tempC: number}; i: number} =>
      typeof entry.h.tempC === 'number' && Number.isFinite(entry.h.tempC),
    );
  const minT = finiteHourlyTemps.length ? Math.min(...finiteHourlyTemps.map((e) => e.h.tempC)) : 0;
  const maxT = finiteHourlyTemps.length ? Math.max(...finiteHourlyTemps.map((e) => e.h.tempC)) : 1;
  const rangeT = Math.max(1, maxT - minT);
  const svgWidth = 720;
  const svgHeight = 120;
  const points = finiteHourlyTemps
    .map(({h, i}) => {
      const x = (i / Math.max(1, hourly.length - 1)) * (svgWidth - 32) + 16;
      const y = svgHeight - 20 - ((h.tempC - minT) / rangeT) * (svgHeight - 40);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  const finiteDailyLow = daily.map((d) => d.lowC).filter((v): v is number => typeof v === 'number' && Number.isFinite(v));
  const finiteDailyHigh = daily.map((d) => d.highC).filter((v): v is number => typeof v === 'number' && Number.isFinite(v));
  const allDailyMin = finiteDailyLow.length ? Math.min(...finiteDailyLow) : 0;
  const allDailyMax = finiteDailyHigh.length ? Math.max(...finiteDailyHigh) : 1;
  const dailyRange = Math.max(1, allDailyMax - allDailyMin);

  return (
    <div className="space-y-6">
      <div className="app-card rounded-3xl p-4 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-[#0B234A] dark:text-white">
              {lang === 'ar' ? `التوقعات الجوية — ${city.nameAr}` : `Forecasts — ${city.nameEn}`}
            </h1>
            <p className="text-xs text-slate-600 dark:text-sky-100/75 mt-1">
              {lang === 'ar' ? 'توقعات دقيقة بالساعة و14 يوماً والمدى الطويل' : 'Hourly 24h, 14-day daily, and long-range outlook'}
            </p>
          </div>

          <div className="app-segment-rail grid grid-cols-3 sm:inline-flex w-full sm:w-auto">
            <button
              type="button"
              onClick={() => setSubTab('hourly')}
              className={`app-segment-btn px-1.5 sm:px-3.5 ${
                subTab === 'hourly' ? 'app-segment-btn-active' : ''
              }`}
            >
              <Clock className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{lang === 'ar' ? 'بالساعة' : 'Hourly'}</span>
            </button>
            <button
              type="button"
              onClick={() => setSubTab('daily')}
              className={`app-segment-btn px-1.5 sm:px-3.5 ${
                subTab === 'daily' ? 'app-segment-btn-active' : ''
              }`}
            >
              <Calendar className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{lang === 'ar' ? '14 يوماً' : '14 Days'}</span>
            </button>
            <button
              type="button"
              onClick={() => setSubTab('longterm')}
              className={`app-segment-btn px-1.5 sm:px-3.5 ${
                subTab === 'longterm' ? 'app-segment-btn-active' : ''
              }`}
            >
              <TrendingUp className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{lang === 'ar' ? 'طويلة المدى' : 'Long-Term'}</span>
            </button>
          </div>
        </div>
      </div>

      {subTab === 'hourly' && (
        <div className="space-y-4">
          <div className="app-card rounded-3xl p-5 overflow-x-auto">
            <h2 className="text-sm font-bold text-[#0B234A] dark:text-white mb-3">
              {lang === 'ar' ? 'منحنى درجات الحرارة خلال 24 ساعة' : '24-Hour Temperature Curve'}
            </h2>
            {finiteHourlyTemps.length >= 2 ? (
              <svg viewBox={`0 0 ${svgWidth} ${svgHeight}`} className="w-full min-w-[540px] h-28">
                <polyline
                  fill="none"
                  stroke="#0284c7"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  points={points}
                />
                {finiteHourlyTemps.map(({h, i}) => {
                  const x = (i / Math.max(1, hourly.length - 1)) * (svgWidth - 32) + 16;
                  const y = svgHeight - 20 - ((h.tempC - minT) / rangeT) * (svgHeight - 40);
                  if (i % 3 !== 0 && i !== hourly.length - 1) return null;
                  return (
                    <g key={h.time}>
                      <circle cx={x} cy={y} r="4" fill="#0284c7" />
                      <text
                        x={x}
                        y={y - 9}
                        textAnchor="middle"
                        className="fill-slate-700 dark:fill-slate-200 text-[11px] font-bold"
                      >
                        {convertTemp(h.tempC, tempUnit)}°
                      </text>
                    </g>
                  );
                })}
              </svg>
            ) : (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {lang === 'ar' ? 'بيانات الساعات غير متاحة حالياً.' : 'Hourly series unavailable.'}
              </p>
            )}
          </div>

          <div className="app-card rounded-3xl overflow-hidden">
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {hourly.map((h, idx) => {
                const cond = classifyWmoCode(h.weatherCode);
                return (
                  <div
                    key={h.time}
                    className="grid grid-cols-12 items-center gap-1 px-3.5 sm:px-5 py-3 text-sm hover:bg-sky-50/50 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <div className="col-span-3 sm:col-span-2 font-mono-tabular font-semibold text-xs sm:text-sm text-slate-800 dark:text-slate-100">
                      {idx === 0 ? (lang === 'ar' ? 'الآن' : 'Now') : h.time.slice(11, 16)}
                    </div>
                    <div className="col-span-4 sm:col-span-4 flex items-center gap-1.5 sm:gap-2.5 min-w-0">
                      <WeatherIcon code={h.weatherCode} isDay={h.isDay} className="w-5 h-5 sm:w-6 sm:h-6 shrink-0" />
                      <span className="text-[11px] sm:text-xs text-slate-600 dark:text-slate-300 truncate">
                        {lang === 'ar' ? cond.labelAr : cond.labelEn}
                      </span>
                    </div>
                    <div className="col-span-2 sm:col-span-2 flex items-center justify-center gap-0.5 sm:gap-1 text-[11px] sm:text-xs text-sky-700 dark:text-sky-400 tabular-nums">
                      <Droplets className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
                      <span>{h.precipProbability !== null ? `${Math.round(h.precipProbability)}%` : '--'}</span>
                    </div>
                    <div className="hidden sm:flex sm:col-span-2 items-center gap-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                      <Wind className="w-3.5 h-3.5" />
                      <span>
                        {h.windSpeedKmh !== null
                          ? `${convertWind(h.windSpeedKmh, windUnit)} ${windUnitLabel(windUnit, lang)}`
                          : '--'}
                      </span>
                    </div>
                    <div className="col-span-3 sm:col-span-2 text-end font-extrabold text-slate-900 dark:text-white tabular-nums">
                      {h.tempC !== null ? `${convertTemp(h.tempC, tempUnit)}°${tempUnit}` : '--'}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {subTab === 'daily' && (
        <div className="app-card rounded-3xl overflow-hidden">
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {daily.map((d, idx) => {
              const cond = classifyWmoCode(d.weatherCode);
              const dateLabel =
                idx === 0
                  ? lang === 'ar'
                    ? 'اليوم'
                    : 'Today'
                  : new Date(`${d.date}T12:00:00`).toLocaleDateString(lang === 'ar' ? 'ar-YE' : 'en-US', {
                      weekday: 'short',
                      month: 'short',
                      day: 'numeric',
                    });
              const hasBounds = d.lowC !== null && d.highC !== null;
              const leftPct = hasBounds ? ((d.lowC! - allDailyMin) / dailyRange) * 100 : 0;
              const widthPct = hasBounds ? Math.max(8, ((d.highC! - d.lowC!) / dailyRange) * 100) : 0;

              return (
                <div
                  key={d.date}
                  className="grid grid-cols-12 items-center gap-2 px-5 py-4 hover:bg-sky-50/50 dark:hover:bg-slate-800/40 transition-colors"
                >
                  <div className="col-span-4 sm:col-span-3">
                    <p className="text-sm font-bold text-slate-900 dark:text-white">{dateLabel}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {lang === 'ar' ? cond.labelAr : cond.labelEn}
                    </p>
                  </div>
                  <div className="col-span-2 sm:col-span-1 flex justify-center">
                    <WeatherIcon code={d.weatherCode} isDay={true} className="w-7 h-7" />
                  </div>
                  <div className="hidden sm:flex sm:col-span-2 items-center gap-1 text-xs text-sky-700 dark:text-sky-400 tabular-nums">
                    <Droplets className="w-3.5 h-3.5" />
                    <span>{d.precipProbability !== null ? `${Math.round(d.precipProbability)}%` : '--'}</span>
                  </div>
                  <div className="hidden md:flex md:col-span-2 items-center gap-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    <Wind className="w-3.5 h-3.5" />
                    <span>
                      {d.windSpeedMaxKmh !== null
                        ? `${convertWind(d.windSpeedMaxKmh, windUnit)} ${windUnitLabel(windUnit, lang)}`
                        : '--'}
                    </span>
                  </div>
                  <div className="col-span-6 sm:col-span-4 flex items-center gap-2.5 tabular-nums">
                    <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 w-9 text-end">
                      {formatTemp(d.lowC, tempUnit)}
                    </span>
                    <div className="flex-1 h-2 rounded-full bg-slate-200 dark:bg-slate-700 relative overflow-hidden">
                      {hasBounds && (
                        <div
                          className="absolute top-0 bottom-0 rounded-full bg-gradient-to-r from-sky-400 to-amber-500"
                          style={{left: `${leftPct}%`, width: `${widthPct}%`}}
                        />
                      )}
                    </div>
                    <span className="text-sm font-extrabold text-slate-900 dark:text-white w-9">
                      {formatTemp(d.highC, tempUnit)}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {subTab === 'longterm' && (
        <div className="space-y-4">
          <div className="rounded-2xl bg-sky-50/95 dark:bg-sky-950/60 border border-sky-200 dark:border-sky-800 p-4 flex items-start gap-3">
            <Info className="w-5 h-5 text-sky-700 dark:text-sky-400 shrink-0 mt-0.5" />
            <p className="text-xs sm:text-sm text-sky-900 dark:text-sky-100 leading-relaxed">
              {copy.longTermDisclaimer}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {longTerm.map((w) => (
              <div
                key={w.weekIndex}
                className="app-card rounded-3xl p-5 flex flex-col justify-between"
              >
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    {lang === 'ar' ? w.labelAr : w.labelEn}
                  </h3>
                  <p className="mt-2 text-xs font-semibold text-sky-700 dark:text-sky-400">
                    {lang === 'ar' ? w.precipTrendAr : w.precipTrendEn}
                  </p>
                  <p className="mt-2 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {lang === 'ar' ? w.summaryAr : w.summaryEn}
                  </p>
                </div>
                <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between tabular-nums">
                  <div>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
                      {lang === 'ar' ? 'متوسط العظمى' : 'Avg High'}
                    </span>
                    <span className="text-lg font-extrabold text-slate-900 dark:text-white">
                      {w.avgHighC !== null ? `${convertTemp(w.avgHighC, tempUnit)}°${tempUnit}` : '--'}
                    </span>
                  </div>
                  <div className="text-end">
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
                      {lang === 'ar' ? 'متوسط الصغرى' : 'Avg Low'}
                    </span>
                    <span className="text-lg font-extrabold text-sky-700 dark:text-sky-400">
                      {w.avgLowC !== null ? `${convertTemp(w.avgLowC, tempUnit)}°${tempUnit}` : '--'}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
