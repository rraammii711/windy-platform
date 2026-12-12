import React, {useEffect} from 'react';
import {Bell, CheckCheck} from 'lucide-react';
import {useApp} from '../context/AppContext';
import type {NotificationPreferences} from '../types/weather';

export const NotificationsView: React.FC = () => {
  const {
    lang,
    notifications,
    unreadNotificationsCount,
    markNotificationsRead,
    notifPrefs,
    setNotifPrefs,
  } = useApp();

  useEffect(() => {
    if (unreadNotificationsCount > 0) {
      markNotificationsRead();
    }
  }, [unreadNotificationsCount, markNotificationsRead]);

  const togglePref = async (key: keyof NotificationPreferences) => {
    if (key === 'browserPushEnabled' && !notifPrefs.browserPushEnabled && 'Notification' in window) {
      const perm = await Notification.requestPermission();
      if (perm !== 'granted') return;
    }
    setNotifPrefs({
      ...notifPrefs,
      [key]: !notifPrefs[key],
    });
  };

  const toggles: Array<{key: keyof NotificationPreferences; ar: string; en: string}> = [
    {key: 'morningSummary', ar: 'إشعار صباحي بحالة الطقس', en: 'Morning Weather Summary'},
    {key: 'dailyTemperature', ar: 'إشعار بدرجات الحرارة اليومية', en: 'Daily Temperature Briefing'},
    {key: 'preRainAlert', ar: 'إشعار قبل هطول الأمطار عند توفر توقع موثوق', en: 'Pre-Rain Alert'},
    {key: 'stormAndFlood', ar: 'تنبيهات العواصف والسيول', en: 'Storm & Flash Flood Warnings'},
    {key: 'suddenChanges', ar: 'تنبيهات تغيرات الطقس المفاجئة', en: 'Sudden Weather Shifts'},
    {key: 'favoriteCities', ar: 'تنبيهات الطقس في المدن المفضلة', en: 'Favorite Cities Alerts'},
    {key: 'browserPushEnabled', ar: 'تفعيل إشعارات المتصفح الفورية (Push)', en: 'Enable Browser Push Notifications'},
  ];

  return (
    <div className="space-y-6">
      <section className="app-card rounded-3xl p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-sky-500/12 dark:bg-sky-400/15 border border-sky-500/20 text-sky-700 dark:text-sky-300 flex items-center justify-center">
            <Bell className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold text-[#0B234A] dark:text-white">
              {lang === 'ar' ? 'مركز الإشعارات الذكية' : 'Smart Notifications Center'}
            </h1>
            <p className="text-xs text-slate-600 dark:text-sky-100/75">
              {lang === 'ar' ? 'تحكم كامل في أنواع التنبيهات وسجل الإشعارات' : 'Manage smart alert preferences and view notification feed'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={markNotificationsRead}
          className="app-btn-primary px-4 py-2 text-xs"
        >
          <CheckCheck className="w-4 h-4" />
          <span>{lang === 'ar' ? 'تحديد الكل كمقروء' : 'Mark All Read'}</span>
        </button>
      </section>

      {/* Preference Switches */}
      <section className="app-card rounded-3xl p-6">
        <h2 className="text-base font-bold text-slate-900 dark:text-white mb-4">
          {lang === 'ar' ? 'تخصيص الإشعارات الذكية' : 'Notification Preferences'}
        </h2>
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {toggles.map((item) => {
            const active = notifPrefs[item.key];
            return (
              <div key={item.key} className="py-3.5 flex items-center justify-between gap-4">
                <span className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                  {lang === 'ar' ? item.ar : item.en}
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={active}
                  aria-label={lang === 'ar' ? item.ar : item.en}
                  onClick={() => togglePref(item.key)}
                  className={`ui-moment-switch relative w-12 h-7 rounded-full p-1 flex items-center cursor-pointer active:scale-95 ${
                    active
                      ? 'bg-sky-600 shadow-[0_0_12px_rgba(2,132,199,0.45)]'
                      : 'bg-slate-300 dark:bg-slate-700'
                  }`}
                >
                  <span
                    className={`ui-moment-thumb w-5 h-5 rounded-full bg-white shadow-sm block ${
                      active ? 'ltr:translate-x-5 rtl:-translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Notification Feed */}
      <section className="app-card rounded-3xl p-6 space-y-3">
        <h2 className="text-base font-bold text-slate-900 dark:text-white">
          {lang === 'ar' ? 'أحدث الإشعارات' : 'Recent Notifications'}
        </h2>
        {notifications.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {lang === 'ar' ? 'لا توجد إشعارات حالياً.' : 'No notifications yet.'}
          </p>
        ) : (
          <div className="space-y-3">
            {notifications.map((n) => (
              <div
                key={n.id}
                className={`rounded-2xl border p-4 ${
                  n.read
                    ? 'bg-slate-50/70 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800'
                    : 'bg-sky-50/90 dark:bg-sky-950/50 border-sky-200 dark:border-sky-800'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    {lang === 'ar' ? n.titleAr : n.titleEn}
                  </h3>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 font-mono-tabular">
                    {new Date(n.createdAt).toLocaleString(lang === 'ar' ? 'ar-YE' : 'en-US', {
                      month: 'short',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {lang === 'ar' ? n.bodyAr : n.bodyEn}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
