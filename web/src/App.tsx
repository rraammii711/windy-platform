import React, {useEffect} from 'react';
import {App as CapApp} from '@capacitor/app';
import {AppProvider, useApp} from './context/AppContext';
import {WeatherBackdrop} from './components/WeatherBackdrop';
import {OnboardingScreen, SplashScreen} from './components/SplashAndOnboarding';
import {AppShell} from './components/AppShell';
import {PremiumHomeHub} from './components/PremiumHomeHub';
import {HomeLiveWeather} from './components/HomeLiveWeather';
import {TodaysRainView} from './components/TodaysRainView';
import {FullScreenMapView} from './components/FullScreenMapView';
import {ForecastsView} from './components/ForecastsView';
import {SamaAssistantView} from './components/SamaAssistantView';
import {MoreMenuView} from './components/MoreMenuView';
import {HeritageCalendarModule} from './components/HeritageCalendarModule';
import {PWAEntryPrompt} from './components/PWAInstallButton';
import {isCapacitorNative} from './utils/capacitorBridge';
import {hapticImpactLight} from './utils/haptics';

const MainRouter: React.FC = () => {
  const {
    lang,
    activeTab,
    setActiveTab,
    moreSubView,
    setMoreSubView,
    showSplash,
    showOnboarding,
    weather,
    theme,
  } = useApp();

  useEffect(() => {
    if (!isCapacitorNative()) return;
    const handlePromise = CapApp.addListener('backButton', () => {
      if (activeTab === 'more' && moreSubView !== 'menu') {
        hapticImpactLight();
        setMoreSubView('menu');
        return;
      }
      if (activeTab !== 'home') {
        hapticImpactLight();
        setActiveTab('home');
        return;
      }
      CapApp.exitApp().catch(() => {});
    });

    return () => {
      handlePromise.then((h) => h.remove()).catch(() => {});
    };
  }, [activeTab, moreSubView, setActiveTab, setMoreSubView]);

  const transitionKey = `${activeTab}-${activeTab === 'more' ? moreSubView : ''}`;

  return (
    <>

      {activeTab !== 'heritage' && (
        <WeatherBackdrop
          weatherCode={weather?.current.weatherCode ?? 0}
          isDay={weather?.current.isDay ?? true}
          theme={theme}
          isCoastal={weather?.city.isCoastal ?? false}
          isHubMode={activeTab === 'home'}
        />
      )}

      {showSplash && <SplashScreen />}
      {!showSplash && showOnboarding && <OnboardingScreen />}

      <AppShell>
        <div
          key={transitionKey}
          className={
            activeTab === 'home'
              ? 'flex-1 min-h-0 flex flex-col'
              : activeTab === 'map' || activeTab === 'assistant'
                ? ''
                : 'animate-view-enter'
          }
        >
          {activeTab === 'home' && <PremiumHomeHub />}
          {activeTab === 'live' && <HomeLiveWeather />}
          {activeTab === 'rain' && <TodaysRainView />}
          {activeTab === 'map' && <FullScreenMapView />}
          {activeTab === 'heritage' && <HeritageCalendarModule />}
          {activeTab === 'forecasts' && <ForecastsView />}
          {activeTab === 'assistant' && <SamaAssistantView />}
          {activeTab === 'more' && <MoreMenuView />}
        </div>
      </AppShell>

      <PWAEntryPrompt
        lang={lang}
        suppressed={
          showSplash ||
          showOnboarding ||
          activeTab === 'home' ||
          activeTab === 'map' ||
          activeTab === 'assistant' ||
          isCapacitorNative()
        }
      />
    </>
  );
};

export default function App() {
  return (
    <AppProvider>
      <MainRouter />
    </AppProvider>
  );
}
