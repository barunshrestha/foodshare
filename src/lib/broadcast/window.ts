import { BROADCAST_WINDOW_MINUTES } from "../config/broadcast";

export function publishedWindowFrom(
  now: Date,
  durationMinutes: number = BROADCAST_WINDOW_MINUTES,
): {
  windowStartsAt: Date;
  windowEndsAt: Date;
} {
  return {
    windowStartsAt: now,
    windowEndsAt: new Date(now.getTime() + durationMinutes * 60 * 1000),
  };
}

export function remainingPortions(
  portionsMax: number,
  activePortions: number,
): number {
  return Math.max(0, portionsMax - activePortions);
}

export function timeRemainingMs(
  windowEndsAt: Date | null,
  now: Date = new Date(),
): number {
  if (!windowEndsAt) {
    return 0;
  }

  return Math.max(0, windowEndsAt.getTime() - now.getTime());
}

export function formatTimeRemaining(remainingMs: number): string {
  const totalMinutes = Math.ceil(remainingMs / 60000);
  if (totalMinutes <= 0) {
    return "0 min left";
  }

  if (totalMinutes < 60) {
    return `${totalMinutes} min left`;
  }

  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return minutes === 0 ? `${hours} hr left` : `${hours} hr ${minutes} min left`;
}

export function windowHasEnded(
  windowEndsAt: Date | null,
  now: Date = new Date(),
): boolean {
  return Boolean(windowEndsAt && windowEndsAt.getTime() <= now.getTime());
}
