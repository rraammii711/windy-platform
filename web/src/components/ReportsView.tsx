import React, {useEffect, useState} from 'react';
import {Check, FileText, Share2} from 'lucide-react';
import {useApp} from '../context/AppContext';
import {convertTemp, convertWind, windUnitLabel} from '../utils/weatherLogic';
import type {WeatherReport} from '../types/weather';
import reportsHeaderImg from '../assets/images/hadramout_wadi_shibam_1795127102478.webp';

export const ReportsView: React.FC = () => {
  const {lang, tempUnit, windUnit, weather} = useApp();
  const [reports, setReports] = useState<WeatherReport[]>([]);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/reports')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.reports) setReports(d.reports);
      })
      .catch(() => {});
  }, []);

  const handleShare = async (rep: WeatherReport) => {
    const title = lang === 'ar' ? rep.titleAr : rep.titleEn;
    const text = `${title}\n${lang === 'ar' ? rep.summaryAr : rep.summaryEn}\n— طقس اليمن (Yemen Weather)`;
    if (navigator.share) {
      try {
        await navigator.share({title, text});
        return;
      } catch {
        // fallback to clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(rep.id);
      setTimeout(() => setCopiedId(null), 2200);
    } catch {
      // ignore clipboard errors
    }
  };

  const dailyComparison = weather?.daily.slice(0, 7) ?? [];

  return (
    <div className="space-y-6">
      {/* Regional Visual Header */}
      <section className="app-card rounded-3xl overflow-hidden grid grid-cols-1 md:grid-cols-12">
        <div className="md:col-span-5 h-52 md:h-auto relative">
          <img
            src={reportsHeaderImg}
            alt={lang === 'ar' ? 'معالم اليمن — طقس اليمن' : 'Yemen Weather Bulletins'}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>
        <div className="md:col-span-7 p-6 flex flex-col justify-center">
          <h1 className="text-2xl font-extrabold text-[#0B234A] dark:text-white">
            {lang === 'ar' ? 'التقارير والنشرات الجوية' : 'Weather Reports & Bulletins'}
          </h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-sky-100/80 leading-relaxed">
            {lang === 'ar'
              ? 'ملخص الطقس اليومي، تقارير الأمطار والرياح في جميع محافظات اليمن وسواحلها وجزرها، ومقارنة درجات الحرارة بين الأيام مع إمكانية المشاركة المباشرة.'
              : 'Daily summaries, meteorological bulletins across all Yemen governorates, coasts, and islands, rainfall/wind logs, and day-over-day temperature comparisons.'}
          </p>
        </div>
      </section>

      {/* Multi-day Temperature & Rainfall Comparison */}
      {dailyComparison.length > 0 && (
        <section className="app-card rounded-3xl p-6">
          <h2 className="text-base font-bold text-slate-900 dark:text-white mb-4">
            {lang === 'ar'
              ? `مقارنة درجات الحرارة والأمطار (7 أيام) — ${weather?.city.nameAr}`
              : `7-Day Temperature & Rainfall Comparison — ${weather?.city.nameEn}`}
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3 tabular-nums">
            {dailyComparison.map((d, idx) => (
              <div
                key={d.date}
                className="rounded-2xl bg-sky-50/80 dark:bg-slate-800/70 border border-sky-100 dark:border-slate-700 p-3 text-center"
              >
                <span className="text-xs font-bold text-slate-600 dark:text-slate-300 block">
                  {idx === 0
                    ? lang === 'ar'
                      ? 'اليوم'
                      : 'Today'
                    : new Date(`${d.date}T12:00:00`).toLocaleDateString(lang === 'ar' ? 'ar-YE' : 'en-US', {
                        weekday: 'short',
                      })}
                </span>
                <div className="mt-2 text-lg font-extrabold text-slate-900 dark:text-white">
                  {d.highC !== null ? `${convertTemp(d.highC, tempUnit)}°` : '--'}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {d.lowC !== null ? `${convertTemp(d.lowC, tempUnit)}°` : '--'}
                </div>
                <div className="mt-2 text-[11px] font-semibold text-sky-700 dark:text-sky-400">
                  {d.precipSumMm !== null ? `${d.precipSumMm.toFixed(1)} ${lang === 'ar' ? 'ملم' : 'mm'}` : '--'}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Official & Regional Bulletins */}
      <div className="space-y-4">
        {reports.map((rep) => (
          <article
            key={rep.id}
            className="app-card rounded-3xl p-6 space-y-3"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <FileText className="w-5 h-5 text-sky-600 shrink-0 mt-1" />
                <div>
                  <h3 className="text-lg font-extrabold text-[#0B234A] dark:text-white">
                    {lang === 'ar' ? rep.titleAr : rep.titleEn}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {lang === 'ar' ? rep.regionAr : rep.regionEn} · {rep.author} ·{' '}
                    {new Date(rep.publishedAt).toLocaleDateString(lang === 'ar' ? 'ar-YE' : 'en-US')}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => handleShare(rep)}
                className="app-btn-secondary px-4 py-2 text-xs"
              >
                {copiedId === rep.id ? (
                  <>
                    <Check className="w-4 h-4 text-emerald-600" />
                    <span>{lang === 'ar' ? 'تم النسخ' : 'Copied'}</span>
                  </>
                ) : (
                  <>
                    <Share2 className="w-4 h-4" />
                    <span>{lang === 'ar' ? 'مشاركة التقرير' : 'Share'}</span>
                  </>
                )}
              </button>
            </div>

            <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
              {lang === 'ar' ? rep.summaryAr : rep.summaryEn}
            </p>

            {rep.metrics && (
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap gap-5 text-xs font-semibold text-slate-600 dark:text-slate-300 tabular-nums">
                {typeof rep.metrics.highC === 'number' && (
                  <span>
                    {lang === 'ar' ? 'العظمى المسجلة:' : 'High:'} {convertTemp(rep.metrics.highC, tempUnit)}°{tempUnit}
                  </span>
                )}
                {typeof rep.metrics.lowC === 'number' && (
                  <span>
                    {lang === 'ar' ? 'الصغرى:' : 'Low:'} {convertTemp(rep.metrics.lowC, tempUnit)}°{tempUnit}
                  </span>
                )}
                {typeof rep.metrics.rainMm === 'number' && (
                  <span>
                    {lang === 'ar' ? 'الهطول:' : 'Rain:'} {rep.metrics.rainMm} mm
                  </span>
                )}
                {typeof rep.metrics.windKmh === 'number' && (
                  <span>
                    {lang === 'ar' ? 'الرياح:' : 'Wind:'} {convertWind(rep.metrics.windKmh, windUnit)}{' '}
                    {windUnitLabel(windUnit, lang)}
                  </span>
                )}
              </div>
            )}
          </article>
        ))}
      </div>
    </div>
  );
};
