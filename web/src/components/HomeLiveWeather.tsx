import React from 'react';
import {
  AlertTriangle,
  Anchor,
  ArrowLeft,
  ArrowRight,
  Bot,
  Calendar,
  Clock,
  Cloud,
  Compass,
  Droplets,
  Eye,
  Gauge,
  RefreshCw,
  Sun,
  Sunrise,
  Sunset,
  Thermometer,
  Umbrella,
  Wind,
} from 'lucide-react';
import {useApp} from '../context/AppContext';
import {
  classifyAqi,
  classifyWmoCode,
  convertPressure,
  convertTemp,
  convertWind,
  formatTemp,
  getWindCompass,
  pressureUnitLabel,
  windUnitLabel,
} from '../utils/weatherLogic';
import {formatUnavailableText} from '../utils/weatherSourcePolicy';
import {t} from '../utils/i18n';
import {BrandSkyLogo, WeatherIcon} from './WeatherIcon';

function formatHourAmPm(isoTime: string): string {
  const hour24 = Number(isoTime.slice(11, 13));
  if (Number.isNaN(hour24)) return isoTime.slice(11, 16);
  const suffix = hour24 >= 12 ? 'PM' : 'AM';
  const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
  return `${hour12} ${suffix}`;
}

function formatDayName(isoDate: string, idx: number, lang: 'ar' | 'en'): {top: string; sub?: string} {
  const d = new Date(`${isoDate}T12:00:00`);
  const dayLabel = d.toLocaleDateString(lang === 'ar' ? 'ar-YE' : 'en-US', {weekday: 'long'});
  const shortEn = d.toLocaleDateString('en-US', {weekday: 'short'});
  if (idx === 0) {
    return {
      top: lang === 'ar' ? 'اليوم' : 'Today',
      sub: lang === 'ar' ? dayLabel : shortEn,
    };
  }
  return {top: lang === 'ar' ? dayLabel : shortEn};
}

export const HomeLiveWeather: React.FC = () => {
  const {
    lang,
    tempUnit,
    windUnit,
    pressureUnit,
    weather,
    weatherLoading,
    weatherError,
    refreshWeather,
    cities,
    favoriteIds,
    selectedCityId,
    selectCity,
    setActiveTab,
    navigateToFeature,
    isOnline,
  } = useApp();

  const copy = t(lang);
  const favCities = cities.filter((c) => favoriteIds.includes(c.id));

  if (weatherLoading && !weather) {
    return (
      <div className="space-y-4 animate-pulse pt-6">
        <div className="h-24 w-48 mx-auto rounded-2xl bg-[#0B234A]/20" />
        <div className="h-64 rounded-[28px] bg-[#0B234A]/20" />
        <div className="h-36 rounded-[24px] bg-[#0B234A]/15" />
        <div className="h-44 rounded-[24px] bg-[#0B234A]/15" />
      </div>
    );
  }

  if (!weather) {
    return (
      <div className="mt-8 rounded-[28px] bg-[#0B234A]/92 backdrop-blur-xl border border-[#1E4480] p-8 text-center text-white shadow-xl">
        <p className="font-semibold">
          {weatherError || (lang === 'ar' ? 'تعذر تحميل بيانات الطقس حالياً.' : 'Unable to load weather telemetry.')}
        </p>
        <button
          type="button"
          onClick={refreshWeather}
          className="mt-4 inline-flex items-center gap-2 rounded-full bg-sky-500 hover:bg-sky-400 px-5 py-2.5 text-sm font-bold text-white"
        >
          <RefreshCw className="w-4 h-4" />
          <span>{copy.refresh}</span>
        </button>
      </div>
    );
  }

  const {city, current, hourly, daily, marine, alerts} = weather;
  const cond = classifyWmoCode(current.weatherCode);
  const aqiInfo = classifyAqi(current.aqi, lang);
  const windDir = getWindCompass(current.windDirectionDeg, lang);
  const updatedTimeStr = new Date(weather.updatedAt).toLocaleTimeString(lang === 'ar' ? 'ar-YE' : 'en-US', {
    hour: '2-digit',
    minute: '2-digit',
  });

  const sunriseStr = current.sunrise ? current.sunrise.slice(11, 16) : '--:--';
  const sunsetStr = current.sunset ? current.sunset.slice(11, 16) : '--:--';
  const unavailableLabel = formatUnavailableText(lang);
  const isStaleOrCached = !isOnline || weather.cached || weather.dataOrigin === 'stale_cache';

  // Sample every 3 hours for clean 5-slot (mobile) / 7-slot (desktop) horizontal strip
  const sampledHourly = hourly.filter((_, i) => i % 3 === 0).slice(0, 7);
  const mobileHourly = sampledHourly.slice(0, 5);
  const sevenDays = daily.slice(0, 7);

  const extendedMetrics = [
    {
      label: copy.feelsLike,
      value: current.feelsLikeC !== null ? `${convertTemp(current.feelsLikeC, tempUnit)}°${tempUnit}` : '--',
      sub: `${copy.dewPoint}: ${formatTemp(current.dewPointC, tempUnit)}`,
      icon: Thermometer,
    },
    {
      label: copy.uvIndex,
      value: current.uvIndex !== null ? current.uvIndex.toFixed(1) : '--',
      sub:
        current.uvIndex === null
          ? unavailableLabel
          : current.uvIndex >= 8
            ? lang === 'ar'
              ? 'مرتفع جداً'
              : 'Very High'
            : current.uvIndex >= 5
              ? lang === 'ar'
                ? 'متوسط إلى مرتفع'
                : 'Moderate–High'
              : lang === 'ar'
                ? 'منخفض'
                : 'Low',
      icon: Sun,
    },
    {
      label: copy.clouds,
      value: current.cloudCover !== null ? `${Math.round(current.cloudCover)}%` : '--',
      sub: lang === 'ar' ? 'غطاء السحب' : 'Cloud Cover',
      icon: Cloud,
    },
    {
      label: copy.rainChance,
      value: current.precipProbability !== null ? `${Math.round(current.precipProbability)}%` : '--',
      sub:
        current.precipMm !== null
          ? `${copy.rainAmount}: ${current.precipMm.toFixed(1)} ${lang === 'ar' ? 'ملم' : 'mm'}`
          : `${copy.rainAmount}: ${unavailableLabel}`,
      icon: Umbrella,
    },
    {
      label: copy.airQuality,
      value: current.aqi !== null ? `AQI ${Math.round(current.aqi)}` : unavailableLabel,
      sub: aqiInfo.label,
      icon: Compass,
    },
    {
      label: `${copy.sunrise} / ${copy.sunset}`,
      value: `${sunriseStr}`,
      sub: `${copy.sunset}: ${sunsetStr}`,
      icon: Sunrise,
    },
  ];

  const BackIcon = lang === 'ar' ? ArrowRight : ArrowLeft;

  return (
    <div data-testid="live-weather-details" className="space-y-3.5 md:space-y-6">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          data-testid="live-back-home-btn"
          onClick={() => setActiveTab('home')}
          className="min-h-[40px] inline-flex items-center gap-1.5 rounded-full bg-[#0B234A] hover:bg-[#113163] backdrop-blur-md border border-sky-300/30 px-3.5 py-1.5 text-xs font-extrabold text-white shadow-sm transition-colors"
        >
          <BackIcon className="w-4 h-4" />
          <span>{lang === 'ar' ? 'الشاشة الرئيسية' : 'Home Hub'}</span>
        </button>
        <span className="text-[11px] font-bold text-[#0B234A]/80 dark:text-sky-200/85 truncate">
          {weather.source}
        </span>
      </div>

      {/* Offline or cached notice */}
      {isStaleOrCached && (
        <div className="rounded-2xl bg-amber-600/95 backdrop-blur-md text-white px-4 py-2 text-xs font-bold flex items-center justify-between gap-2 shadow-sm">
          <span>
            {weather.dataOrigin === 'stale_cache'
              ? lang === 'ar'
                ? 'بيانات مخزنة قديمة (ليست قياساً حياً مباشراً)'
                : 'Cached / stale snapshot (not live measurements)'
              : copy.cachedOffline}
          </span>
          <span className="font-mono-tabular shrink-0">{updatedTimeStr}</span>
        </div>
      )}

      {weather.fallbackUsed && (weather.fallbackReasonAr || weather.fallbackReasonEn) && (
        <div className="rounded-2xl bg-[#0B234A]/85 border border-amber-300/40 text-amber-100 px-4 py-2 text-xs font-semibold">
          {lang === 'ar' ? weather.fallbackReasonAr : weather.fallbackReasonEn}
        </div>
      )}

      {/* Centered Hero Brand Lockup over Atmospheric Horizon Backdrop */}
      <div className="pt-0.5 pb-1 text-center select-none">
        <BrandSkyLogo className="w-14 h-10 md:w-20 md:h-14 mx-auto drop-shadow-[0_4px_10px_rgba(11,35,74,0.18)]" />
        <h2 className="mt-0.5 text-2xl md:text-3xl font-extrabold text-[#0B234A] dark:text-white tracking-tight">
          طقس اليمن
        </h2>
        <p className="text-xs md:text-sm font-bold text-slate-600 dark:text-sky-200 tracking-wide">
          Yemen Weather
        </p>
        <div className="mt-1.5 flex items-center justify-center gap-3 max-w-xs mx-auto">
          <span className="h-px flex-1 bg-sky-700/25 dark:bg-sky-300/30" />
          <span className="text-xs font-bold text-[#0B234A] dark:text-sky-100 whitespace-nowrap">
            {copy.tagline}
          </span>
          <span className="h-px flex-1 bg-sky-700/25 dark:bg-sky-300/30" />
        </div>
      </div>

      {/* Desktop 2-Column Balanced Split / Mobile Exact Reference Stack */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 md:gap-6 items-start">
        {/* Column A (7 cols on desktop): Primary Glass Weather Card + Next Hours */}
        <div className="lg:col-span-7 space-y-3.5 md:space-y-5">
          {/* Card 1: Primary Frosted Navy Glass Live Weather Card */}
          <section className="overflow-hidden rounded-[26px] bg-gradient-to-b from-[#0C264F]/95 via-[#0B234A]/95 to-[#071A38]/95 backdrop-blur-md border border-sky-300/25 shadow-[0_18px_42px_rgba(11,35,74,0.28)] p-4 md:p-6 text-white">
            {/* Subtle top bar inside card: Active City Name + Last Updated + Refresh */}
            <div className="flex items-center justify-between gap-2 text-xs text-sky-100/85">
              <div className="flex items-center gap-1.5 min-w-0">
                <h1 className="text-sm md:text-base font-extrabold text-white truncate">
                  {lang === 'ar' ? city.nameAr : city.nameEn}
                </h1>
                <span aria-hidden="true">·</span>
                <span className="truncate opacity-85">
                  {lang === 'ar' ? city.regionAr : city.regionEn}
                </span>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <span className="font-mono-tabular text-[11px] opacity-80">
                  {updatedTimeStr}
                </span>
                <button
                  type="button"
                  onClick={refreshWeather}
                  aria-label={copy.refresh}
                  className="w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 flex items-center justify-center transition-colors"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${weatherLoading ? 'animate-spin' : ''}`} />
                </button>
              </div>
            </div>

            {/* Giant Temperature (Left) + Glossy 3D Weather Icon (Right) matching reference */}
            <div dir="ltr" className="mt-2 flex items-center justify-between gap-4 px-2 md:px-4">
              <div className="inline-flex items-start text-white tabular-nums leading-none">
                <span className="text-6xl md:text-7xl font-extrabold tracking-tight drop-shadow-sm">
                  {current.tempC !== null ? convertTemp(current.tempC, tempUnit) : '--'}
                </span>
                <span className="text-3xl md:text-4xl font-bold mt-1 ms-0.5">°{tempUnit}</span>
              </div>

              <WeatherIcon
                code={current.weatherCode}
                isDay={current.isDay}
                className="w-20 h-20 md:w-28 md:h-28 shrink-0"
              />
            </div>

            {/* Condition + High/Low + Humidity Centered */}
            <div className="mt-1 text-center">
              <p className="text-xl md:text-2xl font-bold text-white tracking-tight">
                {lang === 'ar' ? cond.labelAr : cond.labelEn}
              </p>

              <div className="mt-2 flex items-center justify-center gap-4 text-sm md:text-base font-bold text-white tabular-nums">
                <span className="inline-flex items-center gap-1.5">
                  <Thermometer className="w-4 h-4 text-orange-400 shrink-0" />
                  <span dir="ltr">
                    {formatTemp(current.lowC, tempUnit)} / {formatTemp(current.highC, tempUnit)}
                  </span>
                </span>
                <span className="h-4 w-px bg-white/25" aria-hidden="true" />
                <span className="inline-flex items-center gap-1.5">
                  <Droplets className="w-4 h-4 text-sky-300 shrink-0" />
                  <span>{current.humidity !== null ? `${Math.round(current.humidity)}%` : '--'}</span>
                </span>
              </div>
            </div>

            {/* Divider + 3 Key Metrics Strip (Wind Speed | Visibility | Pressure) */}
            <div className="mt-4 pt-3.5 border-t border-white/15 grid grid-cols-3 divide-x divide-white/15 rtl:divide-x-reverse text-center">
              <div className="px-1.5 flex flex-col items-center">
                <Wind className="w-4 h-4 md:w-5 md:h-5 text-sky-100/90 mb-1" />
                <span className="text-sm md:text-base font-bold text-white tabular-nums whitespace-nowrap">
                  {current.windSpeedKmh !== null
                    ? `${convertWind(current.windSpeedKmh, windUnit)} ${windUnitLabel(windUnit, lang)}`
                    : '--'}
                </span>
                <span className="text-[11px] text-sky-100/75 mt-0.5">
                  {copy.windSpeedLabel}
                </span>
              </div>

              <div className="px-1.5 flex flex-col items-center">
                <Eye className="w-4 h-4 md:w-5 md:h-5 text-sky-100/90 mb-1" />
                <span className="text-sm md:text-base font-bold text-white tabular-nums whitespace-nowrap">
                  {current.visibilityKm !== null
                    ? `${Math.round(current.visibilityKm)} ${lang === 'ar' ? 'كم' : 'km'}`
                    : '--'}
                </span>
                <span className="text-[11px] text-sky-100/75 mt-0.5">
                  {copy.visibilityRange}
                </span>
              </div>

              <div className="px-1.5 flex flex-col items-center">
                <Gauge className="w-4 h-4 md:w-5 md:h-5 text-sky-100/90 mb-1" />
                <span dir="ltr" className="text-sm md:text-base font-bold text-white tabular-nums whitespace-nowrap">
                  {current.pressureHpa !== null
                    ? `${convertPressure(current.pressureHpa, pressureUnit)} ${
                        pressureUnit === 'hPa' ? 'hPa' : pressureUnitLabel(pressureUnit, lang)
                      }`
                    : '--'}
                </span>
                <span className="text-[11px] text-sky-100/75 mt-0.5">
                  {copy.pressure}
                </span>
              </div>
            </div>
          </section>

          {/* Card 2: Next Hours ("الساعة القادمة") */}
          <section className="overflow-hidden rounded-[22px] bg-[#0B234A]/92 backdrop-blur-md border border-sky-300/25 p-3.5 md:p-5 text-white shadow-[0_12px_32px_rgba(11,35,74,0.2)]">
            <div className="flex items-center justify-between mb-2.5">
              <button
                type="button"
                onClick={() => setActiveTab('forecasts')}
                className="inline-flex items-center gap-2 text-sm md:text-base font-bold text-white hover:text-sky-200 transition-colors"
              >
                <Clock className="w-4 h-4 text-sky-200" />
                <span>{copy.nextHours}</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('forecasts')}
                className="text-xs font-semibold text-sky-200 hover:text-white transition-colors"
              >
                {lang === 'ar' ? '24 ساعة' : '24h Details'}
              </button>
            </div>

            {/* Mobile 5-slot / Desktop 7-slot hourly row */}
            <div className="grid grid-cols-5 md:hidden gap-1 text-center">
              {mobileHourly.map((h, idx) => {
                const isHighlight = idx === 2 || (mobileHourly.length < 3 && idx === 0);
                return (
                  <div
                    key={h.time}
                    className={`rounded-2xl py-1.5 px-1 flex flex-col items-center gap-1.5 transition-colors ${
                      isHighlight
                        ? 'bg-sky-400/18 shadow-[inset_0_0_16px_rgba(56,189,248,0.22)]'
                        : ''
                    }`}
                  >
                    <span dir="ltr" className="text-[11px] font-semibold text-sky-100/90 tabular-nums">
                      {formatHourAmPm(h.time)}
                    </span>
                    <WeatherIcon code={h.weatherCode} isDay={h.isDay} className="w-7 h-7" />
                    <span dir="ltr" className="text-sm font-bold text-white tabular-nums">
                      {formatTemp(h.tempC, tempUnit)}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="hidden md:grid grid-cols-7 gap-2 text-center">
              {sampledHourly.map((h, idx) => {
                const isHighlight = idx === 0;
                return (
                  <div
                    key={h.time}
                    className={`rounded-2xl py-2.5 px-1.5 flex flex-col items-center gap-2 ${
                      isHighlight
                        ? 'bg-sky-400/20 border border-white/20'
                        : 'hover:bg-white/10 transition-colors'
                    }`}
                  >
                    <span dir="ltr" className="text-xs font-semibold text-sky-100/90 tabular-nums">
                      {formatHourAmPm(h.time)}
                    </span>
                    <WeatherIcon code={h.weatherCode} isDay={h.isDay} className="w-9 h-9" />
                    <span dir="ltr" className="text-base font-bold text-white tabular-nums">
                      {formatTemp(h.tempC, tempUnit)}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        {/* Column B (5 cols on desktop): 7-Day Forecast Card + Quick Marine & Alerts */}
        <div className="lg:col-span-5 space-y-3.5 md:space-y-5">
          {/* Card 3: 7-Day Forecast ("توقعات 7 أيام") */}
          <section className="overflow-hidden rounded-[22px] bg-[#0B234A]/92 backdrop-blur-md border border-sky-300/25 p-3.5 md:p-5 text-white shadow-[0_12px_32px_rgba(11,35,74,0.2)]">
            <div className="flex items-center justify-between mb-3.5">
              <button
                type="button"
                onClick={() => setActiveTab('forecasts')}
                className="inline-flex items-center gap-2 text-sm md:text-base font-bold text-white hover:text-sky-200 transition-colors"
              >
                <Calendar className="w-4 h-4 text-sky-200" />
                <span>{copy.forecast7Days}</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('forecasts')}
                className="text-xs font-semibold text-sky-200 hover:text-white transition-colors"
              >
                {lang === 'ar' ? '14 يوماً' : '14 Days'}
              </button>
            </div>

            <div className="grid grid-cols-7 gap-1 text-center items-end">
              {sevenDays.map((d, idx) => {
                const {top, sub} = formatDayName(d.date, idx, lang);
                return (
                  <div
                    key={d.date}
                    className={`rounded-2xl py-2 px-0.5 flex flex-col items-center justify-between gap-2 ${
                      idx === 0 ? 'bg-white/10 border border-white/15' : ''
                    }`}
                  >
                    <div className="min-h-[30px] flex flex-col items-center justify-center leading-tight">
                      <span className="text-[11px] font-bold text-white truncate max-w-[46px]">
                        {top}
                      </span>
                      {sub && (
                        <span className="text-[10px] text-sky-100/80 truncate max-w-[46px]">
                          {sub}
                        </span>
                      )}
                    </div>
                    <WeatherIcon code={d.weatherCode} isDay={true} className="w-7 h-7 md:w-8 md:h-8" />
                    <div dir="ltr" className="flex flex-col items-center leading-tight tabular-nums">
                      <span className="text-sm font-extrabold text-white">
                        {formatTemp(d.highC, tempUnit)}
                      </span>
                      <span className="text-xs font-medium text-sky-100/75 mt-0.5">
                        {formatTemp(d.lowC, tempUnit)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Active Official Alert Banner (when alerts exist) */}
          {alerts.length > 0 && (
            <button
              type="button"
              onClick={() => navigateToFeature('alerts')}
              className="w-full text-start rounded-[22px] bg-[#2B1D08]/92 hover:bg-[#3A270B] backdrop-blur-xl border border-amber-400/50 p-4 flex items-center justify-between gap-3 text-white shadow-lg transition-colors"
            >
              <div className="flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-amber-300 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-bold text-white">
                    {lang === 'ar' ? alerts[0].titleAr : alerts[0].titleEn}
                  </p>
                  <p className="text-xs text-amber-100/90 mt-0.5 line-clamp-1">
                    {lang === 'ar' ? alerts[0].descriptionAr : alerts[0].descriptionEn}
                  </p>
                </div>
              </div>
              <span className="text-xs font-bold text-amber-200 whitespace-nowrap shrink-0">
                {lang === 'ar' ? `عرض (${alerts.length})` : `View (${alerts.length})`}
              </span>
            </button>
          )}

          {/* Marine & Sama AI Quick Cards on Desktop Sidebar / Below 7-Day on Mobile */}
          <section className="rounded-[24px] bg-[#0B234A]/92 backdrop-blur-xl border border-sky-300/25 p-4 md:p-5 text-white space-y-3 shadow-[0_12px_32px_rgba(11,35,74,0.2)]">
            <div className="flex items-start gap-3.5">
              <div className="w-11 h-11 rounded-2xl bg-sky-400/20 border border-white/20 text-sky-100 flex items-center justify-center shrink-0">
                <Anchor className="w-5 h-5" />
              </div>
              <div className="flex-1 min-w-0">
                <h2 className="text-sm font-bold text-white truncate">
                  {copy.marine} — {lang === 'ar' ? marine.coastNameAr : marine.coastNameEn}
                </h2>
                <p className="mt-1 text-xs text-sky-100/85 line-clamp-2">
                  {lang === 'ar' ? marine.fishingAdviceAr : marine.fishingAdviceEn}
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-3 text-xs font-semibold text-white tabular-nums">
                  <span>
                    {copy.waveHeight}:{' '}
                    {marine.waveHeightM !== null ? `${marine.waveHeightM} ${lang === 'ar' ? 'م' : 'm'}` : '--'}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {copy.seaTemp}: {formatTemp(marine.seaSurfaceTempC, tempUnit)}
                  </span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => navigateToFeature('marine')}
                className="min-h-[42px] px-3 py-2 rounded-xl bg-white/15 hover:bg-white/25 border border-white/20 text-xs font-bold text-white transition-colors"
              >
                {lang === 'ar' ? 'البحر والمد والجزر' : 'Marine & Tides'}
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('assistant')}
                className="min-h-[42px] px-3 py-2 rounded-xl bg-sky-500/80 hover:bg-sky-400 text-xs font-bold text-white inline-flex items-center justify-center gap-1.5 transition-colors"
              >
                <Bot className="w-4 h-4" />
                <span>{copy.nav.assistant}</span>
              </button>
            </div>
          </section>
        </div>
      </div>

      {/* Favorite Cities Quick Strip + Extended Meteorological Telemetry */}
      <div className="space-y-4 pt-1">
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          {favCities.map((fc) => {
            const active = fc.id === city.id || fc.id === selectedCityId;
            const isSocotraIsland = fc.id === 'socotra';
            if (isSocotraIsland) {
              return (
                <button
                  key={fc.id}
                  type="button"
                  onClick={() => selectCity(fc)}
                  style={{borderRadius: '58% 42% 62% 38% / 68% 46% 54% 32%'}}
                  className={`min-h-[42px] px-5 py-2 text-xs font-extrabold whitespace-nowrap shrink-0 transition-all border inline-flex items-center gap-1.5 ${
                    active
                      ? 'bg-gradient-to-b from-emerald-400 via-teal-500 to-sky-500 border-amber-200/85 text-white shadow-[0_0_20px_rgba(45,212,191,0.55),inset_0_-3px_0_rgba(253,230,138,0.7)]'
                      : 'bg-gradient-to-b from-emerald-500/30 via-teal-500/30 to-sky-600/40 border-teal-200/50 text-white shadow-[0_4px_14px_rgba(6,95,70,0.3),inset_0_-2.5px_0_rgba(253,230,138,0.5)] hover:from-emerald-500/40 hover:to-sky-500/50'
                  }`}
                >
                  <svg
                    viewBox="0 0 24 24"
                    className="w-4 h-4 shrink-0 drop-shadow-sm"
                    aria-hidden="true"
                  >
                    <path
                      d="M3 16.5c2.2-3.5 5.4-5 9-5s6.8 1.5 9 5H3z"
                      fill="#34d399"
                    />
                    <path
                      d="M2.5 16.5c4.5 1 14.5 1 19 0 .4.9-.3 1.5-1.4 1.5H3.9c-1.1 0-1.8-.6-1.4-1.5z"
                      fill="#fde68a"
                    />
                    <path
                      d="M12 12V7.5m0 0c-1.8-.8-3.4-.3-4.2.9m4.2-.9c1.9-.9 3.5-.3 4.2.9m-4.2-.9c-.4-1.6-1.8-2.6-3.4-2.3m3.4 2.3c.6-1.6 2-2.5 3.6-2.1"
                      stroke="#a7f3d0"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      fill="none"
                    />
                    <path
                      d="M2 20c2-.9 4-.9 6 0s4 .9 6 0 4-.9 6 0"
                      stroke="#7dd3fc"
                      strokeWidth="1.6"
                      strokeLinecap="round"
                      fill="none"
                    />
                  </svg>
                  <span className="drop-shadow-sm">{lang === 'ar' ? fc.nameAr : fc.nameEn}</span>
                </button>
              );
            }
            return (
              <button
                key={fc.id}
                type="button"
                onClick={() => selectCity(fc)}
                className={`min-h-[40px] px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap shrink-0 transition-colors border ${
                  active
                    ? 'bg-sky-500 border-sky-300 text-white shadow-[0_0_16px_rgba(56,189,248,0.4)]'
                    : 'bg-[#0B234A]/85 border-sky-300/25 text-sky-50 hover:bg-[#113163]'
                }`}
              >
                {lang === 'ar' ? fc.nameAr : fc.nameEn}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => navigateToFeature('cities')}
            className="min-h-[40px] px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap shrink-0 bg-[#0B234A] hover:bg-[#113163] border border-sky-300/30 text-white transition-colors"
          >
            {lang === 'ar' ? '+ كل المدن والمقارنة' : '+ All Cities & Compare'}
          </button>
        </div>

        {/* Extended Telemetry Grid (Feels Like, UV, Clouds, Rain, AQI, Sunrise/Sunset, Wind Dir) */}
        <section className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
          {extendedMetrics.map((m) => {
            const Icon = m.icon;
            return (
              <div
                key={m.label}
                className="rounded-2xl bg-[#0B234A]/92 backdrop-blur-xl border border-sky-300/25 p-4 text-white flex flex-col justify-between shadow-md"
              >
                <div className="flex items-center justify-between text-sky-100/80">
                  <span className="text-xs font-semibold truncate">{m.label}</span>
                  <Icon className="w-4 h-4 text-sky-200 shrink-0" />
                </div>
                <div className="mt-2.5 text-lg font-extrabold text-white tabular-nums">
                  {m.value}
                </div>
                <div className="mt-1 text-[11px] text-sky-100/75 truncate">{m.sub}</div>
              </div>
            );
          })}
        </section>

        {/* Quiet Wind Gusts & Sunset Meta Footer */}
        <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs font-semibold text-slate-600 dark:text-sky-200/80 pt-1">
          <span>
            {copy.wind}: {windDir} (
            {current.windGustsKmh !== null
              ? `${convertWind(current.windGustsKmh, windUnit)} ${windUnitLabel(windUnit, lang)} `
              : '-- '}
            {lang === 'ar' ? 'هبات' : 'gusts'})
          </span>
          <span aria-hidden="true">·</span>
          <span className="inline-flex items-center gap-1">
            <Sunset className="w-3.5 h-3.5 text-amber-500 dark:text-amber-300" />
            {copy.sunset}: {sunsetStr}
          </span>
          <span aria-hidden="true">·</span>
          <span>
            {copy.lastUpdated}: {updatedTimeStr}
          </span>
        </div>
      </div>
    </div>
  );
};
