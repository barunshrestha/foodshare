export function remainingCountdownMs(
  windowEndsAtMs: number | null,
  nowMs: number,
): number {
  if (windowEndsAtMs === null || !Number.isFinite(windowEndsAtMs)) {
    return 0;
  }

  return Math.max(0, windowEndsAtMs - nowMs);
}

export function listingCountdownExpired(
  windowEndsAtMs: number | null,
  nowMs: number,
): boolean {
  return remainingCountdownMs(windowEndsAtMs, nowMs) <= 0;
}
