import test from 'node:test';
import assert from 'node:assert/strict';
import type {SmartNotification, WeatherAlert} from '../types/weather';
import {
  countUnreadAlerts,
  filterUnreadNotifications,
  getUnreadAlerts,
  isWeatherAlertNotification,
  mergeSeenIds,
  mergeUniqueAlerts,
} from './alertReadState';

const makeAlert = (id: string): WeatherAlert => ({
  id,
  titleAr: `تنبيه ${id}`,
  titleEn: `Alert ${id}`,
  descriptionAr: 'وصف التنبيه',
  descriptionEn: 'Alert description',
  regionAr: 'حضرموت',
  regionEn: 'Hadramout',
  severity: 'advisory',
  category: 'marine',
  sourceAr: 'الأرصاد',
  sourceEn: 'Met',
  startsAt: '2026-11-23T00:00:00.000Z',
  endsAt: '2026-11-24T00:00:00.000Z',
});

const makeNotification = (
  id: string,
  type: SmartNotification['type'],
  read = false,
): SmartNotification => ({
  id,
  type,
  titleAr: `إشعار ${id}`,
  titleEn: `Notif ${id}`,
  bodyAr: 'نص الإشعار',
  bodyEn: 'Notification body',
  read,
  createdAt: '2026-11-23T00:00:00.000Z',
});

test('mergeUniqueAlerts deduplicates weather and official alerts by id', () => {
  const weatherAlerts = [makeAlert('a1'), makeAlert('a2')];
  const officialAlerts = [makeAlert('a2'), makeAlert('a3')];
  const merged = mergeUniqueAlerts(weatherAlerts, officialAlerts);
  assert.deepEqual(
    merged.map((a) => a.id),
    ['a1', 'a2', 'a3'],
  );
});

test('countUnreadAlerts excludes seen alert IDs and counts newly arriving alerts', () => {
  const alerts = [makeAlert('alert-arabian-sea-swell'), makeAlert('alert-wadi-uv-midday')];
  assert.equal(countUnreadAlerts(alerts, []), 2);

  const seen = mergeSeenIds([], alerts.map((a) => a.id));
  assert.equal(countUnreadAlerts(alerts, seen), 0);
  assert.deepEqual(getUnreadAlerts(alerts, seen), []);

  const withNewAlert = [...alerts, makeAlert('alert-new-cyclone')];
  assert.equal(countUnreadAlerts(withNewAlert, seen), 1);
  assert.deepEqual(
    getUnreadAlerts(withNewAlert, seen).map((a) => a.id),
    ['alert-new-cyclone'],
  );
});

test('filterUnreadNotifications excludes server-read and locally-seen notifications', () => {
  const notifications = [
    makeNotification('n1', 'morning', false),
    makeNotification('n2', 'storm_flood', false),
    makeNotification('n3', 'developer_reply', false),
    makeNotification('n4', 'broadcast', true),
  ];

  assert.equal(filterUnreadNotifications(notifications, []).length, 3);
  assert.equal(filterUnreadNotifications(notifications, ['n1', 'n2']).length, 1);
  assert.equal(filterUnreadNotifications(notifications, ['n1', 'n2'])[0].id, 'n3');
});

test('isWeatherAlertNotification distinguishes weather/broadcast notices from developer replies', () => {
  assert.equal(isWeatherAlertNotification(makeNotification('n1', 'storm_flood')), true);
  assert.equal(isWeatherAlertNotification(makeNotification('n2', 'morning')), true);
  assert.equal(isWeatherAlertNotification(makeNotification('n3', 'broadcast')), true);
  assert.equal(isWeatherAlertNotification(makeNotification('n4', 'developer_reply')), false);
});
