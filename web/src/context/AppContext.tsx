import React, {createContext, useCallback, useContext, useEffect, useMemo, useRef, useState} from 'react';
import {HADRAMOUT_AND_YEMEN_CITIES} from '../data/cities';
import type {
  ChatMessage,
  City,
  DataOrigin,
  DataSourceConfig,
  Language,
  NotificationPreferences,
  PressureUnit,
  RainPost,
  SmartNotification,
  TempUnit,
  ThemeMode,
  WeatherAlert,
  WeatherBundle,
  WeatherSourceId,
  WindUnit,
} from '../types/weather';
import {
  countUnreadAlerts,
  filterUnreadNotifications,
  isWeatherAlertNotification,
  mergeSeenIds,
  mergeUniqueAlerts,
} from '../utils/alertReadState';
import {resolveAutoThemeByHour} from '../utils/homeHubConfig';
import {computeAutoRefreshIntervalMs} from '../utils/pullToRefreshLogic';
import {normalizeWeatherSource} from '../utils/weatherSourcePolicy';
import {getDeviceCoordinates, resolveWebSocketUrl} from '../utils/capacitorBridge';
import {
  hapticImpactMedium,
  hapticSelection,
  hapticSuccess,
  hapticWarning,
  readHapticsEnabled,
  setHapticsEnabledPreference,
} from '../utils/haptics';

export type MainTab = 'home' | 'live' | 'rain' | 'map' | 'heritage' | 'forecasts' | 'assistant' | 'more';
export type MoreSubView =
  | 'menu'
  | 'cities'
  | 'alerts'
  | 'marine'
  | 'reports'
  | 'chat'
  | 'notifications'
  | 'settings'
  | 'about'
  | 'admin';

export interface RefreshWeatherResult {
  ok: boolean;
  aborted?: boolean;
  error?: string;
  dataOrigin?: DataOrigin;
  cached?: boolean;
}

interface AppContextValue {
  lang: Language;
  setLang: (lang: Language) => void;
  theme: ThemeMode;
  setTheme: (theme: ThemeMode) => void;
  autoTheme: boolean;
  setAutoTheme: (auto: boolean) => void;
  animationsEnabled: boolean;
  setAnimationsEnabled: (enabled: boolean) => void;
  hapticsEnabled: boolean;
  setHapticsEnabled: (enabled: boolean) => void;
  showTileSubtitles: boolean;
  setShowTileSubtitles: (show: boolean) => void;
  tempUnit: TempUnit;
  setTempUnit: (u: TempUnit) => void;
  windUnit: WindUnit;
  setWindUnit: (u: WindUnit) => void;
  pressureUnit: PressureUnit;
  setPressureUnit: (u: PressureUnit) => void;
  weatherSource: WeatherSourceId;
  setWeatherSource: (source: WeatherSourceId) => void;
  sourceConfig: DataSourceConfig | null;
  refreshSourceConfig: () => Promise<void>;
  activeTab: MainTab;
  setActiveTab: (tab: MainTab) => void;
  moreSubView: MoreSubView;
  setMoreSubView: (view: MoreSubView) => void;
  navigateToFeature: (view: MoreSubView) => void;
  showSplash: boolean;
  setShowSplash: (v: boolean) => void;
  showOnboarding: boolean;
  completeOnboarding: (useGps: boolean) => void;
  cities: City[];
  refreshCities: () => Promise<void>;
  selectedCityId: string;
  customCoords: {lat: number; lon: number} | null;
  selectCity: (city: City) => void;
  requestGpsLocation: () => Promise<boolean>;
  favoriteIds: string[];
  toggleFavorite: (cityId: string) => void;
  weather: WeatherBundle | null;
  weatherLoading: boolean;
  weatherError: string | null;
  refreshWeather: () => Promise<RefreshWeatherResult>;
  isOnline: boolean;
  clientId: string;
  officialAlerts: WeatherAlert[];
  mergedAlerts: WeatherAlert[];
  unreadAlertsCount: number;
  refreshAlerts: () => Promise<void>;
  markAlertsRead: (alertIds?: string[]) => void;
  notifications: SmartNotification[];
  unreadNotificationsCount: number;
  markNotificationsRead: () => Promise<void>;
  markWeatherNotificationsRead: () => Promise<void>;
  notifPrefs: NotificationPreferences;
  setNotifPrefs: (p: NotificationPreferences) => void;
  liveChatMessages: ChatMessage[];
  setLiveChatMessages: React.Dispatch<React.SetStateAction<ChatMessage[]>>;
  unreadChatCount: number;
  clearUnreadChat: () => void;
  rainPosts: RainPost[];
  setRainPosts: React.Dispatch<React.SetStateAction<RainPost[]>>;
  refreshRainPosts: () => Promise<void>;
  adminToken: string | null;
  isAdminAuthenticated: boolean;
  setAdminSessionToken: (token: string | null) => void;
  logoutAdmin: () => Promise<void>;
  lowPowerMode: boolean;
  setLowPowerMode: (lowPower: boolean) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

function getOrCreateClientId(): string {
  const existing = localStorage.getItem('sama_client_id');
  if (existing) return existing;
  const created = `user-${Math.random().toString(36).slice(2, 10)}`;
  localStorage.setItem('sama_client_id', created);
  return created;
}

export const AppProvider: React.FC<{children: React.ReactNode}> = ({children}) => {
  const isAutostart =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('autostart') === '1';
  const alreadyOnboarded =
    typeof window !== 'undefined' && localStorage.getItem('sama_onboarded') === '1';

  const [lang, setLangState] = useState<Language>(
    () => (localStorage.getItem('sama_lang') as Language) || 'ar',
  );
  const [theme, setThemeState] = useState<ThemeMode>(() => {
    const auto = localStorage.getItem('sama_auto_theme') === '1';
    if (auto) return resolveAutoThemeByHour(new Date().getHours());
    return (localStorage.getItem('sama_theme') as ThemeMode) || 'light';
  });
  const [autoTheme, setAutoThemeState] = useState<boolean>(
    () => localStorage.getItem('sama_auto_theme') === '1',
  );
  const [animationsEnabled, setAnimationsEnabledState] = useState<boolean>(
    () => localStorage.getItem('sama_animations_enabled') !== '0',
  );
  const [hapticsEnabled, setHapticsEnabledState] = useState<boolean>(() => readHapticsEnabled());
  const [showTileSubtitles, setShowTileSubtitlesState] = useState<boolean>(
    () => localStorage.getItem('sama_tile_subtitles') !== '0',
  );
  const [tempUnit, setTempUnitState] = useState<TempUnit>(
    () => (localStorage.getItem('sama_temp_unit') as TempUnit) || 'C',
  );
  const [windUnit, setWindUnitState] = useState<WindUnit>(
    () => (localStorage.getItem('sama_wind_unit') as WindUnit) || 'kmh',
  );
  const [pressureUnit, setPressureUnitState] = useState<PressureUnit>(
    () => (localStorage.getItem('sama_pressure_unit') as PressureUnit) || 'hPa',
  );
  const [weatherSource, setWeatherSourceState] = useState<WeatherSourceId>(
    () => normalizeWeatherSource(localStorage.getItem('sama_weather_source')),
  );
  const [sourceConfig, setSourceConfig] = useState<DataSourceConfig | null>(null);

  const [activeTab, setActiveTab] = useState<MainTab>('home');
  const [moreSubView, setMoreSubView] = useState<MoreSubView>('menu');
  const [showSplash, setShowSplash] = useState<boolean>(() => !isAutostart && !alreadyOnboarded);
  const [showOnboarding, setShowOnboarding] = useState<boolean>(
    () => !isAutostart && !alreadyOnboarded,
  );

  const [cities, setCities] = useState<City[]>(HADRAMOUT_AND_YEMEN_CITIES);
  const [selectedCityId, setSelectedCityId] = useState<string>(
    () => localStorage.getItem('sama_city_id') || 'mukalla',
  );
  const [customCoords, setCustomCoords] = useState<{lat: number; lon: number} | null>(() => {
    const raw = localStorage.getItem('sama_custom_coords');
    if (!raw) return null;
    try {
      return JSON.parse(raw);
    } catch {
      return null;
    }
  });

  const [favoriteIds, setFavoriteIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('sama_favorites');
      return raw ? JSON.parse(raw) : ['mukalla', 'seiyun', 'tarim', 'socotra'];
    } catch {
      return ['mukalla', 'seiyun', 'tarim', 'socotra'];
    }
  });

  const [weather, setWeather] = useState<WeatherBundle | null>(() => {
    try {
      const cached = localStorage.getItem('sama_last_weather');
      if (!cached) return null;
      const parsed = JSON.parse(cached) as WeatherBundle;
      return {
        ...parsed,
        cached: true,
        dataOrigin: 'stale_cache',
      };
    } catch {
      return null;
    }
  });
  const [weatherLoading, setWeatherLoading] = useState<boolean>(false);
  const [weatherError, setWeatherError] = useState<string | null>(null);
  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );
  const weatherAbortRef = useRef<AbortController | null>(null);
  const weatherSeqRef = useRef<number>(0);
  const inFlightWeatherRef = useRef<{key: string; seq: number; promise: Promise<RefreshWeatherResult>} | null>(null);
  const refreshWeatherRef = useRef<(() => Promise<RefreshWeatherResult>) | null>(null);
  const wasOfflineRef = useRef<boolean>(typeof navigator !== 'undefined' ? !navigator.onLine : false);

  const [clientId] = useState<string>(() => getOrCreateClientId());
  const [lowPowerMode, setLowPowerModeState] = useState<boolean>(
    () => localStorage.getItem('sama_low_power_mode') === '1',
  );

  const setLowPowerMode = useCallback((lowPower: boolean) => {
    setLowPowerModeState(lowPower);
    localStorage.setItem('sama_low_power_mode', lowPower ? '1' : '0');
    if (lowPower) {
      setAnimationsEnabledState(false);
      localStorage.setItem('sama_animations_enabled', '0');
    }
    hapticSelection();
  }, []);
  const [officialAlerts, setOfficialAlerts] = useState<WeatherAlert[]>([]);
  const [seenAlertIds, setSeenAlertIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('sama_seen_alert_ids');
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });
  const [seenNotificationIds, setSeenNotificationIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('sama_seen_notification_ids');
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });
  const [notifications, setNotifications] = useState<SmartNotification[]>([]);
  const [notifPrefs, setNotifPrefsState] = useState<NotificationPreferences>(() => {
    try {
      const raw = localStorage.getItem('sama_notif_prefs');
      return raw
        ? JSON.parse(raw)
        : {
            morningSummary: true,
            dailyTemperature: true,
            preRainAlert: true,
            stormAndFlood: true,
            suddenChanges: true,
            favoriteCities: true,
            browserPushEnabled: false,
          };
    } catch {
      return {
        morningSummary: true,
        dailyTemperature: true,
        preRainAlert: true,
        stormAndFlood: true,
        suddenChanges: true,
        favoriteCities: true,
        browserPushEnabled: false,
      };
    }
  });

  const [liveChatMessages, setLiveChatMessages] = useState<ChatMessage[]>([]);
  const [unreadChatCount, setUnreadChatCount] = useState<number>(0);
  const [rainPosts, setRainPosts] = useState<RainPost[]>([]);
  const [adminToken, setAdminTokenState] = useState<string | null>(null);

  // Sync HTML attributes for RTL/LTR & Light/Dark
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    localStorage.setItem('sama_lang', lang);
  }, [lang]);

  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    localStorage.setItem('sama_theme', theme);
  }, [theme]);

  useEffect(() => {
    if (animationsEnabled) {
      document.documentElement.classList.remove('reduce-app-motion');
    } else {
      document.documentElement.classList.add('reduce-app-motion');
    }
    localStorage.setItem('sama_animations_enabled', animationsEnabled ? '1' : '0');
  }, [animationsEnabled]);

  useEffect(() => {
    localStorage.setItem('sama_tile_subtitles', showTileSubtitles ? '1' : '0');
  }, [showTileSubtitles]);

  useEffect(() => {
    localStorage.setItem('sama_auto_theme', autoTheme ? '1' : '0');
    if (autoTheme) {
      setThemeState(resolveAutoThemeByHour(new Date().getHours()));
    }
  }, [autoTheme]);

  // Splash timer
  useEffect(() => {
    if (!showSplash) return;
    const t = setTimeout(() => setShowSplash(false), 1100);
    return () => clearTimeout(t);
  }, [showSplash]);

  // Online / Offline listeners with automatic recovery refresh
  useEffect(() => {
    const onOnline = () => {
      setIsOnline(true);
      if (wasOfflineRef.current) {
        wasOfflineRef.current = false;
        void refreshWeatherRef.current?.();
      }
    };
    const onOffline = () => {
      wasOfflineRef.current = true;
      setIsOnline(false);
    };
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const setLang = (l: Language) => setLangState(l);
  const setTheme = (t: ThemeMode) => {
    setAutoThemeState(false);
    setThemeState(t);
  };
  const setAutoTheme = (auto: boolean) => setAutoThemeState(auto);
  const setAnimationsEnabled = (enabled: boolean) => setAnimationsEnabledState(enabled);
  const setHapticsEnabled = (enabled: boolean) => {
    setHapticsEnabledState(enabled);
    setHapticsEnabledPreference(enabled);
    if (enabled) {
      hapticSelection();
    }
  };
  const setShowTileSubtitles = (show: boolean) => setShowTileSubtitlesState(show);
  const setTempUnit = (u: TempUnit) => {
    setTempUnitState(u);
    localStorage.setItem('sama_temp_unit', u);
  };
  const setWindUnit = (u: WindUnit) => {
    setWindUnitState(u);
    localStorage.setItem('sama_wind_unit', u);
  };
  const setPressureUnit = (u: PressureUnit) => {
    setPressureUnitState(u);
    localStorage.setItem('sama_pressure_unit', u);
  };
  const setWeatherSource = (source: WeatherSourceId) => {
    const norm = normalizeWeatherSource(source);
    setWeatherSourceState(norm);
    localStorage.setItem('sama_weather_source', norm);
  };

  const setNotifPrefs = (p: NotificationPreferences) => {
    setNotifPrefsState(p);
    localStorage.setItem('sama_notif_prefs', JSON.stringify(p));
  };

  const refreshSourceConfig = useCallback(async () => {
    try {
      const res = await fetch('/api/weather/sources');
      if (res.ok) {
        const data = (await res.json()) as DataSourceConfig;
        setSourceConfig(data);
      }
    } catch {
      // keep existing sourceConfig when offline
    }
  }, []);

  const refreshCities = useCallback(async () => {
    try {
      const res = await fetch('/api/cities');
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.cities) && data.cities.length > 0) {
          setCities(data.cities);
        }
      }
    } catch {
      // keep preset cities
    }
  }, []);

  const refreshWeather = useCallback(async (): Promise<RefreshWeatherResult> => {
    const scopeKey = customCoords
      ? `geo:${customCoords.lat.toFixed(4)},${customCoords.lon.toFixed(4)}`
      : `city:${selectedCityId}`;
    const requestKey = `${scopeKey}|${weatherSource}`;

    if (inFlightWeatherRef.current && inFlightWeatherRef.current.key === requestKey) {
      return inFlightWeatherRef.current.promise;
    }

    weatherAbortRef.current?.abort();
    const controller = new AbortController();
    weatherAbortRef.current = controller;
    const seq = ++weatherSeqRef.current;

    const matchesTargetCity = (prev: WeatherBundle): boolean => {
      if ((prev.requestedSource ?? 'auto') !== weatherSource) return false;
      if (customCoords) {
        return (
          Math.abs(prev.city.lat - customCoords.lat) < 0.05 &&
          Math.abs(prev.city.lon - customCoords.lon) < 0.05
        );
      }
      return prev.city.id === selectedCityId;
    };

    const runPromise = (async (): Promise<RefreshWeatherResult> => {
      setWeatherLoading(true);
      setWeatherError(null);
      try {
        const params = new URLSearchParams({clientId, source: weatherSource});
        if (customCoords) {
          params.set('lat', String(customCoords.lat));
          params.set('lon', String(customCoords.lon));
        } else {
          params.set('cityId', selectedCityId);
        }
        const res = await fetch(`/api/weather?${params.toString()}`, {
          signal: controller.signal,
        });
        if (controller.signal.aborted || seq !== weatherSeqRef.current) {
          return {ok: false, aborted: true};
        }
        if (!res.ok) {
          let errMsg = `HTTP ${res.status}`;
          let errCode: string | undefined;
          try {
            const errBody = await res.json();
            errCode = typeof errBody?.code === 'string' ? errBody.code : undefined;
            errMsg =
              (lang === 'ar' ? errBody?.errorAr : errBody?.errorEn) ||
              errBody?.errorAr ||
              errBody?.errorEn ||
              errBody?.error ||
              errMsg;
          } catch {
            // ignore non-json error response
          }
          if (errCode === 'source_disabled' || errCode === 'source_unconfigured') {
            setWeather(null);
          } else {
            setWeather((prev) =>
              prev && matchesTargetCity(prev)
                ? {...prev, cached: true, dataOrigin: 'stale_cache'}
                : prev,
            );
          }
          setWeatherError(errMsg);
          return {ok: false, error: errMsg};
        }
        const data = (await res.json()) as WeatherBundle;
        if (controller.signal.aborted || seq !== weatherSeqRef.current) {
          return {ok: false, aborted: true};
        }
        setWeather(data);
        localStorage.setItem('sama_last_weather', JSON.stringify(data));
        return {
          ok: true,
          dataOrigin: data.dataOrigin,
          cached: Boolean(data.cached),
        };
      } catch (err) {
        if (
          controller.signal.aborted ||
          seq !== weatherSeqRef.current ||
          (err instanceof DOMException && err.name === 'AbortError')
        ) {
          return {ok: false, aborted: true};
        }
        setWeather((prev) =>
          prev && matchesTargetCity(prev)
            ? {...prev, cached: true, dataOrigin: 'stale_cache'}
            : prev,
        );
        const offline = typeof navigator !== 'undefined' && !navigator.onLine;
        const errMsg = offline
          ? lang === 'ar'
            ? 'لا يوجد اتصال بالإنترنت — يتم عرض آخر بيانات محفوظة'
            : 'Offline — keeping last cached weather'
          : err instanceof Error
            ? err.message
            : lang === 'ar'
              ? 'تعذر الاتصال بخادم الطقس'
              : 'Network error fetching weather';
        setWeatherError(errMsg);
        return {ok: false, error: errMsg};
      } finally {
        if (inFlightWeatherRef.current?.seq === seq) {
          inFlightWeatherRef.current = null;
        }
        if (weatherAbortRef.current === controller) {
          weatherAbortRef.current = null;
        }
        if (seq === weatherSeqRef.current) {
          setWeatherLoading(false);
        }
      }
    })();

    inFlightWeatherRef.current = {key: requestKey, seq, promise: runPromise};
    return runPromise;
  }, [selectedCityId, customCoords, clientId, weatherSource, lang]);

  refreshWeatherRef.current = refreshWeather;

  const refreshNotifications = useCallback(async () => {
    try {
      const res = await fetch('/api/notifications');
      if (res.ok) {
        const data = await res.json();
        setNotifications(data.notifications || []);
      }
    } catch {
      // ignore offline
    }
  }, []);

  const refreshAlerts = useCallback(async () => {
    try {
      const res = await fetch('/api/alerts');
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.alerts)) {
          setOfficialAlerts(data.alerts);
        }
      }
    } catch {
      // ignore offline
    }
  }, []);

  const refreshRainPosts = useCallback(async () => {
    try {
      const res = await fetch('/api/rain-posts');
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.posts)) {
          setRainPosts(data.posts);
        }
      }
    } catch {
      // ignore offline
    }
  }, []);

  useEffect(() => {
    refreshSourceConfig();
    refreshCities();
    refreshAlerts();
    refreshNotifications();
    refreshRainPosts();
  }, [refreshSourceConfig, refreshCities, refreshAlerts, refreshNotifications, refreshRainPosts]);

  const refreshIntervalMs = computeAutoRefreshIntervalMs(sourceConfig?.refreshIntervalMin, lowPowerMode);

  useEffect(() => {
    void refreshWeather();
  }, [refreshWeather]);

  useEffect(() => {
    const timer = setInterval(() => {
      void refreshWeather();
    }, refreshIntervalMs);
    return () => clearInterval(timer);
  }, [refreshWeather, refreshIntervalMs]);

  // WebSocket live connection for Developer Chat & Smart Notifications
  const activeViewRef = useRef({activeTab, moreSubView});
  useEffect(() => {
    activeViewRef.current = {activeTab, moreSubView};
  }, [activeTab, moreSubView]);

  useEffect(() => {
    let ws: WebSocket | null = null;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
    let disposed = false;

    const connect = () => {
      if (disposed) return;
      ws = new WebSocket(resolveWebSocketUrl('/ws'));
      ws.onopen = () => {
        ws?.send(JSON.stringify({type: 'register', clientId, role: 'user'}));
      };
      ws.onmessage = (event) => {
        try {
          const payload = JSON.parse(event.data);
          if (payload.type === 'chat:message' && payload.message) {
            const incoming = payload.message as ChatMessage;
            if (incoming.conversationId !== clientId) return;
            setLiveChatMessages((prev) => {
              if (prev.some((m) => m.id === incoming.id)) return prev;
              return [...prev, incoming];
            });
            const inChatView =
              activeViewRef.current.activeTab === 'more' &&
              activeViewRef.current.moreSubView === 'chat';
            if (incoming.sender === 'developer' && !inChatView) {
              setUnreadChatCount((c) => c + 1);
            }
          } else if (payload.type === 'chat:read' && payload.conversationId === clientId) {
            setLiveChatMessages((prev) =>
              prev.map((m) =>
                (payload.readerRole === 'developer' && m.sender === 'user') ||
                (payload.readerRole === 'user' && m.sender === 'developer')
                  ? {...m, status: 'read'}
                  : m,
              ),
            );
          } else if (payload.type === 'notification:new' && payload.notification) {
            const notif = payload.notification as SmartNotification;
            setNotifications((prev) => {
              if (prev.some((n) => n.id === notif.id)) return prev;
              return [notif, ...prev];
            });
          } else if (payload.type === 'alert:new' && payload.alert) {
            const incomingAlert = payload.alert as WeatherAlert;
            setOfficialAlerts((prev) => {
              if (prev.some((a) => a.id === incomingAlert.id)) return prev;
              return [incomingAlert, ...prev];
            });
          } else if (payload.type === 'rain:post' && payload.post) {
            const incomingPost = payload.post as RainPost;
            setRainPosts((prev) => {
              if (prev.some((p) => p.id === incomingPost.id)) return prev;
              return [incomingPost, ...prev];
            });
          } else if (payload.type === 'rain:like' && typeof payload.id === 'string') {
            setRainPosts((prev) =>
              prev.map((p) =>
                p.id === payload.id ? {...p, likesCount: Number(payload.likesCount ?? p.likesCount)} : p,
              ),
            );
          } else if (payload.type === 'rain:delete' && typeof payload.id === 'string') {
            setRainPosts((prev) => prev.filter((p) => p.id !== payload.id));
          }
        } catch {
          // ignore malformed ws message
        }
      };
      ws.onclose = () => {
        if (!disposed) {
          reconnectTimer = setTimeout(connect, 4000);
        }
      };
    };

    connect();
    return () => {
      disposed = true;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      ws?.close();
    };
  }, [clientId]);

  const selectCity = (city: City) => {
    hapticSelection();
    if (!cities.some((c) => c.id === city.id)) {
      setCities((prev) => [...prev, city]);
    }
    if (city.id.startsWith('geo-') || city.id.startsWith('custom-')) {
      setSelectedCityId(city.id);
      setCustomCoords({lat: city.lat, lon: city.lon});
      localStorage.setItem('sama_custom_coords', JSON.stringify({lat: city.lat, lon: city.lon}));
    } else {
      setSelectedCityId(city.id);
      setCustomCoords(null);
      localStorage.removeItem('sama_custom_coords');
      localStorage.setItem('sama_city_id', city.id);
    }
  };

  const requestGpsLocation = async (): Promise<boolean> => {
    const coords = await getDeviceCoordinates(7000);
    if (!coords) {
      hapticWarning();
      return false;
    }
    setCustomCoords(coords);
    localStorage.setItem('sama_custom_coords', JSON.stringify(coords));
    hapticSuccess();
    return true;
  };

  const completeOnboarding = async (useGps: boolean) => {
    hapticImpactMedium();
    if (useGps) {
      await requestGpsLocation();
    }
    localStorage.setItem('sama_onboarded', '1');
    setShowOnboarding(false);
  };

  const toggleFavorite = (cityId: string) => {
    hapticSelection();
    setFavoriteIds((prev) => {
      const next = prev.includes(cityId) ? prev.filter((id) => id !== cityId) : [...prev, cityId];
      localStorage.setItem('sama_favorites', JSON.stringify(next));
      return next;
    });
  };

  const navigateToFeature = (view: MoreSubView) => {
    setActiveTab('more');
    setMoreSubView(view);
    if (view === 'chat') {
      setUnreadChatCount(0);
    }
  };

  const mergedAlerts = useMemo(
    () => mergeUniqueAlerts(weather?.alerts ?? [], officialAlerts),
    [weather?.alerts, officialAlerts],
  );

  const unreadAlertsCount = useMemo(
    () => countUnreadAlerts(mergedAlerts, seenAlertIds),
    [mergedAlerts, seenAlertIds],
  );

  const markAlertsRead = useCallback(
    (alertIds?: string[]) => {
      const targetIds =
        alertIds && alertIds.length > 0 ? alertIds : mergedAlerts.map((a) => a.id);
      if (targetIds.length === 0) return;
      setSeenAlertIds((prev) => {
        const next = mergeSeenIds(prev, targetIds);
        if (next.length === prev.length && next.every((id, idx) => id === prev[idx])) {
          return prev;
        }
        localStorage.setItem('sama_seen_alert_ids', JSON.stringify(next));
        return next;
      });
    },
    [mergedAlerts],
  );

  const markNotificationsRead = useCallback(async () => {
    const unreadIds = notifications
      .filter((n) => !n.read || !seenNotificationIds.includes(n.id))
      .map((n) => n.id);
    if (unreadIds.length === 0) return;
    setSeenNotificationIds((prevSeen) => {
      const next = mergeSeenIds(prevSeen, unreadIds);
      localStorage.setItem('sama_seen_notification_ids', JSON.stringify(next));
      return next;
    });
    setNotifications((prev) => prev.map((n) => (n.read ? n : {...n, read: true})));
    try {
      await fetch('/api/notifications/read', {method: 'POST'});
    } catch {
      // ignore offline
    }
  }, [notifications, seenNotificationIds]);

  const markWeatherNotificationsRead = useCallback(async () => {
    const unreadWeatherIds = notifications
      .filter(
        (n) =>
          isWeatherAlertNotification(n) &&
          (!n.read || !seenNotificationIds.includes(n.id)),
      )
      .map((n) => n.id);
    if (unreadWeatherIds.length === 0) return;
    const hasUnreadNonWeather = notifications.some(
      (n) =>
        !isWeatherAlertNotification(n) &&
        !n.read &&
        !seenNotificationIds.includes(n.id),
    );
    setSeenNotificationIds((prevSeen) => {
      const next = mergeSeenIds(prevSeen, unreadWeatherIds);
      localStorage.setItem('sama_seen_notification_ids', JSON.stringify(next));
      return next;
    });
    setNotifications((prev) =>
      prev.map((n) => (isWeatherAlertNotification(n) && !n.read ? {...n, read: true} : n)),
    );
    if (!hasUnreadNonWeather) {
      try {
        await fetch('/api/notifications/read', {method: 'POST'});
      } catch {
        // ignore offline
      }
    }
  }, [notifications, seenNotificationIds]);

  const unreadNotificationsCount = useMemo(
    () => filterUnreadNotifications(notifications, seenNotificationIds).length,
    [notifications, seenNotificationIds],
  );

  const isAdminAuthenticated = Boolean(adminToken);

  const setAdminSessionToken = useCallback((token: string | null) => {
    setAdminTokenState(token);
  }, []);

  const logoutAdmin = useCallback(async () => {
    const current = adminToken;
    setAdminTokenState(null);
    if (current) {
      try {
        await fetch('/api/admin/logout', {
          method: 'POST',
          headers: {Authorization: `Bearer ${current}`},
        });
      } catch {
        // ignore network errors on logout
      }
    }
  }, [adminToken]);

  const value: AppContextValue = {
    lang,
    setLang,
    theme,
    setTheme,
    autoTheme,
    setAutoTheme,
    animationsEnabled,
    setAnimationsEnabled,
    hapticsEnabled,
    setHapticsEnabled,
    showTileSubtitles,
    setShowTileSubtitles,
    tempUnit,
    setTempUnit,
    windUnit,
    setWindUnit,
    pressureUnit,
    setPressureUnit,
    weatherSource,
    setWeatherSource,
    sourceConfig,
    refreshSourceConfig,
    activeTab,
    setActiveTab,
    moreSubView,
    setMoreSubView,
    navigateToFeature,
    showSplash,
    setShowSplash,
    showOnboarding,
    completeOnboarding,
    cities,
    refreshCities,
    selectedCityId,
    customCoords,
    selectCity,
    requestGpsLocation,
    favoriteIds,
    toggleFavorite,
    weather,
    weatherLoading,
    weatherError,
    refreshWeather,
    isOnline,
    clientId,
    officialAlerts,
    mergedAlerts,
    unreadAlertsCount,
    refreshAlerts,
    markAlertsRead,
    notifications,
    unreadNotificationsCount,
    markNotificationsRead,
    markWeatherNotificationsRead,
    notifPrefs,
    setNotifPrefs,
    liveChatMessages,
    setLiveChatMessages,
    unreadChatCount,
    clearUnreadChat: () => setUnreadChatCount(0),
    rainPosts,
    setRainPosts,
    refreshRainPosts,
    adminToken,
    isAdminAuthenticated,
    setAdminSessionToken,
    logoutAdmin,
    lowPowerMode,
    setLowPowerMode,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
