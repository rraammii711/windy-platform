import assert from 'node:assert/strict';
import test from 'node:test';
import {ImpactStyle, NotificationType} from '@capacitor/haptics';
import {
  createHapticsController,
  HAPTICS_STORAGE_KEY,
  isHapticPreset,
  readHapticsEnabled,
  writeHapticsEnabled,
} from './haptics';

function createMemoryStorage() {
  const map = new Map<string, string>();
  return {
    getItem(key: string) {
      return map.has(key) ? map.get(key)! : null;
    },
    setItem(key: string, value: string) {
      map.set(key, value);
    },
  };
}

function createSpyAdapter() {
  const calls: Array<{method: string; arg?: unknown}> = [];
  return {
    calls,
    adapter: {
      impact: async (opts: {style: ImpactStyle}) => {
        calls.push({method: 'impact', arg: opts.style});
      },
      notification: async (opts: {type: NotificationType}) => {
        calls.push({method: 'notification', arg: opts.type});
      },
      selectionChanged: async () => {
        calls.push({method: 'selectionChanged'});
      },
    },
  };
}

test('createHapticsController maps all semantic presets to @capacitor/haptics on native platforms', () => {
  const storage = createMemoryStorage();
  const spy = createSpyAdapter();
  let clock = 1000;
  const ctrl = createHapticsController({
    adapter: spy.adapter,
    isNative: () => true,
    storage,
    now: () => clock,
    cooldownMs: 40,
  });

  assert.equal(ctrl.trigger('light'), true);
  clock += 50;
  assert.equal(ctrl.trigger('medium'), true);
  clock += 50;
  assert.equal(ctrl.trigger('heavy'), true);
  clock += 50;
  assert.equal(ctrl.trigger('selection'), true);
  assert.equal(ctrl.trigger('success'), true);
  assert.equal(ctrl.trigger('warning'), true);
  assert.equal(ctrl.trigger('error'), true);

  assert.deepEqual(spy.calls, [
    {method: 'impact', arg: ImpactStyle.Light},
    {method: 'impact', arg: ImpactStyle.Medium},
    {method: 'impact', arg: ImpactStyle.Heavy},
    {method: 'selectionChanged'},
    {method: 'notification', arg: NotificationType.Success},
    {method: 'notification', arg: NotificationType.Warning},
    {method: 'notification', arg: NotificationType.Error},
  ]);
});

test('createHapticsController suppresses duplicate tap triggers within cooldown window while allowing forced/outcome haptics', () => {
  const storage = createMemoryStorage();
  const spy = createSpyAdapter();
  let clock = 500;
  const ctrl = createHapticsController({
    adapter: spy.adapter,
    isNative: () => true,
    storage,
    now: () => clock,
    cooldownMs: 40,
  });

  assert.equal(ctrl.trigger('medium'), true);
  clock += 10;
  // Duplicate fallback tap within 40ms is suppressed
  assert.equal(ctrl.trigger('light'), false);
  // Outcome haptic bypasses tap cooldown
  assert.equal(ctrl.trigger('success'), true);
  clock += 45;
  assert.equal(ctrl.trigger('light'), true);

  assert.deepEqual(spy.calls, [
    {method: 'impact', arg: ImpactStyle.Medium},
    {method: 'notification', arg: NotificationType.Success},
    {method: 'impact', arg: ImpactStyle.Light},
  ]);
});

test('createHapticsController is a safe no-op on non-native web browsers and when user disables haptics', () => {
  const storage = createMemoryStorage();
  const spy = createSpyAdapter();

  const webCtrl = createHapticsController({
    adapter: spy.adapter,
    isNative: () => false,
    storage,
  });
  assert.equal(webCtrl.trigger('medium'), false);
  assert.equal(spy.calls.length, 0);

  const nativeCtrl = createHapticsController({
    adapter: spy.adapter,
    isNative: () => true,
    storage,
  });
  nativeCtrl.setEnabled(false);
  assert.equal(storage.getItem(HAPTICS_STORAGE_KEY), '0');
  assert.equal(nativeCtrl.isEnabled(), false);
  assert.equal(nativeCtrl.trigger('medium'), false);
  assert.equal(spy.calls.length, 0);

  nativeCtrl.setEnabled(true);
  assert.equal(storage.getItem(HAPTICS_STORAGE_KEY), '1');
  assert.equal(nativeCtrl.trigger('selection'), true);
  assert.equal(spy.calls.length, 1);
});

test('createHapticsController swallows native plugin errors gracefully', () => {
  const ctrl = createHapticsController({
    adapter: {
      impact: async () => Promise.reject(new Error('Hardware unsupported')),
      notification: async () => Promise.reject(new Error('Hardware unsupported')),
      selectionChanged: async () => Promise.reject(new Error('Hardware unsupported')),
    },
    isNative: () => true,
    storage: createMemoryStorage(),
  });

  assert.doesNotThrow(() => {
    ctrl.trigger('light');
    ctrl.trigger('success');
  });
});

test('readHapticsEnabled, writeHapticsEnabled, and isHapticPreset validate values cleanly', () => {
  const storage = createMemoryStorage();
  assert.equal(readHapticsEnabled(storage), true);
  writeHapticsEnabled(false, storage);
  assert.equal(readHapticsEnabled(storage), false);
  writeHapticsEnabled(true, storage);
  assert.equal(readHapticsEnabled(storage), true);

  assert.equal(isHapticPreset('light'), true);
  assert.equal(isHapticPreset('selection'), true);
  assert.equal(isHapticPreset('invalid'), false);
  assert.equal(isHapticPreset(null), false);
});
