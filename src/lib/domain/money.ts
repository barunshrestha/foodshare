import { BROADCAST_WINDOW_MS } from "../config/broadcast";
import { DomainRuleError } from "./errors";

export const LICENSE_UPLOADED_BADGE = "License uploaded";
export const CHECKOUT_HOLD_MINUTES = 10;
export { BROADCAST_WINDOW_MS };

export type FulfillmentMethod = "pickup" | "delivery";
export type PaymentProcessor = "doordash" | "stripe_fallback";

export type CheckoutTotalsInput = {
  priceCents: number;
  portions: number;
  kitchenFeeCents: number | null;
  fulfillment: FulfillmentMethod;
  deliveryCents: number | null;
  tipCents: number;
  taxCents: number;
};

export type CheckoutTotals = {
  foodSubtotalCents: number;
  kitchenFeeCents: number;
  deliveryCents: number;
  tipCents: number;
  taxCents: number;
  totalFeeCents: number;
  totalCents: number;
};

export function assertPaidPrice(priceCents: number): void {
  if (!Number.isInteger(priceCents) || priceCents <= 0) {
    throw new DomainRuleError("Food price must be greater than 0 cents.");
  }
}

export function assertKitchenFee(kitchenFeeCents: number | null): void {
  if (kitchenFeeCents === null) {
    throw new DomainRuleError("Set a kitchen fee before publishing. 0 is allowed.");
  }

  if (!Number.isInteger(kitchenFeeCents) || kitchenFeeCents < 0) {
    throw new DomainRuleError("Kitchen fee cannot be negative.");
  }
}

export function assertTip(tipCents: number): void {
  if (!Number.isInteger(tipCents) || tipCents <= 0) {
    throw new DomainRuleError("Tip must be greater than 0 cents.");
  }
}

export function assertPaymentProcessor(
  paymentProcessor: PaymentProcessor,
  stripeFallbackEnabled: boolean,
): void {
  if (paymentProcessor === "stripe_fallback" && !stripeFallbackEnabled) {
    throw new DomainRuleError(
      "Stripe fallback is allowed only when fallback is explicitly enabled.",
    );
  }
}

export function checkoutTotals(input: CheckoutTotalsInput): CheckoutTotals {
  assertPaidPrice(input.priceCents);
  assertKitchenFee(input.kitchenFeeCents);
  assertTip(input.tipCents);

  if (!Number.isInteger(input.portions) || input.portions < 1) {
    throw new DomainRuleError("Order portions must be at least 1.");
  }

  if (!Number.isInteger(input.taxCents) || input.taxCents < 0) {
    throw new DomainRuleError("Tax must be a stored lookup amount in cents.");
  }

  const kitchenFeeCents = input.kitchenFeeCents as number;
  let deliveryCents: number;

  if (input.fulfillment === "pickup") {
    deliveryCents = 0;
  } else if (input.deliveryCents === null) {
    throw new DomainRuleError(
      "Delivery checkout is blocked until a delivery amount exists.",
    );
  } else if (!Number.isInteger(input.deliveryCents) || input.deliveryCents < 0) {
    throw new DomainRuleError("Delivery amount cannot be negative.");
  } else {
    deliveryCents = input.deliveryCents;
  }

  const foodSubtotalCents = input.priceCents * input.portions;
  const totalFeeCents = kitchenFeeCents + deliveryCents + input.tipCents;
  const totalCents = foodSubtotalCents + totalFeeCents + input.taxCents;

  return {
    foodSubtotalCents,
    kitchenFeeCents,
    deliveryCents,
    tipCents: input.tipCents,
    taxCents: input.taxCents,
    totalFeeCents,
    totalCents,
  };
}
