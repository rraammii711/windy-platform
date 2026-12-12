import React, {useEffect, useState} from 'react';
import {AlertTriangle, Clock, ShieldCheck} from 'lucide-react';
import {useApp} from '../context/AppContext';
import type {AlertSeverity} from '../types/weather';

export const AlertsView: React.FC = () => {
  const {
    lang,
    mergedAlerts,
    refreshAlerts,
    markAlertsRead,
    markWeatherNotificationsRead,
  } = useApp();
  const [filterSeverity, setFilterSeverity] = useState<'all' | AlertSeverity>('all');

  useEffect(() => {
    refreshAlerts();
  }, [refreshAlerts]);

  useEffect(() => {
    if (mergedAlerts.length > 0) {
      markAlertsRead(mergedAlerts.map((a) => a.id));
    }
    markWeatherNotificationsRead();
  }, [mergedAlerts, markAlertsRead, markWeatherNotificationsRead]);

  const filtered =
    filterSeverity === 'all' ? mergedAlerts : mergedAlerts.filter((a) => a.severity === filterSeverity);

  const severityLabel = (s: AlertSeverity) => {
    const map: Record<AlertSeverity, {ar: string; en: string; style: string}> = {
      emergency: {
        ar: 'طوارئ قصوى',
        en: 'Emergency',
        style: 'bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-200 border-red-200 dark:border-red-800',
      },
      warning: {
        ar: 'تحذير جوي',
        en: 'Warning',
        style: 'bg-orange-100 text-orange-800 dark:bg-orange-950 dark:text-orange-200 border-orange-200 dark:border-orange-800',
      },
      watch: {
        ar: 'مراقبة ومتابعة',
        en: 'Watch',
        style: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-200 border-amber-200 dark:border-amber-800',
      },
      advisory: {
        ar: 'تنبيه إرشادي',
        en: 'Advisory',
        style: 'bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-200 border-sky-200 dark:border-sky-800',
      },
    };
    return map[s];
  };

  return (
    <div className="space-y-6">
      <div className="app-card rounded-3xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0B234A] dark:text-white">
            {lang === 'ar' ? 'التنبيهات والتحذيرات الجوية' : 'Weather Alerts & Warnings'}
          </h1>
          <p className="text-xs text-slate-600 dark:text-sky-100/75 mt-1">
            {lang === 'ar'
              ? 'رصد الأمطار الغزيرة، العواصف الرعدية، الرياح، السيول، موجات الحر والبرد، والضباب'
              : 'Live monitoring for heavy rain, thunderstorms, wind, floods, heat/cold waves, fog, and UV'}
          </p>
        </div>

        <div className="app-segment-rail overflow-x-auto no-scrollbar">
          {(['all', 'warning', 'watch', 'advisory'] as const).map((sev) => (
            <button
              key={sev}
              type="button"
              onClick={() => setFilterSeverity(sev)}
              className={`app-segment-btn ${
                filterSeverity === sev ? 'app-segment-btn-active' : ''
              }`}
            >
              {sev === 'all'
                ? lang === 'ar'
                  ? 'الكل'
                  : 'All'
                : lang === 'ar'
                  ? severityLabel(sev).ar
                  : severityLabel(sev).en}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="app-card rounded-3xl p-10 text-center space-y-2">
          <ShieldCheck className="w-10 h-10 text-emerald-600 mx-auto" />
          <p className="font-bold text-[#0B234A] dark:text-white">
            {lang === 'ar' ? 'لا توجد تحذيرات نشطة في هذا التصنيف' : 'No active alerts in this filter'}
          </p>
          <p className="text-xs text-slate-500 dark:text-sky-100/70">
            {lang === 'ar' ? 'الأجواء مستقرة حالياً وفق أحدث قراءات الأرصاد.' : 'Conditions are currently stable according to latest telemetry.'}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((a) => {
            const sev = severityLabel(a.severity);
            const startStr = new Date(a.startsAt).toLocaleString(lang === 'ar' ? 'ar-YE' : 'en-US', {
              month: 'short',
              day: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
            });
            const endStr = new Date(a.endsAt).toLocaleString(lang === 'ar' ? 'ar-YE' : 'en-US', {
              month: 'short',
              day: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
            });
            return (
              <article
                key={a.id}
                className="app-card rounded-3xl p-6 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0" />
                    <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                      {lang === 'ar' ? a.titleAr : a.titleEn}
                    </h2>
                  </div>
                  <span className={`px-3 py-1 rounded-lg border text-xs font-bold ${sev.style}`}>
                    {lang === 'ar' ? sev.ar : sev.en}
                  </span>
                </div>

                <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                  {lang === 'ar' ? a.descriptionAr : a.descriptionEn}
                </p>

                <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-4 text-xs text-slate-500 dark:text-slate-400">
                  <span>
                    <strong className="text-slate-700 dark:text-slate-200">
                      {lang === 'ar' ? 'المنطقة:' : 'Region:'}
                    </strong>{' '}
                    {lang === 'ar' ? a.regionAr : a.regionEn}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    <strong className="text-slate-700 dark:text-slate-200">
                      {lang === 'ar' ? 'المصدر:' : 'Source:'}
                    </strong>{' '}
                    {lang === 'ar' ? a.sourceAr : a.sourceEn}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 font-mono-tabular">
                    <Clock className="w-3.5 h-3.5" />
                    {startStr} — {endStr}
                  </span>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
