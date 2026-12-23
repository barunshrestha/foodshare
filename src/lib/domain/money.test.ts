import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { DomainRuleError } from "./errors.ts";
import {
  assertKitchenFee,
  assertPaidPrice,
  assertPaymentProcessor,
  checkoutTotals,
} from "./money.ts";

describe("paid price and kitchen fee", () => {
  it("rejects a food price of 0", () => {
    assert.throws(() => assertPaidPrice(0), DomainRuleError);
  });

  it("rejects a missing kitchen fee and accepts 0", () => {
    assert.throws(() => assertKitchenFee(null), DomainRuleError);
    assert.doesNotThrow(() => assertKitchenFee(0));
  });
});

describe("checkoutTotals", () => {
  it("rejects a tip of 0", () => {
    assert.throws(
      () =>
        checkoutTotals({
          priceCents: 1200,
          portions: 2,
          kitchenFeeCents: 150,
          fulfillment: "pickup",
          deliveryCents: 0,
          tipCents: 0,
          taxCents: 80,
        }),
      DomainRuleError,
    );
  });

  it("forces pickup delivery to 0 and blocks delivery when the amount is null", () => {
    const pickup = checkoutTotals({
      priceCents: 1200,
      portions: 2,
      kitchenFeeCents: 150,
      fulfillment: "pickup",
      deliveryCents: 499,
      tipCents: 200,
      taxCents: 80,
    });

    assert.equal(pickup.deliveryCents, 0);

    assert.throws(
      () =>
        checkoutTotals({
          priceCents: 1200,
          portions: 2,
          kitchenFeeCents: 150,
          fulfillment: "delivery",
          deliveryCents: null,
          tipCents: 200,
          taxCents: 80,
        }),
      DomainRuleError,
    );
  });

  it("keeps tax as its own input and matches the checkout formula", () => {
    const totals = checkoutTotals({
      priceCents: 1200,
      portions: 2,
      kitchenFeeCents: 150,
      fulfillment: "delivery",
      deliveryCents: 399,
      tipCents: 200,
      taxCents: 80,
    });

    assert.deepEqual(totals, {
      foodSubtotalCents: 2400,
      kitchenFeeCents: 150,
      deliveryCents: 399,
      tipCents: 200,
      taxCents: 80,
      totalFeeCents: 749,
      totalCents: 3229,
    });
  });

  it("allows stripe fallback only when the flag is enabled", () => {
    assert.throws(
      () => assertPaymentProcessor("stripe_fallback", false),
      DomainRuleError,
    );
    assert.doesNotThrow(() => assertPaymentProcessor("doordash", false));
    assert.doesNotThrow(() => assertPaymentProcessor("stripe_fallback", true));
  });
});
