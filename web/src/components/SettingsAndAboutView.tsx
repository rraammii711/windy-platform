import React, {useEffect, useState} from 'react';
import {
  Bell,
  Globe,
  Info,
  MapPin,
  MessageSquare,
  Moon,
  Shield,
  Sun,
  Zap,
} from 'lucide-react';
import {useApp} from '../context/AppContext';
import type {PageContentConfig, PressureUnit, WindUnit} from '../types/weather';
import {PWAInstallButton} from './PWAInstallButton';
import {hapticImpactLight, hapticSelection} from '../utils/haptics';
import samaLogoMarkImg from '../assets/images/sama_logo_mark_1795127101858.webp';

export const SettingsView: React.FC = () => {
  const {
    lang,
    setLang,
    theme,
    setTheme,
    autoTheme,
    setAutoTheme,
    tempUnit,
    setTempUnit,
    windUnit,
    setWindUnit,
    pressureUnit,
    setPressureUnit,
    cities,
    selectedCityId,
    selectCity,
    weather,
    notifPrefs,
    setNotifPrefs,
    requestGpsLocation,
    navigateToFeature,
    lowPowerMode,
    setLowPowerMode,
  } = useApp();

  const [gpsMsg, setGpsMsg] = useState<string | null>(null);

  const handleGps = async () => {
    const ok = await requestGpsLocation();
    setGpsMsg(
      ok
        ? lang === 'ar'
          ? 'تم تفعيل الموقع الجغرافي بنجاح.'
          : 'GPS location enabled.'
        : lang === 'ar'
          ? 'لم يتم السماح بالوصول للموقع.'
          : 'Location access denied.',
    );
  };

  const activeCityId = weather?.city.id || selectedCityId;

  return (
    <div data-testid="settings-view" className="space-y-6">
      <div className="app-card rounded-3xl p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0B234A] dark:text-white">
            {lang === 'ar' ? 'الإعدادات الشخصية' : 'Personal Settings'}
          </h1>
          <p className="text-xs text-slate-600 dark:text-sky-100/75 mt-1">
            {lang === 'ar'
              ? 'الوضع الليلي والنهاري، اللغة، اختيار المدينة، وحدات القياس، والإشعارات'
              : 'Dark/Light mode, language, city selection, units & alerts'}
          </p>
        </div>
        <PWAInstallButton lang={lang} />
      </div>

      <div className="app-card rounded-3xl divide-y divide-slate-100 dark:divide-white/10">
        {/* Theme: Auto / Light / Dark */}
        <div className="p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            {theme === 'dark' ? (
              <Moon className="w-5 h-5 text-[#13B9F4]" />
            ) : (
              <Sun className="w-5 h-5 text-[#FFB547]" />
            )}
            <div>
              <p className="text-sm font-bold text-slate-900 dark:text-white">
                {lang === 'ar' ? 'الوضع الليلي والنهاري' : 'Appearance Mode'}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {lang === 'ar'
                  ? 'تبديل تلقائي حسب الوقت أو اختيار نهاري / ليلي'
                  : 'Automatic day/night or manual Light / Dark theme'}
              </p>
            </div>
          </div>
          <div className="app-segment-rail">
            <button
              type="button"
              data-testid="theme-auto-btn"
              onClick={() => {
                hapticSelection();
                setAutoTheme(true);
              }}
              className={`app-segment-btn ${
                autoTheme ? 'app-segment-btn-active' : ''
              }`}
            >
              {lang === 'ar' ? 'تلقائي' : 'Auto'}
            </button>
            <button
              type="button"
              data-testid="theme-light-btn"
              onClick={() => {
                hapticSelection();
                setTheme('light');
              }}
              className={`app-segment-btn ${
                !autoTheme && theme === 'light' ? 'app-segment-btn-active' : ''
              }`}
            >
              {lang === 'ar' ? 'نهاري' : 'Light'}
            </button>
            <button
              type="button"
              data-testid="theme-dark-btn"
              onClick={() => {
                hapticSelection();
                setTheme('dark');
              }}
              className={`app-segment-btn ${
                !autoTheme && theme === 'dark' ? 'app-segment-btn-active' : ''
              }`}
            >
              {lang === 'ar' ? 'ليلي' : 'Dark'}
            </button>
          </div>
        </div>

        {/* Language */}
        <div className="p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Globe className="w-5 h-5 text-sky-600" />
            <div>
              <p className="text-sm font-bold text-slate-900 dark:text-white">
                {lang === 'ar' ? 'تغيير اللغة' : 'App Language'}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {lang === 'ar' ? 'العربية (RTL) أو الإنجليزية (LTR)' : 'Arabic (RTL) or English (LTR)'}
              </p>
            </div>
          </div>
          <div className="app-segment-rail">
            <button
              type="button"
              onClick={() => {
                hapticSelection();
                setLang('ar');
              }}
              className={`app-segment-btn px-4 ${
                lang === 'ar' ? 'app-segment-btn-active' : ''
              }`}
            >
              العربية
            </button>
            <button
              type="button"
              onClick={() => {
                hapticSelection();
                setLang('en');
              }}
              className={`app-segment-btn px-4 ${
                lang === 'en' ? 'app-segment-btn-active' : ''
              }`}
            >
              English
            </button>
          </div>
        </div>

        {/* Low Power Mode */}
        <div className="p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Zap className="w-5 h-5 text-amber-500" />
            <div>
              <p className="text-sm font-bold text-slate-900 dark:text-white">
                {lang === 'ar' ? 'وضع توفير الطاقة' : 'Low Power Mode'}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {lang === 'ar'
                  ? 'تقليل تكرار التحديث التلقائي للبيانات بـ 3 أضعاف وتعطيل الحركات غير الضرورية'
                  : 'Reduces background refresh frequency by 3x and disables non-essential animations'}
              </p>
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={lowPowerMode}
            data-testid="low-power-mode-toggle"
            onClick={() => {
              hapticSelection();
              setLowPowerMode(!lowPowerMode);
            }}
            className={`ui-moment-tab min-h-[38px] px-4 rounded-xl text-xs font-bold inline-flex items-center gap-2.5 ${
              lowPowerMode
                ? 'bg-amber-500 text-slate-950 shadow-sm'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
            }`}
          >
            <span
              aria-hidden="true"
              className={`ui-moment-switch w-8 h-4.5 rounded-full p-0.5 flex items-center ${
                lowPowerMode ? 'bg-slate-950/25' : 'bg-slate-300 dark:bg-slate-700'
              }`}
            >
              <span
                className={`ui-moment-thumb w-3.5 h-3.5 rounded-full bg-white shadow-xs block ${
                  lowPowerMode ? 'ltr:translate-x-3.5 rtl:-translate-x-3.5' : 'translate-x-0'
                }`}
              />
            </span>
            <span>{lowPowerMode ? (lang === 'ar' ? 'مفعل' : 'Enabled') : (lang === 'ar' ? 'معطل' : 'Disabled')}</span>
          </button>
        </div>

        {/* City Selection */}
        <div className="p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <MapPin className="w-5 h-5 text-sky-600" />
            <div>
              <p className="text-sm font-bold text-slate-900 dark:text-white">
                {lang === 'ar' ? 'اختيار المدينة الافتراضية' : 'Selected City'}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {lang === 'ar' ? 'تبديل سريع بين محافظات ومدن اليمن' : 'Quick switch across Yemen cities & governorates'}
              </p>
            </div>
          </div>
          <select
            aria-label={lang === 'ar' ? 'اختيار المدينة' : 'Select City'}
            value={cities.some((c) => c.id === activeCityId) ? activeCityId : 'mukalla'}
            onChange={(e) => {
              const found = cities.find((c) => c.id === e.target.value);
              if (found) selectCity(found);
            }}
            className="min-h-[42px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold text-slate-800 dark:text-white"
          >
            {cities.filter((c) => c.isYemen).map((c) => (
              <option key={c.id} value={c.id}>
                {lang === 'ar' ? `${c.nameAr} (${c.regionAr})` : `${c.nameEn} (${c.regionEn})`}
              </option>
            ))}
          </select>
        </div>

        {/* Temperature Unit */}
        <div className="p-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm font-bold text-slate-900 dark:text-white">
              {lang === 'ar' ? 'وحدة درجة الحرارة' : 'Temperature Unit'}
            </p>
          </div>
          <div className="app-segment-rail">
            {(['C', 'F'] as const).map((u) => (
              <button
                key={u}
                type="button"
                onClick={() => {
                  hapticSelection();
                  setTempUnit(u);
                }}
                className={`app-segment-btn px-4 ${
                  tempUnit === u ? 'app-segment-btn-active' : ''
                }`}
              >
                °{u} (
                {u === 'C'
                  ? lang === 'ar'
                    ? 'مئوية'
                    : 'Celsius'
                  : lang === 'ar'
                    ? 'فهرنهايت'
                    : 'Fahrenheit'}
                )
              </button>
            ))}
          </div>
        </div>

        {/* Wind Unit */}
        <div className="p-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm font-bold text-slate-900 dark:text-white">
              {lang === 'ar' ? 'وحدة سرعة الرياح' : 'Wind Speed Unit'}
            </p>
          </div>
          <select
            aria-label={lang === 'ar' ? 'وحدة سرعة الرياح' : 'Wind Speed Unit'}
            value={windUnit}
            onChange={(e) => setWindUnit(e.target.value as WindUnit)}
            className="min-h-[42px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold text-slate-800 dark:text-white"
          >
            <option value="kmh">{lang === 'ar' ? 'كم / ساعة (km/h)' : 'km/h'}</option>
            <option value="ms">{lang === 'ar' ? 'متر / ثانية (m/s)' : 'm/s'}</option>
            <option value="knots">{lang === 'ar' ? 'عقدة بحرية (knots)' : 'Knots'}</option>
            <option value="mph">{lang === 'ar' ? 'ميل / ساعة (mph)' : 'mph'}</option>
          </select>
        </div>

        {/* Pressure Unit */}
        <div className="p-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm font-bold text-slate-900 dark:text-white">
              {lang === 'ar' ? 'وحدة الضغط الجوي' : 'Pressure Unit'}
            </p>
          </div>
          <select
            aria-label={lang === 'ar' ? 'وحدة الضغط الجوي' : 'Pressure Unit'}
            value={pressureUnit}
            onChange={(e) => setPressureUnit(e.target.value as PressureUnit)}
            className="min-h-[42px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold text-slate-800 dark:text-white"
          >
            <option value="hPa">hPa (هكتوباسكال)</option>
            <option value="inHg">inHg (بوصة زئبق)</option>
            <option value="mmHg">mmHg (ملم زئبق)</option>
          </select>
        </div>

        {/* Notifications Quick Control */}
        <div className="p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Bell className="w-5 h-5 text-[#FFB547]" />
            <div>
              <p className="text-sm font-bold text-slate-900 dark:text-white">
                {lang === 'ar' ? 'إدارة الإشعارات السريعة' : 'Quick Alert Toggles'}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {lang === 'ar'
                  ? 'تنبيهات ما قبل المطر والعواصف والسيول'
                  : 'Pre-rain & storm/flood alerts'}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                hapticSelection();
                setNotifPrefs({...notifPrefs, preRainAlert: !notifPrefs.preRainAlert});
              }}
              className={`min-h-[38px] px-3.5 rounded-xl text-xs font-bold border ${
                notifPrefs.preRainAlert
                  ? 'bg-sky-50 dark:bg-sky-900/40 border-sky-300 dark:border-sky-700 text-sky-700 dark:text-sky-300'
                  : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-500'
              }`}
            >
              {lang === 'ar' ? 'تنبيه المطر' : 'Rain Alert'}
            </button>
            <button
              type="button"
              onClick={() => {
                hapticSelection();
                setNotifPrefs({...notifPrefs, stormAndFlood: !notifPrefs.stormAndFlood});
              }}
              className={`min-h-[38px] px-3.5 rounded-xl text-xs font-bold border ${
                notifPrefs.stormAndFlood
                  ? 'bg-amber-50 dark:bg-amber-900/30 border-amber-300 dark:border-amber-700 text-amber-800 dark:text-amber-300'
                  : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-500'
              }`}
            >
              {lang === 'ar' ? 'السيول والعواصف' : 'Storms & Floods'}
            </button>
          </div>
        </div>

        {/* GPS Location */}
        <div className="p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <MapPin className="w-5 h-5 text-sky-600" />
            <div>
              <p className="text-sm font-bold text-slate-900 dark:text-white">
                {lang === 'ar' ? 'تفعيل الموقع الجغرافي (GPS)' : 'Geolocation (GPS)'}
              </p>
              {gpsMsg && <p className="text-xs text-sky-700 dark:text-sky-400 mt-0.5">{gpsMsg}</p>}
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              hapticImpactLight();
              void handleGps();
            }}
            className="app-btn-primary px-4 py-2 text-xs"
          >
            {lang === 'ar' ? 'تحديد موقعي الآن' : 'Detect Location'}
          </button>
        </div>
      </div>

      {/* Shortcuts to Management & Privacy */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => navigateToFeature('cities')}
          className="ui-moment-card rounded-2xl bg-gradient-to-br from-[#0F3D3E] via-[#115E59] to-[#0B2E30] dark:from-[#0C2F30] dark:via-[#134E4A] dark:to-[#082224] border border-[#2DD4BF]/45 hover:border-[#F3D078]/70 p-4 text-start flex items-center gap-3 shadow-[0_8px_22px_rgba(15,61,62,0.35)]"
        >
          <span className="w-9 h-9 rounded-xl bg-white/15 backdrop-blur-md border border-white/25 flex items-center justify-center shrink-0">
            <MapPin className="w-4.5 h-4.5 text-[#5EEAD4]" />
          </span>
          <span className="text-sm font-bold text-[#F0FDFA]">
            {lang === 'ar' ? 'إدارة المدن المفضلة والمقارنة' : 'Manage Favorite Cities'}
          </span>
        </button>

        <button
          type="button"
          onClick={() => navigateToFeature('notifications')}
          className="ui-moment-card rounded-2xl bg-gradient-to-br from-[#1D4ED8]/90 via-[#0369A1]/92 to-[#0B234A]/95 border border-sky-300/35 hover:border-sky-200/60 p-4 text-start flex items-center gap-3 shadow-[0_8px_22px_rgba(2,132,199,0.28)]"
        >
          <span className="w-9 h-9 rounded-xl bg-white/15 backdrop-blur-md border border-white/25 flex items-center justify-center shrink-0">
            <Bell className="w-4.5 h-4.5 text-sky-200" />
          </span>
          <span className="text-sm font-bold text-white">
            {lang === 'ar' ? 'مركز الإشعارات الذكية' : 'Smart Notifications Center'}
          </span>
        </button>

        <button
          type="button"
          onClick={() => navigateToFeature('about')}
          className="ui-moment-card rounded-2xl bg-gradient-to-br from-[#0F766E]/90 via-[#0891B2]/90 to-[#0B234A]/95 border border-teal-300/35 hover:border-teal-200/60 p-4 text-start flex items-center gap-3 shadow-[0_8px_22px_rgba(13,148,136,0.26)]"
        >
          <span className="w-9 h-9 rounded-xl bg-white/15 backdrop-blur-md border border-white/25 flex items-center justify-center shrink-0">
            <Shield className="w-4.5 h-4.5 text-teal-200" />
          </span>
          <span className="text-sm font-bold text-white">
            {lang === 'ar' ? 'الخصوصية وشروط الاستخدام وحول التطبيق' : 'Privacy Policy, Terms & App Info'}
          </span>
        </button>

        <button
          type="button"
          onClick={() => navigateToFeature('chat')}
          className="ui-moment-card rounded-2xl bg-gradient-to-br from-[#075985]/95 via-[#0B234A]/95 to-[#06142B]/98 border border-sky-300/35 hover:border-sky-200/60 p-4 text-start flex items-center gap-3 shadow-[0_8px_22px_rgba(7,89,133,0.28)]"
        >
          <span className="w-9 h-9 rounded-xl bg-white/15 backdrop-blur-md border border-white/25 flex items-center justify-center shrink-0">
            <MessageSquare className="w-4.5 h-4.5 text-sky-200" />
          </span>
          <span className="text-sm font-bold text-white">
            {lang === 'ar' ? 'التواصل المباشر مع المطور' : 'Contact Developer'}
          </span>
        </button>
      </div>
    </div>
  );
};

export const AboutView: React.FC = () => {
  const {lang} = useApp();
  const [content, setContent] = useState<PageContentConfig | null>(null);

  useEffect(() => {
    fetch('/api/content')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d) setContent(d);
      })
      .catch(() => {});
  }, []);

  return (
    <div className="space-y-6">
      <section className="app-card rounded-3xl p-6 flex flex-col sm:flex-row items-center gap-5">
        <img
          src={samaLogoMarkImg}
          alt="طقس اليمن"
          referrerPolicy="no-referrer"
          className="w-20 h-20 rounded-2xl object-cover border border-sky-200 dark:border-slate-700 shrink-0"
        />
        <div>
          <h1 className="text-2xl font-extrabold text-[#0B234A] dark:text-white">
            طقس اليمن — Yemen Weather
          </h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-sky-100/80 leading-relaxed">
            {content
              ? lang === 'ar'
                ? content.aboutAr
                : content.aboutEn
              : lang === 'ar'
                ? 'منصة الطقس المباشر والملاحة البحرية لجميع محافظات اليمن والعالم.'
                : 'Live weather and marine navigation platform for Yemen and the world.'}
          </p>
        </div>
      </section>

      <section className="app-card rounded-3xl p-6 space-y-3">
        <h2 className="text-base font-bold text-[#0B234A] dark:text-white flex items-center gap-2">
          <Shield className="w-4 h-4 text-sky-600" />
          <span>{lang === 'ar' ? 'سياسة الخصوصية' : 'Privacy Policy'}</span>
        </h2>
        <p className="text-sm text-slate-600 dark:text-sky-100/80 leading-relaxed">
          {content
            ? lang === 'ar'
              ? content.privacyAr
              : content.privacyEn
            : ''}
        </p>
      </section>

      <section className="app-card rounded-3xl p-6 space-y-3">
        <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <Info className="w-4 h-4 text-sky-600" />
          <span>{lang === 'ar' ? 'مصادر البيانات والبنية التقنية' : 'Data Sources & Technical Infrastructure'}</span>
        </h2>
        <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
          {content
            ? lang === 'ar'
              ? content.termsAr
              : content.termsEn
            : lang === 'ar'
              ? 'تتم إدارة مصادر البيانات الجوية والبحرية عبر الفريق التقني المتخصص لتطبيق طقس اليمن، من خلال منظومة خوادم وسيرفرات مطورة تعمل وفق اتفاقيات وشراكات تقنية مع مواقع ومراكز الطقس العالمية، ويتم بث البيانات وتحديثها عبر سيرفرات عالية الدقة والاعتمادية.'
              : 'Weather and marine data streams are managed by the Yemen Weather technical team through custom-developed servers operating under official agreements with global weather platforms, broadcasting verified data over high-precision, high-availability servers.'}
        </p>
        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400 space-y-2 leading-relaxed">
          <p>
            <strong className="text-slate-700 dark:text-slate-200">
              {lang === 'ar' ? 'الفريق التقني والاتفاقيات العالمية:' : 'Technical Team & Global Agreements:'}
            </strong>{' '}
            {lang === 'ar'
              ? 'يتولى الفريق التقني للتطبيق تنسيق وتأمين تدفقات الأرصاد عبر اتفاقيات معتمدة مع مواقع ومراكز الطقس العالمية الموثوقة، مع مواءمة النماذج المناخية والخرائط الجوية والبحرية باستمرار.'
              : 'Our technical team coordinates and secures meteorological feeds via official agreements with trusted global weather platforms, continuously aligning atmospheric and marine models.'}
          </p>
          <p>
            <strong className="text-slate-700 dark:text-slate-200">
              {lang === 'ar' ? 'خوادم مطورة وبث عالي الدقة:' : 'Developed Servers & High-Precision Broadcasting:'}
            </strong>{' '}
            {lang === 'ar'
              ? 'تُعالج جميع القراءات والتنبؤات عبر خوادم وسيرفرات مطورة تقوم بالتحقق والمطابقة الفورية ومعايرة الدقة قبل بث البيانات لحظياً للمستخدمين في كافة محافظات اليمن بسرعة واستقرار.'
              : 'All readings and forecasts pass through custom-developed servers that perform real-time verification and precision calibration before broadcasting live updates across all Yemeni governorates.'}
          </p>
          <p>
            <strong className="text-slate-700 dark:text-slate-200">
              {lang === 'ar' ? 'استمرارية الخدمة والموثوقية:' : 'Service Continuity & Reliability:'}
            </strong>{' '}
            {lang === 'ar'
              ? 'تعمل منظومة البث بمراقبة تقنية متواصلة على مدار الساعة لضمان وصول التحديثات والإنذارات المبكرة دون انقطاع أثناء التقلبات الجوية، وتُقدَّم البيانات للإرشاد والتخطيط مع الالتزام بتعليمات الجهات الرسمية المختصة.'
              : 'Our broadcasting infrastructure is monitored 24/7 to keep updates and early warnings uninterrupted during severe weather, serving as guidance alongside official public safety directives.'}
          </p>
        </div>
      </section>
    </div>
  );
};
