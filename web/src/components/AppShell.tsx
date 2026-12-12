import React, {useState} from 'react';
import {
  Activity,
  BarChart2,
  Bot,
  CalendarDays,
  ChevronDown,
  CloudRain,
  Compass,
  Globe,
  Home,
  LayoutGrid,
  Map,
  MapPin,
  Menu,
  Search,
  Sparkles,
  WifiOff,
} from 'lucide-react';
import {useApp, type MainTab} from '../context/AppContext';
import {t} from '../utils/i18n';
import {BrandSkyLogo} from './WeatherIcon';
import {PWAInstallButton} from './PWAInstallButton';
import {hapticImpactLight, hapticImpactMedium, hapticSelection} from '../utils/haptics';

export const AppShell: React.FC<{children: React.ReactNode}> = ({children}) => {
  const {
    lang,
    setLang,
    activeTab,
    setActiveTab,
    setMoreSubView,
    navigateToFeature,
    cities,
    favoriteIds,
    selectedCityId,
    selectCity,
    weather,
    isOnline,
    unreadChatCount,
    unreadNotificationsCount,
  } = useApp();

  const [cityMenuOpen, setCityMenuOpen] = useState(false);
  const copy = t(lang);
  const totalMoreBadge = unreadChatCount + unreadNotificationsCount;

  const desktopNavItems: Array<{
    id: MainTab;
    label: string;
    icon: React.ComponentType<{className?: string}>;
    badge?: number;
  }> = [
    {id: 'home', label: copy.nav.home, icon: Home},
    {id: 'live', label: lang === 'ar' ? 'الطقس الآن' : 'Weather Now', icon: Activity},
    {id: 'map', label: copy.nav.map, icon: Map},
    {id: 'rain', label: copy.nav.todaysRain, icon: CloudRain},
    {id: 'heritage', label: copy.nav.heritage, icon: Compass},
    {id: 'forecasts', label: copy.nav.forecasts, icon: CalendarDays},
    {id: 'assistant', label: copy.nav.assistant, icon: Bot},
    {id: 'more', label: copy.nav.more, icon: LayoutGrid, badge: totalMoreBadge},
  ];

  const handleNavClick = (id: MainTab) => {
    hapticImpactMedium();
    setActiveTab(id);
    if (id === 'more') {
      setMoreSubView('menu');
    }
  };

  const currentCityLabel = weather
    ? lang === 'ar'
      ? weather.city.nameAr
      : weather.city.nameEn
    : lang === 'ar'
      ? 'اليمن'
      : 'Yemen';

  const quickCities = [
    ...cities.filter((c) => favoriteIds.includes(c.id)),
    ...cities.filter((c) => !favoriteIds.includes(c.id) && c.isYemen),
  ];

  const isHeritageMode = activeTab === 'heritage';
  const isHomeHub = activeTab === 'home';
  const isMapMode = activeTab === 'map';
  const isAssistantFullscreen = activeTab === 'assistant';
  const hideBarsForWindy = isAssistantFullscreen;

  const isMobileMoreActive = activeTab === 'more';
  const isMobileLiveActive = activeTab === 'live';
  const isMobileHomeActive = activeTab === 'home';
  const isMobileMapActive = activeTab === 'map';
  const isMobileAssistantActive = activeTab === 'assistant';

  return (
    <div
      className={`${
        isHomeHub
          ? 'h-[100dvh] overflow-hidden justify-between pb-[max(0.5rem,env(safe-area-inset-bottom,0px))] md:h-auto md:min-h-screen md:overflow-visible md:pb-10'
          : `min-h-[100dvh] ${
              hideBarsForWindy ? 'pb-0' : 'pb-[calc(5.25rem+env(safe-area-inset-bottom,0px))] md:pb-10'
            }`
      } flex flex-col transition-colors ${
        isHomeHub
          ? 'bg-[#F5F9FC] dark:bg-[#081B33] text-[#123B63] dark:text-white'
          : isHeritageMode
            ? 'bg-[#E3D1AE] dark:bg-[#0B1420] text-[#34251B] dark:text-[#F0E5CD]'
            : isMapMode
              ? 'text-white'
              : 'text-[#0B234A] dark:text-white'
      }`}
    >
      {/* Mobile Top Utility Bar: Shown on Sub-Views & Map (Hidden on Home Hero & Fullscreen Map/Assistant) */}
      {!hideBarsForWindy && !isHomeHub && (
        <div
          className={`md:hidden relative z-[60] px-3 sm:px-4 pt-safe-bar pb-2.5 flex items-center justify-between gap-2 ${
            isHeritageMode
              ? 'bg-gradient-to-b from-[#34251B] to-[#261B13] text-white border-b border-[#E5C17A]/40 shadow-[0_8px_24px_rgba(12,8,4,0.45)]'
              : isMapMode
                ? 'bg-gradient-to-b from-[#061226]/95 to-[#091B38]/92 backdrop-blur-2xl border-b border-[#E5C17A]/35 text-white shadow-[0_8px_24px_rgba(2,8,20,0.55)]'
                : 'bg-gradient-to-b from-[#071834]/95 to-[#0C264F]/92 backdrop-blur-2xl border-b border-sky-300/20 text-white shadow-[0_10px_28px_rgba(4,14,34,0.28)]'
          }`}
        >
          <span aria-hidden="true" className="nav-gold-hairline pointer-events-none absolute inset-x-0 bottom-0 h-[1.5px]" />
          <div className="relative flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                hapticSelection();
                setCityMenuOpen((prev) => !prev);
              }}
              aria-expanded={cityMenuOpen}
              className="min-h-[40px] inline-flex items-center gap-1.5 rounded-full bg-white/15 hover:bg-white/25 backdrop-blur-md border border-white/25 px-3.5 py-1.5 text-xs font-bold text-white shadow-sm transition-colors"
            >
              <MapPin className="w-3.5 h-3.5 text-white shrink-0" />
              <span className="max-w-[110px] truncate">{currentCityLabel}</span>
              <ChevronDown className="w-3.5 h-3.5 text-white/80 shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => {
                hapticImpactLight();
                setCityMenuOpen(false);
                navigateToFeature('cities');
              }}
              aria-label={lang === 'ar' ? 'البحث عن مدينة' : 'Search cities'}
              className="w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 backdrop-blur-md border border-white/25 flex items-center justify-center text-white shadow-sm transition-colors"
            >
              <Search className="w-4 h-4" />
            </button>

            {cityMenuOpen && (
              <div className="absolute top-12 start-0 z-50 w-64 rounded-2xl bg-[#0a3678]/95 backdrop-blur-xl border border-white/25 shadow-2xl p-2 space-y-1">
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
                      className={`w-full text-start px-3 py-2 rounded-xl text-xs font-bold flex items-center justify-between transition-colors ${
                        selected ? 'bg-sky-500 text-white' : 'text-sky-50 hover:bg-white/10'
                      }`}
                    >
                      <span>{lang === 'ar' ? c.nameAr : c.nameEn}</span>
                      <span className="text-[10px] opacity-75">
                        {lang === 'ar' ? c.regionAr : c.regionEn}
                      </span>
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => {
                    setCityMenuOpen(false);
                    navigateToFeature('cities');
                  }}
                  className="w-full text-center px-3 py-2 rounded-xl text-xs font-bold text-sky-200 bg-white/10 hover:bg-white/20 border-t border-white/10"
                >
                  {lang === 'ar' ? 'كل المدن والمقارنة...' : 'All Cities & Compare...'}
                </button>
              </div>
            )}
          </div>

          <div
            role="group"
            aria-label={lang === 'ar' ? 'تبديل اللغة' : 'Language switch'}
            className="inline-flex items-center rounded-full bg-white/15 backdrop-blur-md border border-white/25 p-1 shadow-sm"
          >
            <span className="ps-2 pe-1 text-white/85" aria-hidden="true">
              <Globe className="w-3.5 h-3.5" />
            </span>
            <button
              type="button"
              onClick={() => {
                hapticSelection();
                setLang('en');
              }}
              className={`px-2.5 py-1 rounded-full text-xs font-bold transition-all ${
                lang === 'en'
                  ? 'bg-sky-500 text-white shadow-[0_0_12px_rgba(56,189,248,0.55)]'
                  : 'text-white/85 hover:text-white'
              }`}
            >
              En
            </button>
            <span className="text-white/35 text-xs px-0.5" aria-hidden="true">
              |
            </span>
            <button
              type="button"
              onClick={() => {
                hapticSelection();
                setLang('ar');
              }}
              className={`px-3 py-1 rounded-full text-xs font-bold transition-all ${
                lang === 'ar'
                  ? 'bg-sky-500 text-white shadow-[0_0_12px_rgba(56,189,248,0.55)]'
                  : 'text-white/85 hover:text-white'
              }`}
            >
              العربية
            </button>
          </div>
        </div>
      )}

      {/* Desktop Top Bar: Bespoke Midnight-Sapphire & Champagne-Gold Architectural Header */}
      {!hideBarsForWindy && (
        <header
          data-testid="desktop-top-bar"
          className={`hidden md:block sticky top-0 z-[60] backdrop-blur-2xl transition-colors ${
            isHeritageMode
              ? 'bg-gradient-to-b from-[#2F2117]/96 to-[#231810]/94 text-[#FFF8E7] shadow-[0_10px_30px_rgba(12,8,3,0.5)]'
              : isMapMode
                ? 'bg-gradient-to-b from-[#061124]/95 to-[#091834]/92 text-white shadow-[0_10px_30px_rgba(0,0,0,0.55)]'
                : 'bg-gradient-to-b from-[#061329]/92 via-[#0A1D3D]/88 to-[#07152D]/86 text-white shadow-[0_12px_34px_rgba(2,8,22,0.45)]'
          }`}
        >
        <div className="max-w-7xl mx-auto px-4 lg:px-6 h-16 flex items-center justify-between gap-3 lg:gap-4">
          {/* Zone 1: Brand Wordmark Crest */}
          <button
            type="button"
            onClick={() => handleNavClick('home')}
            className="group flex items-center gap-2 text-base lg:text-lg font-extrabold tracking-tight whitespace-nowrap shrink-0 text-white transition-transform duration-200 hover:scale-[1.02] active:scale-95"
          >
            <span className="w-8 h-8 lg:w-9 lg:h-9 rounded-xl bg-[#0D254D] border border-[#E5C17A]/45 shadow-[0_4px_12px_rgba(2,8,20,0.45)] flex items-center justify-center">
              <BrandSkyLogo className="w-6 h-5 lg:w-7 lg:h-6" />
            </span>
            <span className="bg-gradient-to-b from-white to-[#F3DFB2] bg-clip-text text-transparent">
              {copy.appName}
            </span>
          </button>

          {/* Zone 2: Recessed Capsule Navigation Rail */}
          <nav
            className="flex items-center gap-0.5 lg:gap-1 rounded-full bg-[#040D1E]/55 border border-white/12 p-1 shadow-[inset_0_1px_4px_rgba(0,0,0,0.45)] overflow-x-auto no-scrollbar"
            aria-label={lang === 'ar' ? 'التنقل الرئيسي' : 'Main Navigation'}
          >
            {desktopNavItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavClick(item.id)}
                  className={`px-2.5 lg:px-3 py-1.5 rounded-full text-[11.5px] lg:text-[12.5px] font-bold whitespace-nowrap shrink-0 transition-all duration-200 flex items-center gap-1.5 active:scale-95 ${
                    active
                      ? 'bg-gradient-to-r from-[#0EA5E9] to-[#2563EB] text-white shadow-[0_4px_14px_rgba(14,165,233,0.45)] ring-1 ring-sky-200/40'
                      : 'text-sky-100/80 hover:text-white hover:bg-white/10'
                  }`}
                >
                  <span>{item.label}</span>
                  {item.badge && item.badge > 0 ? (
                    <span className="px-1.5 py-0.5 rounded-full bg-[#F04452] text-white text-[10px] font-extrabold leading-none">
                      {item.badge}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Recessed Architectural Controls */}
          <div className="flex items-center gap-2 shrink-0">
            <div className="inline-flex items-center rounded-full border p-1 bg-[#040D1E]/55 border-white/15 shadow-[inset_0_1px_3px_rgba(0,0,0,0.4)]">
              <button
                type="button"
                onClick={() => {
                  hapticSelection();
                  setLang('en');
                }}
                className={`px-2.5 py-1 rounded-full text-xs font-bold transition-all duration-200 active:scale-95 ${
                  lang === 'en'
                    ? 'bg-[#E5C17A] text-[#07152D] shadow-sm'
                    : 'text-sky-100/85 hover:text-white'
                }`}
              >
                En
              </button>
              <button
                type="button"
                onClick={() => {
                  hapticSelection();
                  setLang('ar');
                }}
                className={`px-2.5 py-1 rounded-full text-xs font-bold transition-all duration-200 active:scale-95 ${
                  lang === 'ar'
                    ? 'bg-[#E5C17A] text-[#07152D] shadow-sm'
                    : 'text-sky-100/85 hover:text-white'
                }`}
              >
                العربية
              </button>
            </div>

            <PWAInstallButton lang={lang} variant="compact" lightSurface={false} />

            <button
              type="button"
              onClick={() => {
                hapticImpactLight();
                navigateToFeature('cities');
              }}
              className="min-h-[38px] inline-flex items-center gap-1.5 rounded-full border border-[#E5C17A]/40 bg-[#0D254D]/90 hover:bg-[#133368] px-3.5 py-1.5 text-xs font-extrabold whitespace-nowrap shrink-0 text-[#FFF8E7] shadow-[0_4px_12px_rgba(2,8,20,0.35)] transition-all duration-200 hover:border-[#E5C17A]/70 active:scale-95"
            >
              <MapPin className="w-3.5 h-3.5 text-[#E5C17A]" />
              <span className="max-w-[115px] truncate">{currentCityLabel}</span>
            </button>
          </div>
        </div>
        {/* Animated Champagne-Gold Architectural Bottom Hairline */}
        <div aria-hidden="true" className="nav-gold-hairline h-[1.5px] w-full" />
        </header>
      )}

      {/* Main Content */}
      <main
        className={`flex-1 w-full mx-auto ${
          isHomeHub
            ? 'min-h-0 flex flex-col px-0 md:px-6 pt-0 pb-1 md:py-7 max-w-6xl'
            : 'px-3.5 sm:px-4 md:px-6 pt-2 pb-6 md:py-7 max-w-6xl'
        }`}
      >
        {!isOnline && (
          <div
            role="status"
            data-testid="offline-banner"
            className="mb-2 flex items-center gap-2 rounded-2xl bg-amber-950/90 border border-amber-400/40 px-3.5 py-2 text-xs font-bold text-amber-100 shadow"
          >
            <WifiOff className="w-4 h-4 text-amber-300 shrink-0" />
            <span>
              {lang === 'ar'
                ? 'أنت الآن في وضع عدم الاتصال — يتم عرض آخر بيانات الطقس المحفوظة على هاتفك.'
                : 'Offline mode — showing the latest cached weather data on your device.'}
            </span>
          </div>
        )}

        {activeTab !== 'map' && activeTab !== 'home' && !isHeritageMode && (
          <div className="md:hidden mb-3">
            <PWAInstallButton lang={lang} variant="banner" />
          </div>
        )}

        {children}
      </main>

      {/* Mobile Floating #123B63 Rounded 5-Tab Bottom Navigation Dock (Turn #9 Design) */}
      {!hideBarsForWindy && (
        <nav
          data-testid="mobile-bottom-nav"
          dir="ltr"
          aria-label={lang === 'ar' ? 'التنقل السفلي' : 'Bottom Navigation'}
          className={`md:hidden ${
            isHomeHub
              ? 'relative shrink-0 mt-3 w-[calc(100%-2rem)] max-w-[430px] mx-auto'
              : 'fixed bottom-[max(0.5rem,env(safe-area-inset-bottom,0px))] inset-x-4 max-w-[430px] mx-auto'
          } z-[60] backdrop-blur-md py-1.5 sm:py-2 items-center rounded-2xl border grid grid-cols-5 px-2 overflow-visible transition-colors ${
            isHeritageMode
              ? 'bg-[#34251B]/95 border-[#E5C17A]/40 shadow-[0_14px_32px_rgba(10,8,5,0.52)]'
              : 'bg-[#123B63] border-slate-200/80 dark:border-white/15 shadow-[0_-4px_20px_rgba(0,0,0,0.12)] dark:shadow-[0_-4px_20px_rgba(0,0,0,0.45)]'
          }`}
        >
          {/* 1. More (المزيد) */}
          <button
            type="button"
            data-testid="bottom-nav-more"
            onClick={() => {
              hapticImpactMedium();
              setActiveTab('more');
              setMoreSubView('menu');
            }}
            className={`ui-moment-tab relative min-h-[44px] flex flex-col items-center justify-center gap-1 transition px-1 ${
              isMobileMoreActive ? 'text-[#38BDF8]' : 'text-white/90 hover:text-white'
            }`}
          >
            <Menu className="w-5 h-5" />
            <span className="text-[11px] font-semibold leading-none">{copy.nav.more}</span>
            {totalMoreBadge > 0 && (
              <span className="absolute top-0.5 right-2 min-w-[16px] h-4 px-1 rounded-full bg-red-500 text-white text-[9px] font-bold flex items-center justify-center shadow tabular-nums">
                {totalMoreBadge}
              </span>
            )}
          </button>

          {/* 2. Live Weather (الطقس) */}
          <button
            type="button"
            data-testid="bottom-nav-live"
            onClick={() => {
              hapticImpactMedium();
              setActiveTab('live');
            }}
            className={`ui-moment-tab min-h-[44px] flex flex-col items-center justify-center gap-1 transition px-1 ${
              isMobileLiveActive ? 'text-[#38BDF8]' : 'text-white/90 hover:text-white'
            }`}
          >
            <BarChart2 className="w-5 h-5" />
            <span className="text-[11px] font-semibold leading-none">
              {lang === 'ar' ? 'الطقس' : 'Weather'}
            </span>
          </button>

          {/* 3. Center Elevated Medallion: Home (الرئيسية) */}
          <button
            type="button"
            data-testid="bottom-nav-home"
            onClick={() => {
              hapticImpactMedium();
              setActiveTab('home');
            }}
            className="flex flex-col items-center -mt-6 transition-transform active:scale-95 justify-center"
          >
            <div
              className={`w-14 h-14 rounded-full flex flex-col items-center justify-center ring-4 ring-[#F5F9FC] dark:ring-[#081B33] border-2 ${
                isMobileHomeActive
                  ? 'bg-gradient-to-b from-[#38BDF8] to-[#0284C7] text-white border-white dark:border-white/80 shadow-[0_8px_20px_rgba(2,132,199,0.55)]'
                  : 'bg-[#1D4E89] text-sky-100 border-white/60 shadow-[0_6px_16px_rgba(2,8,20,0.45)]'
              }`}
            >
              <Home className="w-5 h-5" />
              <span className="text-[9px] font-bold leading-none mt-0.5">{copy.nav.home}</span>
            </div>
          </button>

          {/* 4. Interactive Maps (الخرائط) */}
          <button
            type="button"
            data-testid="bottom-nav-map"
            onClick={() => {
              hapticImpactMedium();
              setActiveTab('map');
            }}
            className={`ui-moment-tab min-h-[44px] flex flex-col items-center justify-center gap-1 transition px-1 ${
              isMobileMapActive ? 'text-[#38BDF8]' : 'text-white/90 hover:text-white'
            }`}
          >
            <MapPin className="w-5 h-5" />
            <span className="text-[11px] font-semibold leading-none">
              {lang === 'ar' ? 'الخرائط' : 'Maps'}
            </span>
          </button>

          {/* 5. Smart AI Assistant (المساعد الذكي) */}
          <button
            type="button"
            data-testid="bottom-nav-assistant"
            onClick={() => {
              hapticImpactMedium();
              setActiveTab('assistant');
            }}
            className={`ui-moment-tab min-h-[44px] flex flex-col items-center justify-center gap-1 transition px-1 ${
              isMobileAssistantActive ? 'text-[#38BDF8]' : 'text-white/90 hover:text-white'
            }`}
          >
            <Sparkles className="w-5 h-5" />
            <span className="text-[11px] font-semibold leading-none whitespace-nowrap">
              {lang === 'ar' ? 'المساعد الذكي' : 'Sama AI'}
            </span>
          </button>
        </nav>
      )}
    </div>
  );
};
