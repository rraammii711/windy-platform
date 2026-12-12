import {useCallback, useEffect, useState} from 'react';
import {isCapacitorNative} from '../utils/capacitorBridge';

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{outcome: 'accepted' | 'dismissed'; platform: string}>;
}

// Capture beforeinstallprompt globally on module load so early browser events are never missed
let sharedDeferredPrompt: BeforeInstallPromptEvent | null = null;
let sharedInstalled = false;
const subscribers = new Set<() => void>();

function notifySubscribers() {
  subscribers.forEach((cb) => cb());
}

function checkStandaloneMode(): boolean {
  if (typeof window === 'undefined') return false;
  if (isCapacitorNative()) return true;
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    window.matchMedia('(display-mode: window-controls-overlay)').matches ||
    (window.navigator as unknown as {standalone?: boolean}).standalone === true
  );
}

if (typeof window !== 'undefined') {
  sharedInstalled = checkStandaloneMode();

  window.addEventListener('beforeinstallprompt', (e: Event) => {
    e.preventDefault();
    sharedDeferredPrompt = e as BeforeInstallPromptEvent;
    notifySubscribers();
  });

  window.addEventListener('appinstalled', () => {
    sharedInstalled = true;
    sharedDeferredPrompt = null;
    notifySubscribers();
  });
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(
    () => sharedDeferredPrompt,
  );
  const [isInstalled, setIsInstalled] = useState<boolean>(() => sharedInstalled || checkStandaloneMode());
  const [isIOS, setIsIOS] = useState(false);
  const [isAndroid, setIsAndroid] = useState(false);
  const [installing, setInstalling] = useState(false);

  useEffect(() => {
    const syncState = () => {
      setDeferredPrompt(sharedDeferredPrompt);
      setIsInstalled(sharedInstalled || checkStandaloneMode());
    };

    subscribers.add(syncState);
    syncState();

    const ua = window.navigator.userAgent.toLowerCase();
    const iosMatch =
      /iphone|ipad|ipod/.test(ua) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    setIsIOS(iosMatch);
    setIsAndroid(/android/.test(ua));

    const mediaQuery = window.matchMedia('(display-mode: standalone)');
    const onDisplayModeChange = () => syncState();
    mediaQuery.addEventListener?.('change', onDisplayModeChange);

    return () => {
      subscribers.delete(syncState);
      mediaQuery.removeEventListener?.('change', onDisplayModeChange);
    };
  }, []);

  const install = useCallback(async () => {
    const targetPrompt = sharedDeferredPrompt ?? deferredPrompt;
    if (!targetPrompt) return false;
    setInstalling(true);
    try {
      await targetPrompt.prompt();
      const {outcome} = await targetPrompt.userChoice;
      if (outcome === 'accepted') {
        sharedInstalled = true;
        sharedDeferredPrompt = null;
        notifySubscribers();
        return true;
      }
      return false;
    } catch {
      return false;
    } finally {
      setInstalling(false);
    }
  }, [deferredPrompt]);

  return {
    isInstallable: Boolean(deferredPrompt),
    isInstalled,
    isIOS,
    isAndroid,
    installing,
    install,
  };
}
