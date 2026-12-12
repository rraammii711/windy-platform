export const PTR_THRESHOLD_PX = 60;
export const PTR_MAX_PULL_PX = 108;
export const PTR_ACTIVATION_SLOP_PX = 10;
export const PTR_CLICK_SUPPRESS_PX = 14;

export type PullToRefreshPhase = 'idle' | 'pulling' | 'ready' | 'refreshing' | 'success' | 'error';

/**
 * Computes damped rubber-band pull distance from raw downward finger/mouse delta.
 */
export function computePullDistance(
  rawDeltaY: number,
  thresholdPx = PTR_THRESHOLD_PX,
  maxPullPx = PTR_MAX_PULL_PX,
): number {
  if (!Number.isFinite(rawDeltaY) || rawDeltaY <= 0) return 0;
  const effectiveThreshold = Math.max(20, thresholdPx);
  const cap = Math.max(effectiveThreshold, maxPullPx);
  const damped = cap * (1 - Math.exp(-rawDeltaY / cap));
  return Number(Math.min(cap, Math.max(0, damped)).toFixed(1));
}

export function evaluatePullProgress(pullPx: number, thresholdPx = PTR_THRESHOLD_PX): number {
  if (!Number.isFinite(pullPx) || pullPx <= 0 || thresholdPx <= 0) return 0;
  return Math.min(1, Math.max(0, Number((pullPx / thresholdPx).toFixed(3))));
}

export function shouldEngagePullGesture(params: {
  dx: number;
  dy: number;
  slopPx?: number;
  scrollTop: number;
  hasScrollableInnerTarget: boolean;
  disabled?: boolean;
}): boolean {
  const {
    dx,
    dy,
    slopPx = PTR_ACTIVATION_SLOP_PX,
    scrollTop,
    hasScrollableInnerTarget,
    disabled = false,
  } = params;
  if (disabled || hasScrollableInnerTarget) return false;
  if (!Number.isFinite(scrollTop) || scrollTop > 1) return false;
  if (!Number.isFinite(dx) || !Number.isFinite(dy)) return false;
  if (dy < slopPx) return false;
  // Require clear downward vertical intent so horizontal swipes and normal clicks are never hijacked
  return dy > Math.abs(dx) * 1.25;
}

export function resolvePullPhaseAfterRelease(
  pullPx: number,
  thresholdPx = PTR_THRESHOLD_PX,
): 'refreshing' | 'idle' {
  if (!Number.isFinite(pullPx) || pullPx < thresholdPx) return 'idle';
  return 'refreshing';
}

export function computeAutoRefreshIntervalMs(
  refreshIntervalMin?: number | null,
  lowPowerMode = false,
): number {
  if (typeof refreshIntervalMin !== 'number' || !Number.isFinite(refreshIntervalMin)) {
    return (15 * (lowPowerMode ? 3 : 1)) * 60 * 1000;
  }
  const clampedMins = Math.max(1, Math.min(180, Math.round(refreshIntervalMin)));
  const effectiveMins = clampedMins * (lowPowerMode ? 3 : 1);
  return effectiveMins * 60 * 1000;
}
