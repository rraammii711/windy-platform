import test from 'node:test';
import assert from 'node:assert/strict';
import type {DataSourceConfig} from '../types/weather';
import {
  TIDE_ESTIMATE_META,
  buildWeatherCacheKey,
  finiteOrNull,
  formatUnavailableText,
  normalizeWeatherSource,
  resolveWeatherProviderPlan,
  roundOrNull,
} from './weatherSourcePolicy';

const baseConfig: DataSourceConfig = {
  primaryProvider: 'open-meteo',
  openWeatherConfigured: false,
  weatherApiConfigured: false,
  windyConfigured: false,
  mapboxConfigured: false,
  rainViewerEnabled: true,
  nasaGibsEnabled: true,
  ecmwfEnabled: true,
  noaaGfsEnabled: true,
  refreshIntervalMin: 15,
};

test('finiteOrNull and roundOrNull never coerce null or undefined to 0', () => {
  assert.equal(finiteOrNull(null), null);
  assert.equal(finiteOrNull(undefined), null);
  assert.equal(finiteOrNull(''), null);
  assert.equal(finiteOrNull(Number.NaN), null);
  assert.equal(finiteOrNull(0), 0);
  assert.equal(finiteOrNull('0'), 0);
  assert.equal(roundOrNull(null, 1), null);
  assert.equal(roundOrNull(28.46, 1), 28.5);
  assert.equal(roundOrNull(0, 1), 0);
  assert.equal(formatUnavailableText('ar'), 'غير متاح');
  assert.equal(formatUnavailableText('en'), 'Unavailable');
});

test('explicit source requests honor only that source and reject disabled or unconfigured providers', () => {
  const ecmwfPlan = resolveWeatherProviderPlan('ecmwf', baseConfig);
  assert.equal(ecmwfPlan.ok, true);
  assert.equal(ecmwfPlan.mode, 'explicit');
  assert.deepEqual(ecmwfPlan.orderedProviders, ['ecmwf']);

  const disabledEcmwf = resolveWeatherProviderPlan('ecmwf', {
    ...baseConfig,
    ecmwfEnabled: false,
  });
  assert.equal(disabledEcmwf.ok, false);
  assert.equal(disabledEcmwf.errorCode, 'source_disabled');
  assert.deepEqual(disabledEcmwf.orderedProviders, []);

  const unconfiguredOwm = resolveWeatherProviderPlan('openweather', baseConfig);
  assert.equal(unconfiguredOwm.ok, false);
  assert.equal(unconfiguredOwm.errorCode, 'source_unconfigured');

  const configuredWapi = resolveWeatherProviderPlan('weatherapi', {
    ...baseConfig,
    weatherApiConfigured: true,
  });
  assert.equal(configuredWapi.ok, true);
  assert.deepEqual(configuredWapi.orderedProviders, ['weatherapi']);
});

test('auto mode orders providers starting from DB primaryProvider and skips disabled/unconfigured entries', () => {
  const plan = resolveWeatherProviderPlan('auto', {
    ...baseConfig,
    primaryProvider: 'ecmwf',
    noaaGfsEnabled: false,
    openWeatherConfigured: true,
  });
  assert.equal(plan.ok, true);
  assert.equal(plan.mode, 'auto');
  assert.equal(plan.orderedProviders[0], 'ecmwf');
  assert.ok(!plan.orderedProviders.includes('noaa-gfs'));
  assert.ok(!plan.orderedProviders.includes('weatherapi'));
  assert.ok(plan.orderedProviders.includes('openweather'));
});

test('auto cache keys change whenever DB primaryProvider or flags change', () => {
  const city = {id: 'mukalla', lat: 14.54, lon: 49.12};
  const k1 = buildWeatherCacheKey(city, 'auto', baseConfig);
  const k2 = buildWeatherCacheKey(city, 'auto', {...baseConfig, primaryProvider: 'ecmwf'});
  const k3 = buildWeatherCacheKey(city, 'auto', {...baseConfig, noaaGfsEnabled: false});
  assert.notEqual(k1, k2);
  assert.notEqual(k1, k3);
  assert.equal(normalizeWeatherSource('invalid'), 'auto');
  assert.equal(TIDE_ESTIMATE_META.tidesEstimated, true);
});
