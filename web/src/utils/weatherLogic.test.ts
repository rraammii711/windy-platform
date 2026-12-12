import test from 'node:test';
import assert from 'node:assert/strict';
import {
  classifyAqi,
  classifyWmoCode,
  convertPressure,
  convertTemp,
  convertWind,
  deriveTelemetryAlerts,
  evaluateMarineSafety,
  getWindCompass,
} from './weatherLogic';
import type {CurrentWeather} from '../types/weather';

test('convertTemp converts Celsius to Fahrenheit accurately', () => {
  assert.equal(convertTemp(30, 'C'), 30);
  assert.equal(convertTemp(30, 'F'), 86);
  assert.equal(convertTemp(0, 'F'), 32);
});

test('convertWind converts km/h to m/s, knots, and mph', () => {
  assert.equal(convertWind(36, 'ms'), 10);
  assert.equal(convertWind(37, 'knots'), 20);
  assert.equal(convertWind(100, 'mph'), 62);
});

test('convertPressure converts hPa to inHg and mmHg', () => {
  assert.equal(convertPressure(1013, 'hPa'), 1013);
  assert.equal(convertPressure(1013, 'inHg'), 29.91);
  assert.equal(convertPressure(1013, 'mmHg'), 760);
});

test('getWindCompass returns Arabic and English cardinal directions', () => {
  assert.equal(getWindCompass(0, 'ar'), 'شمال');
  assert.equal(getWindCompass(90, 'en'), 'E');
  assert.equal(getWindCompass(225, 'ar'), 'جنوب غرب');
});

test('classifyWmoCode maps WMO codes to categories and bilingual labels', () => {
  assert.equal(classifyWmoCode(0).category, 'clear');
  assert.equal(classifyWmoCode(63).category, 'rain');
  assert.equal(classifyWmoCode(95).category, 'thunderstorm');
  assert.equal(classifyWmoCode(45).labelEn, 'Fog & Mist');
});

test('evaluateMarineSafety classifies calm, caution, and rough sea conditions', () => {
  assert.equal(evaluateMarineSafety(0.6, 12, 0.5).status, 'safe');
  assert.equal(evaluateMarineSafety(1.5, 25, 1.4).status, 'caution');
  assert.equal(evaluateMarineSafety(2.6, 42, 2.5).status, 'danger');
});

test('classifyAqi classifies US AQI brackets accurately', () => {
  assert.equal(classifyAqi(28, 'en').level, 'good');
  assert.equal(classifyAqi(75, 'ar').level, 'moderate');
  assert.equal(classifyAqi(130, 'en').level, 'sensitive');
  assert.equal(classifyAqi(180, 'ar').level, 'unhealthy');
});

test('deriveTelemetryAlerts generates thunderstorm, flood, wind, and UV alerts when thresholds crossed', () => {
  const extremeCurrent: CurrentWeather = {
    tempC: 42,
    feelsLikeC: 45,
    highC: 43,
    lowC: 30,
    humidity: 40,
    windSpeedKmh: 45,
    windDirectionDeg: 180,
    windGustsKmh: 62,
    pressureHpa: 1004,
    visibilityKm: 1.5,
    cloudCover: 90,
    uvIndex: 10.5,
    dewPointC: 22,
    precipProbability: 85,
    precipMm: 18,
    weatherCode: 95,
    isDay: true,
    sunrise: '2026-11-19T05:45:00',
    sunset: '2026-11-19T17:25:00',
    aqi: 45,
    pm25: 10,
    pm10: 25,
  };

  const alerts = deriveTelemetryAlerts(
    extremeCurrent,
    'ساحل حضرموت',
    'Hadramout Coast',
    '2026-11-19T12:00:00.000Z',
  );
  const categories = alerts.map((a) => a.category);
  assert.ok(categories.includes('thunderstorm'));
  assert.ok(categories.includes('flood'));
  assert.ok(categories.includes('high_wind'));
  assert.ok(categories.includes('heatwave'));
  assert.ok(categories.includes('fog'));
  assert.ok(categories.includes('uv_extreme'));
});

test('null conversions and classifiers return null or unavailable without fabricating defaults', () => {
  assert.equal(convertTemp(null, 'F'), null);
  assert.equal(convertTemp(undefined, 'C'), null);
  assert.equal(convertWind(null, 'knots'), null);
  assert.equal(convertPressure(null, 'inHg'), null);

  assert.equal(classifyAqi(null, 'ar').level, 'unavailable');
  assert.equal(classifyAqi(null, 'en').label, 'Unavailable');
  assert.equal(evaluateMarineSafety(null, null, null).status, 'unavailable');

  const emptyCurrent: CurrentWeather = {
    tempC: null,
    feelsLikeC: null,
    highC: null,
    lowC: null,
    humidity: null,
    windSpeedKmh: null,
    windDirectionDeg: null,
    windGustsKmh: null,
    pressureHpa: null,
    visibilityKm: null,
    cloudCover: null,
    uvIndex: null,
    dewPointC: null,
    precipProbability: null,
    precipMm: null,
    weatherCode: null,
    isDay: true,
    sunrise: '',
    sunset: '',
    aqi: null,
    pm25: null,
    pm10: null,
  };
  assert.deepEqual(deriveTelemetryAlerts(emptyCurrent, 'المكلا', 'Al-Mukalla', '2026-11-19T12:00:00.000Z'), []);
});

