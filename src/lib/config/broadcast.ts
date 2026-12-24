/**
 * Publish window for a paid broadcast.
 * Change BROADCAST_WINDOW_MINUTES to keep a meal open longer or shorter than 1 hour.
 * Restart the dev server after editing this file.
 */
export const BROADCAST_WINDOW_MINUTES = 10000;

if (!Number.isInteger(BROADCAST_WINDOW_MINUTES) || BROADCAST_WINDOW_MINUTES < 1) {
  throw new Error(
    "BROADCAST_WINDOW_MINUTES must be a whole number of minutes greater than 0.",
  );
}

export const BROADCAST_WINDOW_MS = BROADCAST_WINDOW_MINUTES * 60 * 1000;

export const BROADCAST_WINDOW_PRESETS = [30, 60, 90, 120] as const;

const MAX_BROADCAST_WINDOW_MINUTES = Math.max(
  7 * 24 * 60,
  BROADCAST_WINDOW_MINUTES,
);

export function parseBroadcastWindowMinutes(
  value: string | number | null | undefined,
): { ok: true; minutes: number } | { ok: false; message: string } {
  const raw = value === null || value === undefined ? "" : String(value).trim();
  if (!raw) {
    return { ok: true, minutes: BROADCAST_WINDOW_MINUTES };
  }

  if (!/^\d+$/.test(raw)) {
    return { ok: false, message: "Enter a whole number of minutes." };
  }

  const minutes = Number(raw);
  if (minutes < 1) {
    return { ok: false, message: "Duration must be at least 1 minute." };
  }

  if (minutes > MAX_BROADCAST_WINDOW_MINUTES) {
    return {
      ok: false,
      message: `Duration must be ${MAX_BROADCAST_WINDOW_MINUTES} minutes or less.`,
    };
  }

  return { ok: true, minutes };
}

export function formatBroadcastWindowDuration(
  minutes: number = BROADCAST_WINDOW_MINUTES,
): string {
  if (!Number.isInteger(minutes) || minutes < 1) {
    return "the configured publish window";
  }

  if (minutes < 60) {
    return minutes === 1 ? "1 minute" : `${minutes} minutes`;
  }

  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  const hourLabel = hours === 1 ? "1 hour" : `${hours} hours`;

  if (remainingMinutes === 0) {
    return hourLabel;
  }

  const minuteLabel =
    remainingMinutes === 1 ? "1 minute" : `${remainingMinutes} minutes`;
  return `${hourLabel} ${minuteLabel}`;
}
