import {
  PAYMENT_UNAVAILABLE_COPY,
  STRIPE_FALLBACK_COPY,
} from "./copy";
import { stripeFallbackEnabled } from "../delivery/env";

export type PaymentAttemptResult =
  | { ok: false; blocked: true; message: string }
  | { ok: true; processor: "doordash" | "stripe_fallback"; fake: boolean };

export function attemptCheckoutPayment(): PaymentAttemptResult {
  if (stripeFallbackEnabled()) {
    return {
      ok: false,
      blocked: true,
      message: STRIPE_FALLBACK_COPY,
    };
  }

  return {
    ok: false,
    blocked: true,
    message: PAYMENT_UNAVAILABLE_COPY,
  };
}

export function canRecordFakePaid(): boolean {
  return process.env.NODE_ENV !== "production";
}
