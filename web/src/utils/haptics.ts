import {Haptics, ImpactStyle, NotificationType} from '@capacitor/haptics';
import {isCapacitorNative} from './capacitorBridge';

export type HapticPreset =
  | 'light'
  | 'medium'
  | 'heavy'
  | 'selection'
  | 'success'
  | 'warning'
  | 'error';

export const HAPTICS_STORAGE_KEY = 'sama_haptics_enabled';

export interface HapticsAdapter {
  impact: (options: {style: ImpactStyle}) => Promise<void>;
  notification: (options: {type: NotificationType}) => Promise<void>;
  selectionChanged: () => Promise<void>;
}

export interface HapticsControllerOptions {
  adapter?: HapticsAdapter;
  isNative?: () => boolean;
  storage?: Pick<Storage, 'getItem' | 'setItem'> | null;
  now?: () => number;
  cooldownMs?: number;
}

export interface TriggerHapticOptions {
  force?: boolean;
}

function getSafeStorage(
  explicitStorage?: Pick<Storage, 'getItem' | 'setItem'> | null,
): Pick<Storage, 'getItem' | 'setItem'> | null {
  if (explicitStorage !== undefined) return explicitStorage;
  try {
    return typeof window !== 'undefined' && window.localStorage ? window.localStorage : null;
  } catch {
    return null;
  }
}

export function readHapticsEnabled(
  storage?: Pick<Storage, 'getItem' | 'setItem'> | null,
): boolean {
  const target = getSafeStorage(storage);
  if (!target) return true;
  try {
    return target.getItem(HAPTICS_STORAGE_KEY) !== '0';
  } catch {
    return true;
  }
}

export function writeHapticsEnabled(
  enabled: boolean,
  storage?: Pick<Storage, 'getItem' | 'setItem'> | null,
): void {
  const target = getSafeStorage(storage);
  if (!target) return;
  try {
    target.setItem(HAPTICS_STORAGE_KEY, enabled ? '1' : '0');
  } catch {
    // ignore storage quota errors
  }
}

export function isHapticPreset(value: string | null | undefined): value is HapticPreset {
  return (
    value === 'light' ||
    value === 'medium' ||
    value === 'heavy' ||
    value === 'selection' ||
    value === 'success' ||
    value === 'warning' ||
    value === 'error'
  );
}

export function createHapticsController(options: HapticsControllerOptions = {}) {
  const adapter: HapticsAdapter = options.adapter ?? Haptics;
  const isNative = options.isNative ?? isCapacitorNative;
  const now = options.now ?? (() => Date.now());
  const cooldownMs = options.cooldownMs ?? 40;
  let cachedEnabled = readHapticsEnabled(options.storage);
  let lastTriggerAt = -Infinity;

  const isEnabled = (): boolean => {
    if (options.storage !== undefined) {
      cachedEnabled = readHapticsEnabled(options.storage);
    }
    return cachedEnabled;
  };

  const setEnabled = (enabled: boolean): void => {
    cachedEnabled = enabled;
    writeHapticsEnabled(enabled, options.storage);
  };

  const trigger = (preset: HapticPreset, triggerOpts: TriggerHapticOptions = {}): boolean => {
    if (!isEnabled() || !isNative()) {
      return false;
    }

    const currentTime = now();
    const isOutcomePreset =
      preset === 'success' || preset === 'warning' || preset === 'error';
    if (!triggerOpts.force && !isOutcomePreset && currentTime - lastTriggerAt < cooldownMs) {
      return false;
    }
    lastTriggerAt = currentTime;

    try {
      switch (preset) {
        case 'light':
          void adapter.impact({style: ImpactStyle.Light}).catch(() => {});
          break;
        case 'medium':
          void adapter.impact({style: ImpactStyle.Medium}).catch(() => {});
          break;
        case 'heavy':
          void adapter.impact({style: ImpactStyle.Heavy}).catch(() => {});
          break;
        case 'selection':
          void adapter.selectionChanged().catch(() => {});
          break;
        case 'success':
          void adapter.notification({type: NotificationType.Success}).catch(() => {});
          break;
        case 'warning':
          void adapter.notification({type: NotificationType.Warning}).catch(() => {});
          break;
        case 'error':
          void adapter.notification({type: NotificationType.Error}).catch(() => {});
          break;
      }
      return true;
    } catch {
      return false;
    }
  };

  return {
    isEnabled,
    setEnabled,
    trigger,
  };
}

export const hapticsController = createHapticsController();

export function setHapticsEnabledPreference(enabled: boolean): void {
  hapticsController.setEnabled(enabled);
}

export function triggerHaptic(preset: HapticPreset, options?: TriggerHapticOptions): boolean {
  return hapticsController.trigger(preset, options);
}

export function hapticImpactLight(): boolean {
  return triggerHaptic('light');
}

export function hapticImpactMedium(): boolean {
  return triggerHaptic('medium');
}

export function hapticImpactHeavy(): boolean {
  return triggerHaptic('heavy');
}

export function hapticSelection(): boolean {
  return triggerHaptic('selection');
}

export function hapticSuccess(): boolean {
  return triggerHaptic('success', {force: true});
}

export function hapticWarning(): boolean {
  return triggerHaptic('warning', {force: true});
}

export function hapticError(): boolean {
  return triggerHaptic('error', {force: true});
}

export function resolveButtonHapticPreset(target: EventTarget | null): HapticPreset | null {
  if (typeof Element === 'undefined' || !(target instanceof Element)) {
    return null;
  }
  const interactive = target.closest('button, [role="button"], a[href]');
  if (!interactive) return null;

  if (
    interactive.hasAttribute('disabled') ||
    interactive.getAttribute('aria-disabled') === 'true'
  ) {
    return null;
  }

  const explicit = interactive.getAttribute('data-haptic');
  if (explicit === 'none') return null;
  if (isHapticPreset(explicit)) return explicit;

  return 'light';
}

let globalButtonHapticsInstalled = false;

export function installGlobalButtonHaptics(): () => void {
  if (
    globalButtonHapticsInstalled ||
    typeof document === 'undefined' ||
    !isCapacitorNative()
  ) {
    return () => {};
  }
  globalButtonHapticsInstalled = true;

  const onClick = (event: MouseEvent) => {
    const preset = resolveButtonHapticPreset(event.target);
    if (preset) {
      triggerHaptic(preset);
    }
  };

  document.addEventListener('click', onClick, false);

  return () => {
    document.removeEventListener('click', onClick, false);
    globalButtonHapticsInstalled = false;
  };
}
