import { BROADCAST_WINDOW_MINUTES } from "../config/broadcast";
import { DomainRuleError } from "./errors";

export function assertPublishedWindow(
  windowStartsAt: Date | null,
  windowEndsAt: Date | null,
  durationMinutes: number = BROADCAST_WINDOW_MINUTES,
): void {
  if (!Number.isInteger(durationMinutes) || durationMinutes < 1) {
    throw new DomainRuleError(
      "Choose how many minutes this meal stays available.",
    );
  }

  if (!windowStartsAt || !windowEndsAt) {
    throw new DomainRuleError(
      `A published broadcast needs a ${durationMinutes}-minute window.`,
    );
  }

  if (
    windowEndsAt.getTime() - windowStartsAt.getTime() !==
    durationMinutes * 60 * 1000
  ) {
    throw new DomainRuleError(
      `A published window must be exactly ${durationMinutes} minutes.`,
    );
  }
}
