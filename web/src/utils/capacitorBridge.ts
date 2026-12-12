import {Capacitor} from '@capacitor/core';
import {Geolocation} from '@capacitor/geolocation';

export const DEFAULT_NATIVE_API_BASE_URL =
  'https://remix-sama-hadramout-8795.ai.studio';

let fetchBridgeInstalled = false;

export function isCapacitorNative(): boolean {
  try {
    return typeof window !== 'undefined' && Capacitor.isNativePlatform();
  } catch {
    return false;
  }
}

export function getApiBaseUrl(): string {
  if (!isCapacitorNative()) return '';
  try {
    const customOverride = window.localStorage.getItem('sama_api_base_url')?.trim();
    if (customOverride) {
      return customOverride.replace(/\/+$/, '');
    }
  } catch {
    // ignore storage errors
  }

  const envUrl =
    typeof import.meta !== 'undefined' &&
    typeof import.meta.env?.VITE_API_BASE_URL === 'string'
      ? import.meta.env.VITE_API_BASE_URL.trim()
      : '';

  if (envUrl) {
    return envUrl.replace(/\/+$/, '');
  }

  return DEFAULT_NATIVE_API_BASE_URL;
}

export function resolveBackendUrl(urlOrPath: string): string {
  if (!urlOrPath || !isCapacitorNative()) return urlOrPath;
  if (urlOrPath.startsWith('/api/') || urlOrPath.startsWith('/uploads/')) {
    return `${getApiBaseUrl()}${urlOrPath}`;
  }
  return urlOrPath;
}

export function resolveWebSocketUrl(path = '/ws'): string {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  if (!isCapacitorNative()) {
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    return `${proto}//${window.location.host}${normalizedPath}`;
  }

  const base = getApiBaseUrl();
  const wsBase = base.replace(/^https:\/\//i, 'wss://').replace(/^http:\/\//i, 'ws://');
  return `${wsBase}${normalizedPath}`;
}

export function initCapacitorFetchBridge(): void {
  if (fetchBridgeInstalled || typeof window === 'undefined' || !isCapacitorNative()) {
    return;
  }
  fetchBridgeInstalled = true;

  const originalFetch = window.fetch.bind(window);
  window.fetch = (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    if (typeof input === 'string') {
      return originalFetch(resolveBackendUrl(input), init);
    }
    if (input instanceof URL) {
      const nextHref = resolveBackendUrl(`${input.pathname}${input.search}`);
      return originalFetch(nextHref === `${input.pathname}${input.search}` ? input : nextHref, init);
    }
    if (typeof Request !== 'undefined' && input instanceof Request) {
      try {
        const parsed = new URL(input.url);
        if (
          parsed.origin === window.location.origin &&
          (parsed.pathname.startsWith('/api/') || parsed.pathname.startsWith('/uploads/'))
        ) {
          const rewritten = resolveBackendUrl(`${parsed.pathname}${parsed.search}`);
          return originalFetch(new Request(rewritten, input), init);
        }
      } catch {
        // pass through untouched
      }
    }
    return originalFetch(input, init);
  };
}

export async function getDeviceCoordinates(
  timeoutMs = 7000,
): Promise<{lat: number; lon: number} | null> {
  if (isCapacitorNative()) {
    try {
      const perms = await Geolocation.checkPermissions();
      if (perms.location !== 'granted' && perms.coarseLocation !== 'granted') {
        await Geolocation.requestPermissions();
      }
      const pos = await Geolocation.getCurrentPosition({
        enableHighAccuracy: true,
        timeout: timeoutMs,
      });
      return {
        lat: pos.coords.latitude,
        lon: pos.coords.longitude,
      };
    } catch {
      // Fallback to WebView geolocation below
    }
  }

  return new Promise((resolve) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      resolve(null);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) =>
        resolve({
          lat: pos.coords.latitude,
          lon: pos.coords.longitude,
        }),
      () => resolve(null),
      {timeout: timeoutMs, enableHighAccuracy: true},
    );
  });
}
