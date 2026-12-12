import type {SmartNotification, WeatherAlert} from '../types/weather';

const MAX_STORED_SEEN_IDS = 200;

export function mergeUniqueAlerts(
  weatherAlerts: WeatherAlert[],
  officialAlerts: WeatherAlert[],
): WeatherAlert[] {
  const merged: WeatherAlert[] = [];
  const seen = new Set<string>();
  for (const alert of [...weatherAlerts, ...officialAlerts]) {
    if (!alert?.id || seen.has(alert.id)) continue;
    seen.add(alert.id);
    merged.push(alert);
  }
  return merged;
}

export function getUnreadAlerts(
  alerts: WeatherAlert[],
  seenAlertIds: string[],
): WeatherAlert[] {
  if (!alerts.length) return [];
  const seenSet = new Set(seenAlertIds);
  return alerts.filter((alert) => !seenSet.has(alert.id));
}

export function countUnreadAlerts(
  alerts: WeatherAlert[],
  seenAlertIds: string[],
): number {
  return getUnreadAlerts(alerts, seenAlertIds).length;
}

export function mergeSeenIds(existingIds: string[], newlyReadIds: string[]): string[] {
  const merged = new Set<string>();
  for (const id of existingIds) {
    if (typeof id === 'string' && id.trim()) merged.add(id);
  }
  for (const id of newlyReadIds) {
    if (typeof id === 'string' && id.trim()) merged.add(id);
  }
  const list = Array.from(merged);
  if (list.length <= MAX_STORED_SEEN_IDS) return list;
  return list.slice(list.length - MAX_STORED_SEEN_IDS);
}

export function isWeatherAlertNotification(notification: SmartNotification): boolean {
  return notification.type !== 'developer_reply';
}

export function filterUnreadNotifications(
  notifications: SmartNotification[],
  seenNotificationIds: string[],
): SmartNotification[] {
  if (!notifications.length) return [];
  const seenSet = new Set(seenNotificationIds);
  return notifications.filter((item) => !item.read && !seenSet.has(item.id));
}
