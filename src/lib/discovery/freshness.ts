import { formatTimeRemaining } from "../broadcast/window";

export function freshnessBadge(timeRemainingMs: number): {
  label: string;
  tone: "fresh" | "expiring" | "urgent";
} {
  if (timeRemainingMs <= 15 * 60 * 1000) {
    return {
      label: `Ending soon · ${formatTimeRemaining(timeRemainingMs)}`,
      tone: "urgent",
    };
  }

  if (timeRemainingMs <= 30 * 60 * 1000) {
    return {
      label: formatTimeRemaining(timeRemainingMs),
      tone: "expiring",
    };
  }

  return {
    label: `Open · ${formatTimeRemaining(timeRemainingMs)}`,
    tone: "fresh",
  };
}
