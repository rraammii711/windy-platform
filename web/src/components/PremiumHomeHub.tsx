import React, {useEffect, useRef, useState} from 'react';
import {
  Bell,
  ChevronDown,
  Droplets,
  Gauge,
  LocateFixed,
  MapPin,
  Moon,
  Search,
  Settings,
  Sun,
  Thermometer,
  Umbrella,
  Wind,
} from 'lucide-react';
import {useApp} from '../context/AppContext';
import {
  classifyWmoCode,
  convertPressure,
  convertTemp,
  convertWind,
  formatTemp,
  pressureUnitLabel,
  windUnitLabel,
} from '../utils/weatherLogic';
import {Hero3DWeatherIcon} from './Weather3DIcons';
import {WeatherIcon} from './WeatherIcon';
import {PullToRefreshCloudIndicator} from './PullToRefreshCloudIndicator';
import {
  PTR_ACTIVATION_SLOP_PX,
  PTR_CLICK_SUPPRESS_PX,
  PTR_THRESHOLD_PX,
  computePullDistance,
  evaluatePullProgress,
  resolvePullPhaseAfterRelease,
  shouldEngagePullGesture,
  type PullToRefreshPhase,
} from '../utils/pullToRefreshLogic';
import {
  hapticImpactLight,
  hapticImpactMedium,
  hapticSelection,
  hapticSuccess,
  hapticWarning,
} from '../utils/haptics';

import heroDayImg from '../assets/images/hadramout_wadi_shibam_1795127102478.webp';
import heroNightImg from '../assets/images/regenerated_image_1797109715505.jpg';
import samaLogoMark from '../assets/images/sama_logo_transparent.svg';
import tileMapsImg from '../assets/images/tile_weather_maps_1795394927634.webp';
import tileRainImg from '../assets/images/tile_rain_floods_1795394928430.webp';
import tileHeritageImg from '../assets/images/tile_heritage_calendar_1795394927291.webp';
import tileAlertsImg from '../assets/images/tile_alerts_1795394928167.webp';

function formatDayShort(dateStr: string, lang: 'ar' | 'en'): string {
  try {
    const dt = new Date(`${dateStr}T12:00:00`);
    if (Number.isNaN(dt.getTime())) return dateStr;
    return new Intl.DateTimeFormat(lang === 'ar' ? 'ar-YE' : 'en-US', {
      weekday: 'short',
    }).format(dt);
  } catch {
    return dateStr;
  }
}

interface QuickTileDef {
  id: 'weather-maps' | 'rain-floods' | 'heritage-calendar' | 'alerts';
  bgClass: string;
  delayClass: string;
  image: string;
  titleAr: string;
  titleEn: string;
  subAr: string;
  subEn: string;
  subColorClass: string;
  onClick: () => void;
}

export const PremiumHomeHub: React.FC = () => {
  const {
    lang,
    setLang,
    theme,
    setTheme,
    tempUnit,
    windUnit,
    pressureUnit,
    weather,
    weatherLoading,
    weatherError,
    refreshWeather,
    isOnline,
    unreadAlertsCount,
    unreadNotificationsCount,
    cities,
    favoriteIds,
    selectedCityId,
    selectCity,
    requestGpsLocation,
    setActiveTab,
    navigateToFeature,
    showTileSubtitles,
  } = useApp();

  const [cityMenuOpen, setCityMenuOpen] = useState(false);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [gpsStatus, setGpsStatus] = useState<string | null>(null);
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [logoImgFailed, setLogoImgFailed] = useState(false);

  const hubRef = useRef<HTMLDivElement | null>(null);
  const [ptrPhase, setPtrPhase] = useState<PullToRefreshPhase>('idle');
  const [pullPx, setPullPx] = useState<number>(0);
  const [ptrErrorMessage, setPtrErrorMessage] = useState<string | null>(null);
  const [ptrStatusDetail, setPtrStatusDetail] = useState<string | null>(null);

  const ptrPhaseRef = useRef<PullToRefreshPhase>('idle');
  const cityMenuOpenRef = useRef<boolean>(false);
  const refreshWeatherRef = useRef(refreshWeather);
  const langRef = useRef(lang);
  const cityNameRef = useRef<string>('');
  const suppressClickRef = useRef<boolean>(false);
  const resetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const clickResetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isMountedRef = useRef<boolean>(true);
  const ptrStateRef = useRef<{
    active: boolean;
    engaged: boolean;
    startX: number;
    startY: number;
    pointerId: number;
    crossedReady: boolean;
    pullPx: number;
  } | null>(null);

  cityMenuOpenRef.current = cityMenuOpen;
  refreshWeatherRef.current = refreshWeather;
  langRef.current = lang;

  const isDark = theme === 'dark';

  useEffect(() => {
    setHeroImgFailed(false);
  }, [isDark]);

  const handleGpsClick = async (ev: React.MouseEvent) => {
    ev.stopPropagation();
    hapticImpactLight();
    setGpsLoading(true);
    setGpsStatus(null);
    const ok = await requestGpsLocation();
    setGpsLoading(false);
    setGpsStatus(
      ok
        ? lang === 'ar'
          ? 'تم تحديد موقعك الحالي بنجاح'
          : 'Location updated via GPS'
        : lang === 'ar'
          ? 'تعذر الوصول للموقع — اختر مدينتك من القائمة'
          : 'GPS unavailable — select city from menu',
    );
    setTimeout(() => setGpsStatus(null), 3200);
  };

  const activeCity = cities.find((c) => c.id === selectedCityId);
  const currentCityName = weather
    ? lang === 'ar'
      ? weather.city.nameAr
      : weather.city.nameEn
    : activeCity
      ? lang === 'ar'
        ? activeCity.nameAr
        : activeCity.nameEn
      : lang === 'ar'
        ? 'المكلا'
        : 'Al-Mukalla';

  const currentRegionName = weather
    ? lang === 'ar'
      ? weather.city.regionAr
      : weather.city.regionEn
    : activeCity
      ? lang === 'ar'
        ? activeCity.regionAr
        : activeCity.regionEn
      : lang === 'ar'
        ? 'اليمن'
        : 'Yemen';

  cityNameRef.current = currentCityName;

  const hasScrollableInnerTarget = (target: EventTarget | null): boolean => {
    if (cityMenuOpenRef.current) return true;
    const root = hubRef.current;
    let el = target instanceof Element ? target : null;
    while (el && el !== root) {
      if (
        el.matches(
          '[data-ptr-ignore], input, select, textarea, option, [role="dialog"]',
        )
      ) {
        return true;
      }
      const style = window.getComputedStyle(el);
      if (
        (style.overflowY === 'auto' ||
          style.overflowY === 'scroll' ||
          style.overflowY === 'overlay') &&
        el.scrollHeight > el.clientHeight + 1
      ) {
        return true;
      }
      el = el.parentElement;
    }
    return false;
  };

  const getRootScrollTop = (): number => {
    const rootTop = hubRef.current?.scrollTop ?? 0;
    const winTop = window.scrollY || document.documentElement.scrollTop || 0;
    return Math.max(rootTop, winTop);
  };

  useEffect(() => {
    isMountedRef.current = true;

    const handleWindowPointerMove = (ev: PointerEvent) => {
      const st = ptrStateRef.current;
      if (!st || !st.active || ev.pointerId !== st.pointerId) return;

      const dx = ev.clientX - st.startX;
      const dy = ev.clientY - st.startY;

      if (!st.engaged) {
        if (
          (Math.abs(dx) > PTR_ACTIVATION_SLOP_PX && Math.abs(dx) > Math.abs(dy)) ||
          dy < -PTR_ACTIVATION_SLOP_PX
        ) {
          ptrStateRef.current = null;
          return;
        }
        const canEngage = shouldEngagePullGesture({
          dx,
          dy,
          scrollTop: getRootScrollTop(),
          hasScrollableInnerTarget: hasScrollableInnerTarget(ev.target),
          disabled: ptrPhaseRef.current === 'refreshing',
        });
        if (!canEngage) return;
        st.engaged = true;
      }

      if (dy > PTR_CLICK_SUPPRESS_PX) {
        suppressClickRef.current = true;
      }

      if (resetTimerRef.current) {
        clearTimeout(resetTimerRef.current);
        resetTimerRef.current = null;
      }

      const nextPull = computePullDistance(dy);
      st.pullPx = nextPull;
      setPullPx(nextPull);

      const nextPhase: PullToRefreshPhase =
        nextPull >= PTR_THRESHOLD_PX ? 'ready' : 'pulling';
      if (nextPhase === 'ready' && !st.crossedReady) {
        st.crossedReady = true;
        hapticImpactLight();
      } else if (nextPhase === 'pulling') {
        st.crossedReady = false;
      }
      ptrPhaseRef.current = nextPhase;
      setPtrPhase(nextPhase);
    };

    const finishPullGesture = async (ev: PointerEvent, cancelled: boolean) => {
      const st = ptrStateRef.current;
      if (!st || ev.pointerId !== st.pointerId) return;
      ptrStateRef.current = null;
      if (!st.engaged) return;

      if (st.pullPx > PTR_CLICK_SUPPRESS_PX) {
        if (clickResetTimerRef.current) clearTimeout(clickResetTimerRef.current);
        clickResetTimerRef.current = setTimeout(() => {
          suppressClickRef.current = false;
        }, 160);
      }

      const releasedPull = cancelled ? 0 : st.pullPx;
      setPullPx(0);

      const nextAfterRelease = resolvePullPhaseAfterRelease(releasedPull);
      if (nextAfterRelease === 'idle') {
        ptrPhaseRef.current = 'idle';
        setPtrPhase('idle');
        return;
      }

      ptrPhaseRef.current = 'refreshing';
      setPtrPhase('refreshing');
      setPtrErrorMessage(null);
      setPtrStatusDetail(null);

      const res = await refreshWeatherRef.current();
      if (!isMountedRef.current) return;

      if (res.aborted) {
        ptrPhaseRef.current = 'idle';
        setPtrPhase('idle');
        return;
      }

      const currentLang = langRef.current;
      const cityLabel = cityNameRef.current;

      if (res.ok) {
        hapticSuccess();
        ptrPhaseRef.current = 'success';
        setPtrPhase('success');
        setPtrStatusDetail(
          res.cached || res.dataOrigin === 'stale_cache'
            ? currentLang === 'ar'
              ? `تم عرض أحدث نسخة محفوظة لـ ${cityLabel}`
              : `Showing cached weather for ${cityLabel}`
            : currentLang === 'ar'
              ? `تم تحديث طقس ${cityLabel}`
              : `${cityLabel} weather updated`,
        );
        resetTimerRef.current = setTimeout(() => {
          if (!isMountedRef.current) return;
          ptrPhaseRef.current = 'idle';
          setPtrPhase('idle');
          setPtrStatusDetail(null);
        }, 2200);
      } else {
        hapticWarning();
        ptrPhaseRef.current = 'error';
        setPtrPhase('error');
        setPtrErrorMessage(
          res.error ||
            (currentLang === 'ar'
              ? 'تعذر تحديث الطقس — تم الاحتفاظ بالبيانات الحالية'
              : 'Refresh failed — keeping current weather'),
        );
        resetTimerRef.current = setTimeout(() => {
          if (!isMountedRef.current) return;
          ptrPhaseRef.current = 'idle';
          setPtrPhase('idle');
          setPtrErrorMessage(null);
        }, 3400);
      }
    };

    const onPointerUp = (ev: PointerEvent) => {
      void finishPullGesture(ev, false);
    };
    const onPointerCancel = (ev: PointerEvent) => {
      void finishPullGesture(ev, true);
    };

    window.addEventListener('pointermove', handleWindowPointerMove, {passive: true});
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerCancel);

    return () => {
      isMountedRef.current = false;
      window.removeEventListener('pointermove', handleWindowPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerCancel);
      if (resetTimerRef.current) clearTimeout(resetTimerRef.current);
      if (clickResetTimerRef.current) clearTimeout(clickResetTimerRef.current);
    };
  }, []);

  const handleHubPointerDown = (ev: React.PointerEvent<HTMLDivElement>) => {
    if (ev.pointerType === 'mouse' && ev.button !== 0) return;
    if (ptrPhaseRef.current === 'refreshing') return;
    if (getRootScrollTop() > 1) return;
    if (hasScrollableInnerTarget(ev.target)) return;

    suppressClickRef.current = false;
    ptrStateRef.current = {
      active: true,
      engaged: false,
      startX: ev.clientX,
      startY: ev.clientY,
      pointerId: ev.pointerId,
      crossedReady: false,
      pullPx: 0,
    };
  };

  const handleHubClickCapture = (ev: React.MouseEvent<HTMLDivElement>) => {
    if (suppressClickRef.current) {
      ev.preventDefault();
      ev.stopPropagation();
      suppressClickRef.current = false;
    }
  };

  const ptrProgress = evaluatePullProgress(pullPx);
  const cond = weather ? classifyWmoCode(weather.current.weatherCode) : null;
  const activeAlertsCount = unreadAlertsCount;
  const headerBellBadge = unreadAlertsCount + unreadNotificationsCount;

  const quickCities = [
    ...cities.filter((c) => favoriteIds.includes(c.id)),
    ...cities.filter((c) => !favoriteIds.includes(c.id) && c.isYemen),
  ];

  const nextDays = weather?.daily?.slice(0, 5) ?? [];

  const proTiles: QuickTileDef[] = [
    {
      id: 'weather-maps',
      bgClass: 'bg-btn-radar',
      delayClass: 'delay-1',
      image: tileMapsImg,
      titleAr: 'الخرائط الجوية',
      titleEn: 'Weather Maps',
      subAr: 'رادار الأمطار والسحب',
      subEn: 'Live radar & clouds',
      subColorClass: 'text-sky-100/95',
      onClick: () => {
        hapticImpactMedium();
        setActiveTab('map');
      },
    },
    {
      id: 'rain-floods',
      bgClass: 'bg-btn-rain',
      delayClass: 'delay-2',
      image: tileRainImg,
      titleAr: 'شاهد أمطار اليوم',
      titleEn: "Watch Today's Rain",
      subAr: 'فيديو وبث مباشر',
      subEn: 'Rain radar & streams',
      subColorClass: 'text-blue-100/95',
      onClick: () => {
        hapticImpactMedium();
        setActiveTab('rain');
      },
    },
    {
      id: 'heritage-calendar',
      bgClass: 'bg-btn-seasons',
      delayClass: 'delay-3',
      image: tileHeritageImg,
      titleAr: 'التقويم والمواسم',
      titleEn: 'Calendar & Seasons',
      subAr: 'النجوم والفصول الزراعية',
      subEn: 'Seasonal stars & agriculture',
      subColorClass: 'text-amber-100/95',
      onClick: () => {
        hapticImpactMedium();
        setActiveTab('heritage');
      },
    },
    {
      id: 'alerts',
      bgClass: 'bg-btn-alert',
      delayClass: 'delay-4',
      image: tileAlertsImg,
      titleAr: 'الإنذارات',
      titleEn: 'Alerts',
      subAr: 'تنبيهات السيول والرياح',
      subEn: 'Flash floods & wind alerts',
      subColorClass: 'text-red-100/95',
      onClick: () => {
        hapticImpactMedium();
        navigateToFeature('alerts');
      },
    },
  ];

  return (
    <div
      ref={hubRef}
      data-testid="premium-home-hub"
      onPointerDown={handleHubPointerDown}
      onClickCapture={handleHubClickCapture}
      className="flex-1 min-h-0 flex flex-col touch-pan-y select-none w-full"
    >
      <PullToRefreshCloudIndicator
        phase={ptrPhase}
        pullPx={pullPx}
        progress={ptrProgress}
        cityName={currentCityName}
        isOffline={!isOnline}
        errorMessage={ptrErrorMessage}
        statusDetail={ptrStatusDetail}
        lang={lang}
      />

      <div
        style={pullPx > 0 ? {transform: `translate3d(0, ${pullPx}px, 0)`} : undefined}
        className={`flex-1 min-h-0 flex flex-col ${
          pullPx > 0 ? '' : 'transition-transform duration-200 ease-out'
        }`}
      >
        {/* BEGIN: HeroHeader (Curved Shibam Header — Day & Night Mode) */}
        <header className="relative w-full overflow-hidden select-none h-[164px] sm:h-[192px] md:h-[196px] md:rounded-3xl md:shadow-[0_18px_40px_rgba(18,59,99,0.18)] dark:md:shadow-[0_18px_40px_rgba(0,0,0,0.45)] shrink-0 bg-[#123B63]">
          {!heroImgFailed && (
            <img
              alt={lang === 'ar' ? 'شبام حضرموت' : 'Shibam Hadramout'}
              referrerPolicy="no-referrer"
              onError={() => setHeroImgFailed(true)}
              className={`absolute inset-0 w-full h-full object-center object-cover transition-all duration-500 ${
                isDark ? 'brightness-95' : 'brightness-105'
              }`}
              src={isDark ? heroNightImg : heroDayImg}
            />
          )}

          {/* Bottom Atmospheric Fade into Canvas */}
          <div
            aria-hidden="true"
            className="absolute bottom-0 left-0 w-full h-24 pointer-events-none"
            style={{
              background: isDark
                ? 'linear-gradient(rgba(8, 27, 51, 0) 0%, rgba(8, 27, 51, 0.55) 55%, rgba(8, 27, 51, 0.96) 100%)'
                : 'linear-gradient(rgba(56, 189, 248, 0) 0%, rgba(56, 189, 248, 0.25) 55%, rgba(224, 242, 254, 0.75) 100%)',
            }}
          />

          {/* Top Scrim for Icon & Title Legibility */}
          <div
            aria-hidden="true"
            className={`absolute top-0 left-0 w-full h-28 bg-gradient-to-b pointer-events-none ${
              isDark
                ? 'from-black/75 via-black/40 to-transparent'
                : 'from-black/70 via-black/40 to-transparent'
            }`}
          />

          {/* Top Bar: Utility Icons (Left), Gold Gradient Title (Center), Emblem Logo (Right) */}
          <div
            className="relative z-10 flex justify-between px-4 sm:px-6 pt-safe-bar items-center gap-2"
            dir="ltr"
          >
            {/* Left: Settings, Bell, Day/Night Toggle */}
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                data-testid="hero-settings-btn"
                onClick={() => {
                  hapticImpactLight();
                  navigateToFeature('settings');
                }}
                aria-label={lang === 'ar' ? 'الإعدادات' : 'Settings'}
                className={`min-w-[44px] min-h-[44px] p-2 rounded-full text-white transition backdrop-blur-md border shadow-sm flex items-center justify-center active:scale-95 ${
                  isDark
                    ? 'bg-gradient-to-br from-white/20 to-white/5 hover:bg-white/25 border-white/25'
                    : 'bg-gradient-to-br from-white/30 to-white/10 hover:bg-white/30 border-white/30'
                }`}
              >
                <Settings className="w-5 h-5" />
              </button>

              <button
                type="button"
                data-testid="hero-bell-btn"
                onClick={() => {
                  hapticImpactLight();
                  navigateToFeature('alerts');
                }}
                aria-label={lang === 'ar' ? 'التنبيهات' : 'Notifications & Alerts'}
                className={`relative min-w-[44px] min-h-[44px] p-2 rounded-full text-white transition backdrop-blur-md border shadow-sm flex items-center justify-center active:scale-95 ${
                  isDark
                    ? 'bg-gradient-to-br from-white/20 to-white/5 hover:bg-white/25 border-white/25'
                    : 'bg-gradient-to-br from-white/30 to-white/10 hover:bg-white/30 border-white/30'
                }`}
              >
                <Bell className="w-5 h-5" />
                {headerBellBadge > 0 && (
                  <span className="absolute -top-1 -right-1 bg-red-500 text-white text-[10px] font-bold min-w-[18px] h-[18px] px-1 rounded-full flex items-center justify-center shadow border border-white/80 tabular-nums">
                    {headerBellBadge}
                  </span>
                )}
              </button>

              <button
                type="button"
                data-testid="hero-theme-toggle-btn"
                onClick={() => {
                  hapticSelection();
                  setTheme(isDark ? 'light' : 'dark');
                }}
                aria-label={
                  lang === 'ar'
                    ? 'تبديل الوضع الليلي والنهاري'
                    : 'Toggle Day & Night Mode'
                }
                className={`min-w-[44px] min-h-[44px] p-2 rounded-full text-white transition backdrop-blur-md border shadow-sm flex items-center justify-center active:scale-95 ${
                  isDark
                    ? 'bg-gradient-to-br from-white/20 to-white/5 hover:bg-white/25 border-white/25'
                    : 'bg-gradient-to-br from-white/30 to-white/10 hover:bg-white/30 border-white/30'
                }`}
              >
                {isDark ? (
                  <Sun className="w-5 h-5 text-amber-300" />
                ) : (
                  <Moon className="w-5 h-5" />
                )}
              </button>
            </div>

            {/* Center: App Title & Tagline */}
            <div className="text-center text-white drop-shadow-sm pt-1 min-w-0" dir={lang === 'ar' ? 'rtl' : 'ltr'}>
              <h1
                className="text-xl sm:text-2xl font-extrabold tracking-tight leading-tight truncate"
                style={{
                  backgroundImage:
                    'linear-gradient(135deg, rgb(253, 230, 138) 0%, rgb(214, 173, 98) 50%, rgb(180, 83, 9) 100%)',
                  WebkitBackgroundClip: 'text',
                  backgroundClip: 'text',
                  color: 'transparent',
                  filter: 'drop-shadow(rgba(0, 0, 0, 0.75) 0px 2px 4px)',
                }}
              >
                {lang === 'ar' ? 'طقس اليمن' : 'Yemen Weather'}
              </h1>
              <p className="text-[11px] font-medium mt-0.5 text-sky-100 whitespace-nowrap">
                {lang === 'ar' ? 'الطقس .. بين يديك' : 'Weather .. At Your Fingertips'}
              </p>
            </div>

            {/* Right: Stylized Emblem / Logo */}
            <div className="flex items-center justify-center w-[74px] h-[60px] sm:w-24 sm:h-20 shrink-0">
              {!logoImgFailed ? (
                <img
                  src={samaLogoMark}
                  alt={lang === 'ar' ? 'شعار طقس اليمن' : 'Yemen Weather Logo'}
                  referrerPolicy="no-referrer"
                  onError={() => setLogoImgFailed(true)}
                  className="w-full h-full object-contain drop-shadow-[0_4px_12px_rgba(0,0,0,0.42)]"
                />
              ) : (
                <div className="w-12 h-12 rounded-xl bg-white/15 border border-white/25 flex items-center justify-center text-amber-200 font-extrabold text-sm">
                  SH
                </div>
              )}
            </div>
          </div>

          {/* Curved Wave Divider at bottom of Hero */}
          <svg
            aria-hidden="true"
            className="absolute bottom-0 left-0 w-full h-10 text-[#F5F9FC] dark:text-[#081B33] md:hidden pointer-events-none"
            preserveAspectRatio="none"
            viewBox="0 0 1440 120"
          >
            <path
              d="M0,32 C320,100 640,0 960,48 C1180,80 1340,60 1440,36 L1440,120 L0,120 Z"
              fill="currentColor"
            />
          </svg>
        </header>
        {/* END: HeroHeader */}

        {/* BEGIN: Main Content Area (Fixed Single-Screen Flex on Mobile, Balanced 12-Col Grid on Desktop) */}
        <div className="flex-1 min-h-0 relative z-20 -mt-9 sm:-mt-10 md:mt-5 px-3.5 sm:px-4 md:px-0 flex flex-col gap-2 md:gap-0 lg:grid lg:grid-cols-12 lg:gap-6 lg:items-stretch">
          {/* Primary Column: Current Weather Card + 5-Day Forecast Strip + Desktop Telemetry Summary */}
          <div className="lg:col-span-5 flex flex-col gap-2 sm:gap-2.5 shrink-0 lg:shrink">
            {/* BEGIN: CurrentWeatherCard */}
            <section
              aria-label={lang === 'ar' ? 'الطقس الحالي' : 'Current Weather'}
              role="button"
              tabIndex={0}
              data-testid="hero-live-weather-card"
              onClick={() => {
                if (cityMenuOpen) return;
                hapticImpactMedium();
                setActiveTab('live');
              }}
              onKeyDown={(e) => {
                if ((e.key === 'Enter' || e.key === ' ') && !cityMenuOpen) {
                  e.preventDefault();
                  setActiveTab('live');
                }
              }}
              className="frosted-card rounded-3xl relative z-30 p-3 sm:p-3.5 cursor-pointer transition-transform duration-200 active:scale-[0.99]"
              style={
                isDark
                  ? {
                      boxShadow:
                        'rgba(0, 0, 0, 0.45) 0px 20px 38px -10px, rgba(56, 189, 248, 0.08) 0px 1px 2px inset, rgba(255, 255, 255, 0.06) 0px 1px 0px inset',
                      borderWidth: '1.5px 1.5px 4px',
                      borderStyle: 'solid',
                      borderColor:
                        'rgba(56, 189, 248, 0.25) rgba(56, 189, 248, 0.18) rgb(214, 173, 98) rgba(56, 189, 248, 0.18)',
                    }
                  : {
                      boxShadow:
                        'rgba(18, 59, 99, 0.22) 0px 20px 36px -12px, rgba(18, 59, 99, 0.12) 0px 10px 20px -6px, rgb(255, 255, 255) 0px 2px 4px inset, rgba(56, 189, 248, 0.2) 0px -4px 8px inset',
                      borderWidth: '1.5px 1.5px 4px',
                      borderStyle: 'solid',
                      borderColor:
                        'rgba(255, 255, 255, 0.98) rgba(186, 230, 253, 0.8) rgb(214, 173, 98) rgba(255, 255, 255, 0.95)',
                    }
              }
            >
              <div className="flex items-center justify-between gap-2">
                {/* City Selector & GPS */}
                <div className="relative flex flex-col items-start text-start min-w-0">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      data-testid="home-city-menu-btn"
                      onClick={(ev) => {
                        ev.stopPropagation();
                        hapticSelection();
                        setCityMenuOpen((prev) => !prev);
                      }}
                      aria-expanded={cityMenuOpen}
                      aria-label={lang === 'ar' ? 'اختيار المدينة' : 'Select City'}
                      className="inline-flex items-center gap-1.5 min-h-[36px] bg-[#123B63]/5 dark:bg-white/10 hover:bg-[#123B63]/10 dark:hover:bg-white/15 px-2.5 py-1 rounded-full border border-[#123B63]/10 dark:border-white/15 transition-colors"
                    >
                      <MapPin className="w-3.5 h-3.5 text-[#0284C7] dark:text-[#38BDF8] shrink-0" />
                      <span className="text-[#123B63] dark:text-white font-bold text-sm leading-none truncate max-w-[110px]">
                        {currentCityName}
                      </span>
                      <ChevronDown className="w-3.5 h-3.5 text-[#123B63]/65 dark:text-sky-200/75 shrink-0" />
                    </button>

                    <button
                      type="button"
                      data-testid="home-gps-btn"
                      onClick={handleGpsClick}
                      disabled={gpsLoading}
                      aria-label={lang === 'ar' ? 'تحديد الموقع عبر GPS' : 'Use GPS Location'}
                      title={lang === 'ar' ? 'تحديد موقعي الحالي' : 'Detect GPS'}
                      className="w-9 h-9 rounded-full bg-[#123B63]/5 dark:bg-white/10 hover:bg-[#123B63]/10 dark:hover:bg-white/15 border border-[#123B63]/10 dark:border-white/15 flex items-center justify-center text-[#0284C7] dark:text-[#38BDF8] transition active:scale-95 shrink-0"
                    >
                      <LocateFixed className={`w-3.5 h-3.5 ${gpsLoading ? 'animate-spin' : ''}`} />
                    </button>
                  </div>

                  <p className="text-xs text-[#64748B] dark:text-[#94A3B8] font-medium mt-1.5 ps-1 truncate">
                    {currentRegionName}
                  </p>

                  {/* City & Language Popover */}
                  {cityMenuOpen && (
                    <div
                      data-ptr-ignore="true"
                      onClick={(ev) => ev.stopPropagation()}
                      className="ui-moment-popover absolute top-11 start-0 z-50 w-72 rounded-3xl bg-white/95 dark:bg-[#0B1F3A]/95 backdrop-blur-2xl border border-sky-100 dark:border-sky-300/20 shadow-[0_20px_50px_rgba(7,89,133,0.32)] p-3 space-y-2 text-start"
                    >
                      <div className="flex items-center justify-between px-2 pb-1.5 border-b border-sky-100 dark:border-white/10">
                        <span className="text-xs font-extrabold text-[#123B63] dark:text-sky-200">
                          {lang === 'ar' ? 'اختر المدينة أو اللغة' : 'Select City & Language'}
                        </span>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              hapticSelection();
                              setTheme(isDark ? 'light' : 'dark');
                            }}
                            aria-label={lang === 'ar' ? 'تبديل الوضع الليلي' : 'Toggle Theme'}
                            className="w-8 h-8 rounded-xl bg-sky-50 dark:bg-white/10 text-[#123B63] dark:text-sky-200 flex items-center justify-center"
                          >
                            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              hapticSelection();
                              setLang(lang === 'ar' ? 'en' : 'ar');
                            }}
                            className="h-8 px-2.5 rounded-xl bg-sky-50 dark:bg-white/10 text-[11px] font-extrabold text-[#123B63] dark:text-sky-200"
                          >
                            {lang === 'ar' ? 'EN' : 'AR'}
                          </button>
                        </div>
                      </div>

                      <div className="max-h-52 overflow-y-auto touch-pan-y space-y-1">
                        {quickCities.map((c) => {
                          const selected = c.id === (weather?.city.id || selectedCityId);
                          return (
                            <button
                              key={c.id}
                              type="button"
                              onClick={() => {
                                selectCity(c);
                                setCityMenuOpen(false);
                              }}
                              className={`w-full text-start px-3 py-2 rounded-2xl text-xs font-bold flex items-center justify-between transition-colors ${
                                selected
                                  ? 'bg-[#0284C7] text-white shadow-sm'
                                  : 'text-[#123B63] dark:text-sky-100 hover:bg-sky-50 dark:hover:bg-white/10'
                              }`}
                            >
                              <span className="flex items-center gap-1.5 truncate">
                                <MapPin className="w-3.5 h-3.5 shrink-0 opacity-80" />
                                <span className="truncate">{lang === 'ar' ? c.nameAr : c.nameEn}</span>
                              </span>
                              <span className={`text-[10px] ${selected ? 'text-white/90' : 'opacity-65'}`}>
                                {lang === 'ar' ? c.regionAr : c.regionEn}
                              </span>
                            </button>
                          );
                        })}
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          setCityMenuOpen(false);
                          navigateToFeature('cities');
                        }}
                        className="w-full min-h-[40px] rounded-2xl bg-[#123B63] hover:bg-[#0D2E4F] text-white text-xs font-extrabold flex items-center justify-center gap-1.5 transition-colors"
                      >
                        <Search className="w-3.5 h-3.5" />
                        <span>
                          {lang === 'ar'
                            ? 'البحث في كل مدن اليمن والعالم...'
                            : 'Search All Cities & Compare...'}
                        </span>
                      </button>
                    </div>
                  )}
                </div>

                {/* Center: Temperature & Condition */}
                <div className="flex flex-col items-center text-center shrink-0">
                  {weather && cond ? (
                    <>
                      <div
                        className="flex items-start justify-center font-extrabold text-[#123B63] dark:text-white tracking-tight leading-none tabular-nums"
                        dir="ltr"
                        style={{
                          textShadow: isDark
                            ? 'rgba(0, 0, 0, 0.45) 0px 2px 6px'
                            : 'rgba(18, 59, 99, 0.16) 0px 2px 5px',
                        }}
                      >
                        <span className="text-4xl">
                          {weather.current.tempC !== null
                            ? convertTemp(weather.current.tempC, tempUnit)
                            : '--'}
                        </span>
                        <span className="text-lg font-bold text-[#123B63]/80 dark:text-[#38BDF8] mt-0.5 ml-0.5">
                          °{tempUnit}
                        </span>
                      </div>
                      <span
                        className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-100/80 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300 border border-amber-200/70 dark:border-amber-400/35 mt-1.5 whitespace-nowrap"
                        style={{
                          boxShadow: isDark
                            ? 'rgba(245, 158, 11, 0.2) 0px 4px 10px -2px'
                            : 'rgba(245, 158, 11, 0.28) 0px 4px 10px -2px, rgba(255, 255, 255, 0.9) 0px 1px 2px inset',
                        }}
                      >
                        {lang === 'ar' ? cond.labelAr : cond.labelEn}
                      </span>
                    </>
                  ) : (
                    <span className="text-xs font-bold text-[#123B63] dark:text-sky-100">
                      {weatherLoading
                        ? lang === 'ar'
                          ? 'جارٍ الرصد...'
                          : 'Loading...'
                        : weatherError || '--'}
                    </span>
                  )}
                </div>

                {/* Right: 3D Sun / Weather Icon */}
                <div className="relative flex items-center justify-center w-16 h-16 shrink-0">
                  <div className="absolute inset-1 rounded-full bg-amber-300/25 blur-md pointer-events-none" />
                  <Hero3DWeatherIcon
                    code={weather?.current.weatherCode ?? null}
                    isDay={weather?.current.isDay ?? true}
                    className="w-15 h-15 sun-glow relative z-10"
                  />
                </div>
              </div>

              {/* 3-Column Bottom Telemetry Row */}
              <div className="border-t border-[#123B63]/10 dark:border-white/10 mt-2.5 pt-2.5 tabular-nums">
                <div className="grid grid-cols-3 divide-x divide-x-reverse divide-[#123B63]/10 dark:divide-white/10 text-center">
                  <div className="flex flex-col items-center px-1">
                    <div className="flex items-center gap-1.5 text-[#123B63] dark:text-white font-bold text-sm whitespace-nowrap">
                      <Wind className="w-4 h-4 text-[#38BDF8] shrink-0" />
                      <span>
                        {weather && weather.current.windSpeedKmh !== null
                          ? `${convertWind(weather.current.windSpeedKmh, windUnit)} ${windUnitLabel(windUnit, lang)}`
                          : '--'}
                      </span>
                    </div>
                    <span className="text-xs text-[#64748B] dark:text-[#94A3B8] font-medium mt-0.5">
                      {lang === 'ar' ? 'رياح' : 'Wind'}
                    </span>
                  </div>

                  <div className="flex flex-col items-center px-1">
                    <div className="flex items-center gap-1.5 text-[#123B63] dark:text-white font-bold text-sm whitespace-nowrap">
                      <Droplets className="w-4 h-4 text-[#38BDF8] shrink-0" />
                      <span>
                        {weather && weather.current.humidity !== null
                          ? `${Math.round(weather.current.humidity)}%`
                          : '--'}
                      </span>
                    </div>
                    <span className="text-xs text-[#64748B] dark:text-[#94A3B8] font-medium mt-0.5">
                      {lang === 'ar' ? 'رطوبة' : 'Humidity'}
                    </span>
                  </div>

                  <div className="flex flex-col items-center px-1">
                    <div className="flex items-center gap-1.5 text-[#123B63] dark:text-white font-bold text-sm whitespace-nowrap" dir="ltr">
                      <span>
                        {weather
                          ? `${formatTemp(weather.current.lowC, tempUnit)} / ${formatTemp(weather.current.highC, tempUnit)}`
                          : '-- / --'}
                      </span>
                      <Thermometer className="w-4 h-4 text-[#38BDF8] shrink-0" />
                    </div>
                    <span className="text-xs text-[#64748B] dark:text-[#94A3B8] font-medium mt-0.5">
                      {lang === 'ar' ? 'درجات الحرارة' : 'Low / High'}
                    </span>
                  </div>
                </div>
              </div>
            </section>
            {/* END: CurrentWeatherCard */}

            {/* BEGIN: FiveDayForecast Strip */}
            <section
              aria-label={lang === 'ar' ? 'توقعات 5 أيام' : '5-Day Forecast'}
              className="grid grid-cols-5 gap-2 tabular-nums"
            >
              {(nextDays.length > 0
                ? nextDays
                : Array.from({length: 5}, (_, idx) => ({
                    date: String(idx),
                    weatherCode: 0,
                    highC: null,
                    lowC: null,
                  }))
              ).map((day, idx) => (
                <button
                  key={`${day.date}-${idx}`}
                  type="button"
                  onClick={() => {
                    hapticImpactLight();
                    setActiveTab('forecasts');
                  }}
                  className="bg-white dark:bg-[#0F294A]/85 dark:backdrop-blur-md rounded-2xl px-1.5 py-1.5 sm:py-2 flex flex-col items-center border border-slate-100 dark:border-white/10 transition-all duration-300 ease-out group hover:-translate-y-1 active:translate-y-0.5 cursor-pointer"
                  style={
                    isDark
                      ? {
                          borderBottom: '5px solid rgb(214, 173, 98)',
                          borderTop: '1.5px solid rgba(56, 189, 248, 0.25)',
                          boxShadow:
                            'rgba(0, 0, 0, 0.35) 0px 10px 20px -4px, rgba(0, 0, 0, 0.25) 0px 4px 8px -2px, rgba(255, 255, 255, 0.08) 0px 1px 2px inset',
                        }
                      : {
                          borderBottom: '5px solid rgb(214, 173, 98)',
                          borderTop: '1.5px solid rgb(255, 255, 255)',
                          boxShadow:
                            'rgba(18, 59, 99, 0.16) 0px 10px 20px -4px, rgba(18, 59, 99, 0.08) 0px 4px 8px -2px, rgb(255, 255, 255) 0px 2px 3px inset, rgba(148, 163, 184, 0.18) 0px -2px 4px inset',
                        }
                  }
                >
                  <span className="text-[11px] sm:text-xs font-bold text-[#123B63] dark:text-white truncate max-w-full">
                    {nextDays.length > 0 ? formatDayShort(day.date, lang) : '--'}
                  </span>
                  <WeatherIcon
                    code={day.weatherCode}
                    isDay
                    className="w-6 h-6 sm:w-7 sm:h-7 my-1 sm:my-1.5 transition-transform duration-500 group-hover:scale-110"
                  />
                  <span className="text-xs font-extrabold text-[#123B63] dark:text-white">
                    {day.highC !== null ? `${convertTemp(day.highC, tempUnit)}°` : '--'}
                  </span>
                  <span className="text-[10px] sm:text-[11px] font-medium text-[#94A3B8]">
                    {day.lowC !== null ? `${convertTemp(day.lowC, tempUnit)}°` : '--'}
                  </span>
                </button>
              ))}
            </section>
            {/* END: FiveDayForecast Strip */}

            {/* Desktop Secondary Telemetry Strip (Balances 2-Col Height cleanly on 1440px) */}
            <div className="hidden lg:grid grid-cols-3 gap-2.5 pt-1 tabular-nums">
              <div className="rounded-2xl bg-white/90 dark:bg-[#0F294A]/85 border border-slate-200/80 dark:border-white/10 p-3 shadow-sm flex flex-col justify-between">
                <div className="flex items-center gap-1.5 text-[11px] text-[#64748B] dark:text-[#94A3B8] whitespace-nowrap">
                  <Gauge className="w-3.5 h-3.5 text-[#0284C7] dark:text-[#38BDF8] shrink-0" />
                  <span>{lang === 'ar' ? 'الضغط الجوي' : 'Pressure'}</span>
                </div>
                <p className="mt-1.5 text-xs xl:text-[13px] font-extrabold text-[#123B63] dark:text-white whitespace-nowrap">
                  {weather && weather.current.pressureHpa !== null
                    ? `${convertPressure(weather.current.pressureHpa, pressureUnit)} ${pressureUnitLabel(pressureUnit, lang)}`
                    : '--'}
                </p>
              </div>

              <div className="rounded-2xl bg-white/90 dark:bg-[#0F294A]/85 border border-slate-200/80 dark:border-white/10 p-3 shadow-sm flex flex-col justify-between">
                <div className="flex items-center gap-1.5 text-[11px] text-[#64748B] dark:text-[#94A3B8] whitespace-nowrap">
                  <Umbrella className="w-3.5 h-3.5 text-[#0284C7] dark:text-[#38BDF8] shrink-0" />
                  <span>{lang === 'ar' ? 'احتمال المطر' : 'Rain Prob.'}</span>
                </div>
                <p className="mt-1.5 text-xs xl:text-[13px] font-extrabold text-[#123B63] dark:text-white whitespace-nowrap">
                  {weather && weather.current.precipProbability !== null
                    ? `${Math.round(weather.current.precipProbability)}%`
                    : '--'}
                </p>
              </div>

              <div className="rounded-2xl bg-white/90 dark:bg-[#0F294A]/85 border border-slate-200/80 dark:border-white/10 p-3 shadow-sm flex flex-col justify-between">
                <div className="flex items-center gap-1.5 text-[11px] text-[#64748B] dark:text-[#94A3B8] whitespace-nowrap">
                  <Thermometer className="w-3.5 h-3.5 text-[#D6AD62] shrink-0" />
                  <span>{lang === 'ar' ? 'المحسوسة' : 'Feels Like'}</span>
                </div>
                <p className="mt-1.5 text-xs xl:text-[13px] font-extrabold text-[#123B63] dark:text-white whitespace-nowrap">
                  {weather && weather.current.feelsLikeC !== null
                    ? formatTemp(weather.current.feelsLikeC, tempUnit)
                    : '--'}
                </p>
              </div>
            </div>
          </div>

          {/* Secondary Column: 2×2 Pro Button Tiles (Exact Turn #9 4-Card Services Grid) */}
          <section
            aria-label={lang === 'ar' ? 'الخدمات السريعة' : 'Quick Services'}
            data-testid="home-quick-services-grid"
            className="flex-1 min-h-0 lg:col-span-7 grid grid-cols-2 gap-2 sm:gap-3.5 auto-rows-fr"
          >
            {proTiles.map((tile) => {
              const showAlertsBadge = tile.id === 'alerts' && activeAlertsCount > 0;
              return (
                <button
                  key={tile.id}
                  type="button"
                  data-testid={`hub-tile-${tile.id}`}
                  onClick={tile.onClick}
                  className={`pro-button-tile ${tile.bgClass} ${tile.delayClass} group rounded-2xl relative overflow-hidden min-h-0 h-full p-2 sm:p-3.5 gap-1 lg:min-h-[170px] hover:-translate-y-1 transition-all duration-300 ease-out`}
                  style={
                    isDark
                      ? {
                          borderBottom: '5px solid rgb(214, 173, 98)',
                          borderTop: '1.5px solid rgba(255, 255, 255, 0.35)',
                          boxShadow:
                            'rgba(0, 0, 0, 0.5) 0px 16px 32px -6px, rgba(0, 0, 0, 0.35) 0px 6px 12px -2px, rgba(255, 255, 255, 0.25) 0px 2px 3px inset, rgba(0, 0, 0, 0.45) 0px -4px 8px inset',
                        }
                      : {
                          borderBottom: '5px solid rgb(214, 173, 98)',
                          borderTop: '1.5px solid rgba(255, 255, 255, 0.75)',
                          boxShadow:
                            'rgba(15, 23, 42, 0.4) 0px 14px 28px -6px, rgba(15, 23, 42, 0.22) 0px 6px 12px -2px, rgba(255, 255, 255, 0.65) 0px 2px 3px inset, rgba(0, 0, 0, 0.32) 0px -4px 8px inset',
                        }
                  }
                >
                  {/* Subtle Ken Burns Backdrop Photo (.real-photo-bg) */}
                  <img
                    src={tile.image}
                    alt=""
                    aria-hidden="true"
                    referrerPolicy="no-referrer"
                    className="real-photo-bg"
                  />

                  {/* Deep Navy Contrast Scrim Matching Turn #9 (0.78 Light / 0.85 Dark) */}
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 pointer-events-none"
                    style={{
                      background: isDark
                        ? 'linear-gradient(to top, rgba(8, 24, 51, 0.85) 0%, rgba(8, 24, 51, 0.3) 100%)'
                        : 'linear-gradient(to top, rgba(8, 24, 51, 0.78) 0%, rgba(8, 24, 51, 0.25) 100%)',
                    }}
                  />

                  {/* Dynamic Alerts Counter Badge */}
                  {showAlertsBadge && (
                    <span
                      data-testid="hub-alerts-badge"
                      className="ui-moment-breath absolute top-2.5 left-2.5 z-20 bg-red-500 text-white text-[11px] font-bold min-w-[20px] h-5 px-1 rounded-full flex items-center justify-center shadow-md border border-white/80 tabular-nums"
                    >
                      {activeAlertsCount}
                    </span>
                  )}

                  {/* Centered Framed Thumbnail + Nested Squares Hover Effect */}
                  <div className="relative z-10 w-9 h-9 sm:w-11 sm:h-11 rounded-xl overflow-hidden shadow-md border border-white/25 shrink-0">
                    <img
                      src={tile.image}
                      alt={lang === 'ar' ? tile.titleAr : tile.titleEn}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                    <span
                      className="um-nested-squares"
                      style={{
                        ['--size' as string]: '48px',
                        ['--color' as string]: '#fafafa',
                        ['--period' as string]: '2s',
                      }}
                    >
                      <span className="box box-1" />
                      <span className="box box-2" />
                      <span className="box box-3" />
                    </span>
                  </div>

                  {/* Title & Subtitle */}
                  <div className="relative z-10 flex flex-col items-center gap-0.5">
                    <span className="text-[13.5px] sm:text-[15px] font-extrabold text-white tracking-tight drop-shadow-[0_2px_4px_rgba(0,0,0,0.45)] text-center leading-tight">
                      {lang === 'ar' ? tile.titleAr : tile.titleEn}
                    </span>
                    {showTileSubtitles && (
                      <span
                        className={`text-[10px] sm:text-[11px] font-semibold ${tile.subColorClass} leading-tight text-center drop-shadow-[0_1px_2px_rgba(0,0,0,0.4)]`}
                      >
                        {lang === 'ar' ? tile.subAr : tile.subEn}
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </section>
        </div>
        {/* END: Main Content Area */}
      </div>

      {gpsStatus && (
        <div
          role="status"
          className="ui-moment-toast fixed top-[calc(4.5rem+env(safe-area-inset-top,0px))] inset-x-4 md:inset-x-auto md:end-6 md:top-20 z-50 rounded-2xl bg-[#123B63]/95 backdrop-blur-xl border border-[#D6AD62]/50 px-4 py-2.5 text-xs font-bold text-white shadow-xl flex items-center gap-2"
        >
          <LocateFixed className="w-4 h-4 text-[#38BDF8] shrink-0" />
          <span>{gpsStatus}</span>
        </div>
      )}
    </div>
  );
};
