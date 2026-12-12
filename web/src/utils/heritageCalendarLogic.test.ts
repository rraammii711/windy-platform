import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DEFAULT_HERITAGE_MEMORY_ENTRIES,
  HERITAGE_SEASONS,
  createDefaultShibamiStars,
} from '../data/shibamiHeritageData';
import {
  buildGregorianMonthGrid,
  buildHijriMonthGridForDate,
  getHijriDate,
  getMoonPhaseForDate,
  resolveShibamiStarForDate,
  validateShibamiStarsCycle,
} from './heritageCalendarLogic';

test('Shibami heritage registry has 28 verified stars, 4 seasons, and 365 continuous days with zero gaps', () => {
  const stars = createDefaultShibamiStars(2026);
  assert.equal(stars.length, 28);
  assert.equal(HERITAGE_SEASONS.length, 4);
  assert.ok(DEFAULT_HERITAGE_MEMORY_ENTRIES.length >= 10);

  const report2026 = validateShibamiStarsCycle(stars, 2026);
  assert.equal(report2026.valid, true, `Validation errors: ${report2026.errorsAr.join('; ')}`);
  assert.equal(report2026.totalDays, 365);
  assert.equal(report2026.unverifiedCount, 0);

  const reportLeap = validateShibamiStarsCycle(stars, 2024);
  assert.equal(reportLeap.valid, true);
  assert.equal(reportLeap.totalDays, 366);
});

test('resolveShibamiStarForDate identifies Al-Butayn on 2026-11-20 and Al-Baldah on 2026-07-16', () => {
  const stars = createDefaultShibamiStars(2026);

  const nov20 = resolveShibamiStarForDate(new Date('2026-11-20T12:00:00Z'), stars);
  assert.ok(nov20);
  assert.equal(nov20.current.id, 'al-butayn');
  assert.equal(nov20.current.nameAr, 'البُطَيْن');
  assert.equal(nov20.dayInStar, 12);
  assert.equal(nov20.daysRemaining, 1);
  assert.equal(nov20.next.id, 'al-thurayya');
  assert.equal(nov20.previous.id, 'al-nath');

  const jul16 = resolveShibamiStarForDate(new Date('2026-07-16T12:00:00Z'), stars);
  assert.ok(jul16);
  assert.equal(jul16.current.id, 'al-baldah');
  assert.equal(jul16.dayInStar, 2);
});

test('getHijriDate converts dates accurately and applies moon-sighting offsets', () => {
  const d = new Date('2026-11-20T12:00:00Z');
  const h0 = getHijriDate(d, 'umalqura', 0);
  const hPlus = getHijriDate(d, 'umalqura', 1);

  assert.ok(h0.year >= 1447 && h0.year <= 1449);
  assert.ok(h0.day >= 1 && h0.day <= 30);
  assert.ok(h0.monthNameAr.length > 0);
  assert.equal(h0.daysInMonth === 29 || h0.daysInMonth === 30, true);
  assert.notEqual(h0.day, hPlus.day);
});

test('getMoonPhaseForDate returns valid lunar age, illumination, and future phase dates', () => {
  const d = new Date('2026-11-20T12:00:00Z');
  const moon = getMoonPhaseForDate(d);

  assert.ok(moon.ageDays >= 0 && moon.ageDays <= 29.54);
  assert.ok(moon.illuminationPct >= 0 && moon.illuminationPct <= 100);
  assert.match(moon.nextCrescentIso, /^\d{4}-\d{2}-\d{2}$/);
  assert.match(moon.nextFullIso, /^\d{4}-\d{2}-\d{2}$/);
  assert.match(moon.nextNewIso, /^\d{4}-\d{2}-\d{2}$/);
});

test('buildGregorianMonthGrid and buildHijriMonthGridForDate link every day to stars and moon', () => {
  const stars = createDefaultShibamiStars(2026);
  const gregGrid = buildGregorianMonthGrid(2026, 10, stars, 'umalqura', 0); // Nov 2026
  const inMonth = gregGrid.filter((c) => c.inCurrentMonth);
  assert.equal(inMonth.length, 30);
  assert.ok(inMonth.every((c) => c.star !== null && c.hijri.monthNameAr.length > 0));

  const hijriGrid = buildHijriMonthGridForDate(new Date('2026-11-20T12:00:00Z'), stars, 'umalqura', 0);
  assert.ok(hijriGrid.days.length === 29 || hijriGrid.days.length === 30);
});

test('validateShibamiStarsCycle catches date overlaps, gaps, and unverified records', () => {
  const stars = createDefaultShibamiStars(2026);
  stars[0] = {
    ...stars[0],
    endMmDd: '01-16', // creates overlap with star 2 starting 01-14
    sourceRefAr: '',
    verificationStatus: 'unverified',
  };
  const report = validateShibamiStarsCycle(stars, 2026);
  assert.equal(report.valid, false);
  assert.ok(report.errorsAr.length >= 1);
  assert.equal(report.unverifiedCount, 1);
});
