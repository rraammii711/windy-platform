export type Language = 'ar' | 'en';
export type ThemeMode = 'light' | 'dark';
export type TempUnit = 'C' | 'F';
export type WindUnit = 'kmh' | 'ms' | 'knots' | 'mph';
export type PressureUnit = 'hPa' | 'inHg' | 'mmHg';

export type WeatherCategory =
  | 'clear'
  | 'partly-cloudy'
  | 'cloudy'
  | 'fog'
  | 'drizzle'
  | 'rain'
  | 'thunderstorm';

export interface City {
  id: string;
  nameAr: string;
  nameEn: string;
  regionAr: string;
  regionEn: string;
  countryAr: string;
  countryEn: string;
  lat: number;
  lon: number;
  isCoastal: boolean;
  isHadramout: boolean;
  isYemen: boolean;
  elevation?: number;
}

export type DataOrigin = 'live' | 'cache' | 'stale_cache' | 'unavailable';

export interface CurrentWeather {
  tempC: number | null;
  feelsLikeC: number | null;
  highC: number | null;
  lowC: number | null;
  humidity: number | null;
  windSpeedKmh: number | null;
  windDirectionDeg: number | null;
  windGustsKmh: number | null;
  pressureHpa: number | null;
  visibilityKm: number | null;
  cloudCover: number | null;
  uvIndex: number | null;
  dewPointC: number | null;
  precipProbability: number | null;
  precipMm: number | null;
  weatherCode: number | null;
  isDay: boolean;
  sunrise: string;
  sunset: string;
  aqi: number | null;
  pm25: number | null;
  pm10: number | null;
}

export interface HourlyPoint {
  time: string;
  tempC: number | null;
  precipProbability: number | null;
  precipMm: number | null;
  windSpeedKmh: number | null;
  windDirectionDeg: number | null;
  weatherCode: number | null;
  isDay: boolean;
  humidity: number | null;
  uvIndex: number | null;
}

export interface DailyPoint {
  date: string;
  highC: number | null;
  lowC: number | null;
  precipProbability: number | null;
  precipSumMm: number | null;
  windSpeedMaxKmh: number | null;
  weatherCode: number | null;
  uvIndexMax: number | null;
  sunrise: string;
  sunset: string;
}

export interface LongTermWeek {
  weekIndex: number;
  labelAr: string;
  labelEn: string;
  avgHighC: number | null;
  avgLowC: number | null;
  precipTrendAr: string;
  precipTrendEn: string;
  summaryAr: string;
  summaryEn: string;
}

export interface MarineData {
  coastNameAr: string;
  coastNameEn: string;
  isProxyCoast: boolean;
  available: boolean;
  waveHeightM: number | null;
  waveDirectionDeg: number | null;
  wavePeriodS: number | null;
  swellHeightM: number | null;
  seaSurfaceTempC: number | null;
  marineWindKmh: number | null;
  seaStateAr: string;
  seaStateEn: string;
  fishingStatus: 'safe' | 'caution' | 'danger' | 'unavailable';
  fishingAdviceAr: string;
  fishingAdviceEn: string;
  tidesEstimated: boolean;
  tidesNoteAr: string;
  tidesNoteEn: string;
  tides: Array<{
    type: 'high' | 'low';
    time: string;
    heightM: number;
  }>;
  dailyMarine: Array<{
    date: string;
    waveHeightMaxM: number | null;
    windMaxKmh: number | null;
    seaTempC: number | null;
    status: 'safe' | 'caution' | 'danger' | 'unavailable';
  }>;
}

export type AlertSeverity = 'advisory' | 'watch' | 'warning' | 'emergency';
export type AlertCategory =
  | 'heavy_rain'
  | 'thunderstorm'
  | 'high_wind'
  | 'heatwave'
  | 'cold_wave'
  | 'fog'
  | 'flood'
  | 'dust'
  | 'uv_extreme'
  | 'marine';

export interface WeatherAlert {
  id: string;
  titleAr: string;
  titleEn: string;
  descriptionAr: string;
  descriptionEn: string;
  regionAr: string;
  regionEn: string;
  severity: AlertSeverity;
  category: AlertCategory;
  sourceAr: string;
  sourceEn: string;
  startsAt: string;
  endsAt: string;
  isOfficial?: boolean;
}

export interface WeatherBundle {
  city: City;
  current: CurrentWeather;
  hourly: HourlyPoint[];
  daily: DailyPoint[];
  longTerm: LongTermWeek[];
  marine: MarineData;
  alerts: WeatherAlert[];
  source: string;
  cached: boolean;
  dataOrigin?: DataOrigin;
  requestedSource?: WeatherSourceId;
  sourceIdUsed?: Exclude<WeatherSourceId, 'auto'> | null;
  fallbackUsed?: boolean;
  fallbackReasonAr?: string;
  fallbackReasonEn?: string;
  updatedAt: string;
}

export interface WeatherReport {
  id: string;
  type: 'daily_summary' | 'hadramout_bulletin' | 'rainfall' | 'temperature' | 'wind_storm';
  titleAr: string;
  titleEn: string;
  summaryAr: string;
  summaryEn: string;
  regionAr: string;
  regionEn: string;
  metrics: {
    highC?: number;
    lowC?: number;
    rainMm?: number;
    windKmh?: number;
    comparisonDeltaC?: number;
  };
  publishedAt: string;
  author: string;
}

export type ChatCategory = 'general' | 'suggestion' | 'bug' | 'weather_error';
export type MessageStatus = 'sent' | 'delivered' | 'read';

export interface ChatMessage {
  id: string;
  conversationId: string;
  sender: 'user' | 'developer';
  text: string;
  category: ChatCategory;
  attachmentUrl?: string | null;
  status: MessageStatus;
  createdAt: string;
}

export interface ConversationSummary {
  id: string;
  userName: string;
  cityName: string;
  lastMessage: string;
  lastCategory: ChatCategory;
  unreadCount: number;
  updatedAt: string;
}

export interface RainPost {
  id: string;
  clientId?: string;
  authorName: string;
  cityName: string;
  caption: string;
  mediaType: 'image' | 'video';
  mediaUrl: string;
  likesCount: number;
  createdAt: string;
}

export interface SmartNotification {
  id: string;
  type: 'morning' | 'temperature' | 'rain' | 'storm_flood' | 'sudden_change' | 'favorite_city' | 'developer_reply' | 'broadcast';
  titleAr: string;
  titleEn: string;
  bodyAr: string;
  bodyEn: string;
  cityId?: string;
  read: boolean;
  createdAt: string;
}

export interface NotificationPreferences {
  morningSummary: boolean;
  dailyTemperature: boolean;
  preRainAlert: boolean;
  stormAndFlood: boolean;
  suddenChanges: boolean;
  favoriteCities: boolean;
  browserPushEnabled: boolean;
}

export type WeatherSourceId =
  | 'auto'
  | 'open-meteo'
  | 'ecmwf'
  | 'noaa-gfs'
  | 'icon'
  | 'openweather'
  | 'weatherapi';

export interface DataSourceConfig {
  primaryProvider: WeatherSourceId;
  openWeatherConfigured: boolean;
  weatherApiConfigured: boolean;
  windyConfigured: boolean;
  mapboxConfigured: boolean;
  rainViewerEnabled: boolean;
  nasaGibsEnabled: boolean;
  ecmwfEnabled: boolean;
  noaaGfsEnabled: boolean;
  refreshIntervalMin: number;
}

export interface PageContentConfig {
  aboutAr: string;
  aboutEn: string;
  privacyAr: string;
  privacyEn: string;
  termsAr: string;
  termsEn: string;
}

export interface AdminOverview {
  totalUsers: number;
  totalWeatherQueries: number;
  openConversations: number;
  unreadUserMessages: number;
  activeAlertsCount: number;
  managedCitiesCount: number;
  reportsCount: number;
  errorLogs: Array<{
    id: string;
    endpoint: string;
    message: string;
    createdAt: string;
  }>;
  dataSources: DataSourceConfig;
  pageContent: PageContentConfig;
}

// --- Heritage Calendar & Shibami Stars Standalone Module ---

export type HeritageSeasonId = 'winter' | 'spring' | 'summer' | 'autumn';
export type HeritageVerificationStatus = 'verified' | 'unverified';
export type HijriMethod = 'umalqura' | 'civil';

export type HeritageSubView =
  | 'dashboard'
  | 'wheel'
  | 'calendar'
  | 'stars'
  | 'star_detail'
  | 'annual_year'
  | 'seasons'
  | 'moon'
  | 'memory'
  | 'alerts'
  | 'admin';

export type HeritageMemoryCategory =
  | 'star_names'
  | 'proverbs'
  | 'rain_seasons'
  | 'ancient_farming'
  | 'date_palms'
  | 'wadis'
  | 'earth_seasons'
  | 'folk_stories'
  | 'timekeeping'
  | 'ancestral_signs';

export interface ShibamiStar {
  id: string;
  orderIndex: number; // 1..28
  nameAr: string;
  nameEn: string;
  symbol: string;
  startMmDd: string; // e.g. '11-09'
  endMmDd: string; // e.g. '11-21'
  durationDays: number;
  seasonId: HeritageSeasonId;
  seasonAr: string;
  seasonEn: string;
  prevStarId: string;
  nextStarId: string;
  climateSummaryAr: string;
  climateSummaryEn: string;
  tempProfileAr: string;
  windProfileAr: string;
  rainProfileAr: string;
  humidityProfileAr: string;
  natureAndWadiAr: string;
  avgHighC: number;
  avgLowC: number;
  agricultureAr: string;
  plantingAr: string;
  irrigationAr: string;
  harvestAr: string;
  palmCareAr: string;
  cropRecommendationsAr: string;
  proverbs: Array<{textAr: string; meaningAr: string; sourceAr: string}>;
  folkLoreAr: string;
  ancestorsMemoryAr: string;
  sourceRefAr: string;
  verificationStatus: HeritageVerificationStatus;
  calendarYear: number;
  versionTag: string;
  updatedAt: string;
}

export interface HeritageSeasonInfo {
  id: HeritageSeasonId;
  nameAr: string;
  nameEn: string;
  subtitleAr: string;
  descriptionAr: string;
  climateCharacteristicsAr: string;
  traditionalFarmingAr: string;
  modernGuidanceAr: string;
  plantingScheduleAr: string;
  irrigationScheduleAr: string;
  harvestScheduleAr: string;
  palmSeasonAr: string;
  proverbAr: string;
  starOrderRange: [number, number];
}

export interface HeritageMemoryEntry {
  id: string;
  category: HeritageMemoryCategory;
  titleAr: string;
  bodyAr: string;
  relatedStarId?: string;
  relatedSeasonId?: HeritageSeasonId;
  sourceAr: string;
  verificationStatus: HeritageVerificationStatus;
}

export interface HeritageCalendarVersion {
  id: string;
  versionTag: string;
  calendarYear: number;
  noteAr: string;
  publishedBy: string;
  status: 'approved' | 'archived';
  createdAt: string;
}

export interface HeritageAlertPreferences {
  starEntry: boolean;
  starApproaching: boolean;
  starExit: boolean;
  seasonStart: boolean;
  lunarEvents: boolean;
  crescentMoon: boolean;
  fullMoon: boolean;
  farmingSeason: boolean;
  seasonalRain: boolean;
  farmingReminder: boolean;
}

export interface HijriDateInfo {
  day: number;
  month: number;
  year: number;
  monthNameAr: string;
  monthNameEn: string;
  weekdayAr: string;
  weekdayEn: string;
  formattedAr: string;
  formattedEn: string;
  method: HijriMethod;
  sightingOffsetDays: number;
  daysInMonth: number;
  daysRemainingInMonth: number;
}

export type MoonPhaseId =
  | 'new_moon'
  | 'waxing_crescent'
  | 'first_quarter'
  | 'waxing_gibbous'
  | 'full_moon'
  | 'waning_gibbous'
  | 'last_quarter'
  | 'waning_crescent';

export interface MoonPhaseInfo {
  phaseId: MoonPhaseId;
  nameAr: string;
  nameEn: string;
  ageDays: number;
  illuminationPct: number;
  lunarAngleDeg: number;
  nextCrescentIso: string;
  nextFullIso: string;
  nextNewIso: string;
}

export interface StarValidationReport {
  valid: boolean;
  errorsAr: string[];
  warningsAr: string[];
  totalDays: number;
  unverifiedCount: number;
}

export interface HeritageCalendarBundle {
  year: number;
  activeVersion: HeritageCalendarVersion | null;
  stars: ShibamiStar[];
  seasons: HeritageSeasonInfo[];
  memoryEntries: HeritageMemoryEntry[];
  validation: StarValidationReport;
  updatedAt: string;
}
