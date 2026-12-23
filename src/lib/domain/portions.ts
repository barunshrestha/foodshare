import { DomainRuleError } from "./errors";

export type PortionHoldSnapshot = {
  portions: number;
  status: "checkout_hold" | "paid" | "released" | "failed";
  expiresAt: Date | null;
};

export function isActiveHold(
  hold: PortionHoldSnapshot,
  now: Date = new Date(),
): boolean {
  if (hold.status === "paid") {
    return true;
  }

  if (hold.status !== "checkout_hold") {
    return false;
  }

  return hold.expiresAt !== null && hold.expiresAt.getTime() > now.getTime();
}

export function activePortionCount(
  holds: PortionHoldSnapshot[],
  now: Date = new Date(),
): number {
  return holds.reduce((sum, hold) => {
    if (!isActiveHold(hold, now)) {
      return sum;
    }

    return sum + hold.portions;
  }, 0);
}

export function assertNoOversell(
  portionsMax: number,
  holds: PortionHoldSnapshot[],
  requestedPortions: number,
  now: Date = new Date(),
): void {
  if (!Number.isInteger(requestedPortions) || requestedPortions < 1) {
    throw new DomainRuleError("Requested portions must be at least 1.");
  }

  const active = activePortionCount(holds, now);
  if (active + requestedPortions > portionsMax) {
    throw new DomainRuleError(
      "Active holds and paid portions cannot exceed max portions.",
    );
  }
}
