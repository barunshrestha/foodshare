import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { DomainRuleError } from "./errors.ts";
import { assertPublishReady, type PublishReadyInput } from "./publish.ts";
import { assertPublishedWindow } from "./windows.ts";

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
  windowStartsAt: new Date("2026-12-22T18:00:00.000Z"),
  windowEndsAt: new Date("2026-12-22T19:00:00.000Z"),
};

describe("assertPublishedWindow", () => {
  it("requires a published window of exactly 60 minutes", () => {
    assert.doesNotThrow(() =>
      assertPublishedWindow(
        new Date("2026-12-22T18:00:00.000Z"),
        new Date("2026-12-22T19:00:00.000Z"),
      ),
    );
    assert.throws(
      () =>
        assertPublishedWindow(
          new Date("2026-12-22T18:00:00.000Z"),
          new Date("2026-12-22T18:45:00.000Z"),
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
