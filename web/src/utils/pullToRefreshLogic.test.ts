import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PTR_MAX_PULL_PX,
  PTR_THRESHOLD_PX,
  computeAutoRefreshIntervalMs,
  computePullDistance,
  evaluatePullProgress,
  resolvePullPhaseAfterRelease,
  shouldEngagePullGesture,
} from './pullToRefreshLogic';

test('computePullDistance returns 0 for non-positive deltas and saturates smoothly below maxPullPx', () => {
  assert.equal(computePullDistance(0), 0);
  assert.equal(computePullDistance(-35), 0);
  assert.equal(computePullDistance(Number.NaN), 0);

  const mid = computePullDistance(80);
  const high = computePullDistance(320);
  assert.ok(mid > 0 && mid < high);
  assert.ok(high <= PTR_MAX_PULL_PX);
});

test('evaluatePullProgress scales pullPx cleanly into [0, 1]', () => {
  assert.equal(evaluatePullProgress(0), 0);
  assert.equal(evaluatePullProgress(PTR_THRESHOLD_PX / 2), 0.5);
  assert.equal(evaluatePullProgress(PTR_THRESHOLD_PX), 1);
  assert.equal(evaluatePullProgress(PTR_THRESHOLD_PX * 2), 1);
});

test('shouldEngagePullGesture blocks inner scrollable containers, scrolled roots, and horizontal drags', () => {
  assert.equal(
    shouldEngagePullGesture({
      dx: 2,
      dy: 28,
      scrollTop: 0,
      hasScrollableInnerTarget: false,
    }),
    true,
  );

  // Inner scrollable list/dropdown/sheet should never trigger PTR
  assert.equal(
    shouldEngagePullGesture({
      dx: 0,
      dy: 40,
      scrollTop: 0,
      hasScrollableInnerTarget: true,
    }),
    false,
  );

  // Scrolled-down page must scroll back up instead of triggering PTR
  assert.equal(
    shouldEngagePullGesture({
      dx: 0,
      dy: 40,
      scrollTop: 18,
      hasScrollableInnerTarget: false,
    }),
    false,
  );

  // Diagonal or horizontal swipe must not hijack gesture
  assert.equal(
    shouldEngagePullGesture({
      dx: 30,
      dy: 25,
      scrollTop: 0,
      hasScrollableInnerTarget: false,
    }),
    false,
  );

  // Small jitter below slop threshold should not engage
  assert.equal(
    shouldEngagePullGesture({
      dx: 0,
      dy: 6,
      scrollTop: 0,
      hasScrollableInnerTarget: false,
    }),
    false,
  );
});

test('resolvePullPhaseAfterRelease triggers refreshing only at or above threshold', () => {
  assert.equal(resolvePullPhaseAfterRelease(20), 'idle');
  assert.equal(resolvePullPhaseAfterRelease(PTR_THRESHOLD_PX - 1), 'idle');
  assert.equal(resolvePullPhaseAfterRelease(PTR_THRESHOLD_PX), 'refreshing');
  assert.equal(resolvePullPhaseAfterRelease(95), 'refreshing');
});

test('computeAutoRefreshIntervalMs respects DB refreshIntervalMin with safe bounds and lowPowerMode multiplier 3', () => {
  assert.equal(computeAutoRefreshIntervalMs(undefined), 15 * 60 * 1000);
  assert.equal(computeAutoRefreshIntervalMs(10), 10 * 60 * 1000);
  assert.equal(computeAutoRefreshIntervalMs(0), 1 * 60 * 1000);
  assert.equal(computeAutoRefreshIntervalMs(300), 180 * 60 * 1000);
  assert.equal(computeAutoRefreshIntervalMs(10, true), 30 * 60 * 1000);
  assert.equal(computeAutoRefreshIntervalMs(undefined, true), 45 * 60 * 1000);
});
