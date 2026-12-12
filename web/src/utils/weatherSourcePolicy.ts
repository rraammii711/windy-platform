import type {City, DataSourceConfig, Language, WeatherSourceId} from '../types/weather';

export type ConcreteWeatherSourceId = Exclude<WeatherSourceId, 'auto'>;

export const VALID_WEATHER_SOURCES: readonly WeatherSourceId[] = [
  'auto',
  'open-meteo',
  'ecmwf',
  'noaa-gfs',
  'icon',
  'openweather',
  'weatherapi',
];

export const TIDE_ESTIMATE_META = {
  tidesEstimated: true as const,
  tidesNoteAr:
    'أوقات وارتفاعات المد والجزر تقدير فلكي تقريبي، ولا تتوفر محطة رصد بحرية حية لهذا الساحل.',
  tidesNoteEn:
    'Tide times and heights are approximate astronomical estimates; no live coastal tide gauge is connected.',
};

export function finiteOrNull(value: unknown): number | null {
  if (value === null || value === undefined || value === '' || typeof value === 'boolean') {
    return null;
  }
  const num = Number(value);
  return Number.isFinite(num) ? num : null;
}

export function roundOrNull(value: unknown, decimals = 0): number | null {
  const num = finiteOrNull(value);
  if (num === null) return null;
  if (decimals <= 0) return Math.round(num);
  return Number(num.toFixed(decimals));
}

export function formatUnavailableText(lang: Language): string {
  return lang === 'ar' ? 'غير متاح' : 'Unavailable';
}

export function normalizeWeatherSource(raw: unknown): WeatherSourceId {
  if (typeof raw !== 'string') return 'auto';
  const trimmed = raw.trim() as WeatherSourceId;
  return VALID_WEATHER_SOURCES.includes(trimmed) ? trimmed : 'auto';
}

export interface SourceAvailabilityResult {
  enabled: boolean;
  reasonCode?: 'source_disabled' | 'source_unconfigured';
  reasonAr?: string;
  reasonEn?: string;
}

export function isConcreteSourceEnabled(
  sourceId: ConcreteWeatherSourceId,
  cfg: DataSourceConfig,
): SourceAvailabilityResult {
  if (sourceId === 'ecmwf' && !cfg.ecmwfEnabled) {
    return {
      enabled: false,
      reasonCode: 'source_disabled',
      reasonAr: 'مصدر ECMWF معطّل حالياً في إعدادات مصادر البيانات.',
      reasonEn: 'ECMWF data source is currently disabled in server settings.',
    };
  }
  if (sourceId === 'noaa-gfs' && !cfg.noaaGfsEnabled) {
    return {
      enabled: false,
      reasonCode: 'source_disabled',
      reasonAr: 'مصدر NOAA GFS معطّل حالياً في إعدادات مصادر البيانات.',
      reasonEn: 'NOAA GFS data source is currently disabled in server settings.',
    };
  }
  if (sourceId === 'openweather' && !cfg.openWeatherConfigured) {
    return {
      enabled: false,
      reasonCode: 'source_unconfigured',
      reasonAr: 'مفتاح OpenWeather API غير مهيأ على الخادم.',
      reasonEn: 'OpenWeather API key is not configured on the server.',
    };
  }
  if (sourceId === 'weatherapi' && !cfg.weatherApiConfigured) {
    return {
      enabled: false,
      reasonCode: 'source_unconfigured',
      reasonAr: 'مفتاح WeatherAPI غير مهيأ على الخادم.',
      reasonEn: 'WeatherAPI key is not configured on the server.',
    };
  }
  return {enabled: true};
}

export interface WeatherProviderPlan {
  ok: boolean;
  mode: 'explicit' | 'auto';
  requestedSource: WeatherSourceId;
  orderedProviders: ConcreteWeatherSourceId[];
  errorCode?: 'source_disabled' | 'source_unconfigured';
  errorAr?: string;
  errorEn?: string;
}

const DEFAULT_FALLBACK_CHAIN: readonly ConcreteWeatherSourceId[] = [
  'open-meteo',
  'ecmwf',
  'noaa-gfs',
  'icon',
  'openweather',
  'weatherapi',
];

export function resolveWeatherProviderPlan(
  requestedRaw: WeatherSourceId | string | undefined,
  cfg: DataSourceConfig,
): WeatherProviderPlan {
  const requestedSource = normalizeWeatherSource(requestedRaw);

  if (requestedSource !== 'auto') {
    const check = isConcreteSourceEnabled(requestedSource, cfg);
    if (!check.enabled) {
      return {
        ok: false,
        mode: 'explicit',
        requestedSource,
        orderedProviders: [],
        errorCode: check.reasonCode,
        errorAr: check.reasonAr,
        errorEn: check.reasonEn,
      };
    }
    return {
      ok: true,
      mode: 'explicit',
      requestedSource,
      orderedProviders: [requestedSource],
    };
  }

  const primaryNorm = normalizeWeatherSource(cfg.primaryProvider);
  const candidates: ConcreteWeatherSourceId[] = [];
  if (primaryNorm !== 'auto') {
    candidates.push(primaryNorm);
  }
  for (const fallbackId of DEFAULT_FALLBACK_CHAIN) {
    if (!candidates.includes(fallbackId)) {
      candidates.push(fallbackId);
    }
  }

  const orderedProviders = candidates.filter(
    (id) => isConcreteSourceEnabled(id, cfg).enabled,
  );

  return {
    ok: orderedProviders.length > 0,
    mode: 'auto',
    requestedSource: 'auto',
    orderedProviders,
  };
}

export function getDataSourceConfigSignature(cfg: DataSourceConfig): string {
  return [
    normalizeWeatherSource(cfg.primaryProvider),
    `e${cfg.ecmwfEnabled ? 1 : 0}`,
    `g${cfg.noaaGfsEnabled ? 1 : 0}`,
    `rv${cfg.rainViewerEnabled ? 1 : 0}`,
    `ng${cfg.nasaGibsEnabled ? 1 : 0}`,
    `ow${cfg.openWeatherConfigured ? 1 : 0}`,
    `wa${cfg.weatherApiConfigured ? 1 : 0}`,
  ].join('|');
}

export function buildWeatherCacheKey(
  city: Pick<City, 'id' | 'lat' | 'lon'>,
  requestedSource: WeatherSourceId,
  cfg: DataSourceConfig,
): string {
  const norm = normalizeWeatherSource(requestedSource);
  const scope = norm === 'auto' ? `auto[${getDataSourceConfigSignature(cfg)}]` : norm;
  return `${scope}:${city.id}:${city.lat.toFixed(3)},${city.lon.toFixed(3)}`;
}

export function getWeatherSourceDisplayLabel(
  sourceId: ConcreteWeatherSourceId,
  lang: Language = 'en',
): string {
  switch (sourceId) {
    case 'open-meteo':
      return lang === 'ar' ? 'Open-Meteo مباشر' : 'Open-Meteo Live';
    case 'ecmwf':
      return 'ECMWF IFS 0.25°';
    case 'noaa-gfs':
      return 'NOAA GFS Global';
    case 'icon':
      return 'DWD ICON Seamless';
    case 'openweather':
      return 'OpenWeatherMap';
    case 'weatherapi':
      return 'WeatherAPI';
  }
}
