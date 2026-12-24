import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { BROADCAST_WINDOW_MS } from "../config/broadcast.ts";
import { DomainRuleError } from "./errors.ts";
import { assertPublishReady, type PublishReadyInput } from "./publish.ts";
import { assertPublishedWindow } from "./windows.ts";

const windowStartsAt = new Date("2026-12-22T18:00:00.000Z");
const windowEndsAt = new Date(windowStartsAt.getTime() + BROADCAST_WINDOW_MS);

const readyInput: PublishReadyInput = {
  licenseUploadCount: 1,
  photoCount: 1,
  priceCents: 1200,
  kitchenFeeCents: 0,
  portionsMax: 4,
  ingredients: [
    {
      name: "Chicken thighs",
      storeName: "Northeast Market",
      purchasedOn: new Date("2026-12-21T00:00:00.000Z"),
    },
  ],
  packagingChecklistComplete: true,
  allergensDeclared: true,
  allergenCount: 0,
  noMajorAllergens: true,
  kitchenAddress: {
    streetLine1: "100 Holliday St",
    city: "Baltimore",
    state: "MD",
    postalCode: "21202",
  },
  windowStartsAt,
  windowEndsAt,
};

describe("assertPublishedWindow", () => {
  it("requires a published window that matches the configured duration", () => {
    assert.doesNotThrow(() =>
      assertPublishedWindow(windowStartsAt, windowEndsAt),
    );
    assert.throws(
      () =>
        assertPublishedWindow(
          windowStartsAt,
          new Date(windowStartsAt.getTime() + BROADCAST_WINDOW_MS + 15 * 60 * 1000),
        ),
      DomainRuleError,
    );
  });

  it("accepts a custom duration passed from the form", () => {
    assert.doesNotThrow(() =>
      assertPublishedWindow(
        windowStartsAt,
        new Date(windowStartsAt.getTime() + 90 * 60 * 1000),
        90,
      ),
    );
    assert.throws(
      () =>
        assertPublishedWindow(
          windowStartsAt,
          new Date(windowStartsAt.getTime() + 60 * 60 * 1000),
          90,
        ),
      DomainRuleError,
    );
  });
});

describe("assertPublishReady", () => {
  it("accepts a complete paid broadcast", () => {
    assert.doesNotThrow(() => assertPublishReady(readyInput));
  });

  it("blocks publish without a license upload", () => {
    assert.throws(
      () => assertPublishReady({ ...readyInput, licenseUploadCount: 0 }),
      DomainRuleError,
    );
  });
});
