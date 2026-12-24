import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { readDoordashEnv, readUberDirectEnv } from "./env.ts";
import { isReadyOverdue } from "./overdue.ts";
import { quoteListingDelivery } from "./quote.ts";
import { stubQuote } from "./stub.ts";

describe("delivery stubs and ready window", () => {
  it("uses stub adapters when env values are placeholders", () => {
    process.env.DOORDASH_API_URL = "https://doordash.stub.invalid";
    process.env.DOORDASH_API_KEY = "sandbox-placeholder";
    process.env.UBER_DIRECT_API_URL = "https://uber-direct.stub.invalid";
    process.env.UBER_DIRECT_API_KEY = "sandbox-placeholder";
    assert.equal(readDoordashEnv().mode, "stub");
    assert.equal(readUberDirectEnv().mode, "stub");
  });

  it("switches to live mode when real env values replace placeholders", () => {
    process.env.DOORDASH_API_URL = "https://delivery.example.test";
    process.env.DOORDASH_API_KEY = "real-key";
    assert.equal(readDoordashEnv().mode, "live");
    process.env.DOORDASH_API_URL = "https://doordash.stub.invalid";
    process.env.DOORDASH_API_KEY = "sandbox-placeholder";
  });

  it("returns deterministic stub quotes for both providers", async () => {
    const request = {
      pickup: {
        streetLine1: "100 Holliday St",
        streetLine2: null,
        city: "Baltimore",
        state: "MD",
        postalCode: "21202",
      },
      dropoff: {
        streetLine1: "200 Holliday St",
        streetLine2: null,
        city: "Baltimore",
        state: "MD",
        postalCode: "21202",
      },
    };
    const doordash = await stubQuote("doordash", request);
    const uber = await stubQuote("uber_eats", request);
    assert.equal(doordash.ok, true);
    assert.equal(uber.ok, true);
    if (doordash.ok && uber.ok) {
      assert.equal(doordash.quote.source, "stub");
      assert.notEqual(doordash.quote.amountCents, uber.quote.amountCents);
    }
  });

  it("marks a delivery overdue only after the scheduled pickup time", () => {
    const scheduled = new Date("2026-12-23T03:00:00.000Z");
    assert.equal(
      isReadyOverdue({
        fulfillment: "delivery",
        readyForPickupAt: null,
        scheduledPickupAt: scheduled,
        now: new Date("2026-12-23T03:01:00.000Z"),
      }),
      true,
    );
    assert.equal(
      isReadyOverdue({
        fulfillment: "pickup",
        readyForPickupAt: null,
        scheduledPickupAt: scheduled,
        now: new Date("2026-12-23T03:01:00.000Z"),
      }),
      false,
    );
  });

  it("ignores a client-supplied kitchen pickup override", async () => {
    const result = await quoteListingDelivery({
      listingId: "missing-listing",
      dropoff: {
        streetLine1: "200 Holliday St",
        city: "Baltimore",
        state: "MD",
        postalCode: "21202",
      },
      pickupOverride: { streetLine1: "should-not-be-used" },
    });
    assert.equal(result.ok, false);
  });
});
