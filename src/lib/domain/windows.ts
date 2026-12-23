import { DomainRuleError } from "./errors";
import { BROADCAST_WINDOW_MS } from "./money";

export function assertPublishedWindow(
  windowStartsAt: Date | null,
  windowEndsAt: Date | null,
): void {
  if (!windowStartsAt || !windowEndsAt) {
    throw new DomainRuleError("A published broadcast needs a 60-minute window.");
  }

  if (windowEndsAt.getTime() - windowStartsAt.getTime() !== BROADCAST_WINDOW_MS) {
    throw new DomainRuleError("A published window must be exactly 60 minutes.");
  }
}
