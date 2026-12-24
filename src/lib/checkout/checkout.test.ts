import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { checkoutTotals } from "../domain/money.ts";
import {
  DELIVERY_UNAVAILABLE_COPY,
  PAYMENT_UNAVAILABLE_COPY,
  TIP_REQUIRED_COPY,
} from "./copy.ts";
import { attemptCheckoutPayment } from "./payment.ts";
import { publicCheckoutOmitsPrivateFields } from "./privacy.ts";
import { lookupTax } from "./tax.ts";

describe("checkout rules", () => {
  it("blocks a zero tip and keeps pickup delivery at zero", () => {
    assert.throws(() =>
      checkoutTotals({
        priceCents: 1200,
        portions: 1,
        kitchenFeeCents: 100,
        fulfillment: "pickup",
        deliveryCents: 0,
        tipCents: 0,
        taxCents: 60,
      }),
    );
    const totals = checkoutTotals({
      priceCents: 1200,
      portions: 1,
      kitchenFeeCents: 100,
      fulfillment: "pickup",
      deliveryCents: 499,
      tipCents: 200,
      taxCents: 60,
    });
    assert.equal(totals.deliveryCents, 0);
    assert.equal(totals.totalFeeCents, 300);
  });

  it("blocks payment and keeps private address fields off the public payload", async () => {
    const payment = attemptCheckoutPayment();
    assert.equal(payment.ok, false);
    if (!payment.ok) {
      assert.equal(payment.message, PAYMENT_UNAVAILABLE_COPY);
    }
    assert.equal(TIP_REQUIRED_COPY, "Add a tip to place this order.");
    assert.equal(
      DELIVERY_UNAVAILABLE_COPY,
      "Delivery is not available yet. You can still choose pickup.",
    );
    assert.equal(
      publicCheckoutOmitsPrivateFields({ title: "Stew", totalCents: 1600 }),
      true,
    );
    assert.equal(
      publicCheckoutOmitsPrivateFields({ streetLine1: "100 Holliday St" }),
      false,
    );
  });

  it("looks up tax without a hardcoded Maryland rate in checkout math", async () => {
    const tax = await lookupTax({
      streetLine1: "100 Holliday St",
      city: "Baltimore",
      state: "MD",
      postalCode: "21202",
      taxableCents: 1200,
    });
    assert.equal(tax.taxCents > 0, true);
    assert.equal(tax.locality.includes("21202"), true);
  });
});
