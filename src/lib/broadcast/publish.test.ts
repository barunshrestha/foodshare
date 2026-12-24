import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { BROADCAST_WINDOW_MS } from "../config/broadcast.ts";
import { DomainRuleError } from "../domain/errors.ts";
import { assertPublishReady, type PublishReadyInput } from "../domain/publish.ts";
import { kitchenCanPublishFromLicenseCount } from "../kitchen/publish-gate.ts";
import { PUBLISH_BLOCKED_WITHOUT_LICENSE } from "../kitchen/types.ts";
import { toPublicBroadcastPayload } from "./publish.ts";
import { containsForbiddenBroadcastCopy } from "./types.ts";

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
  windowEndsAt: new Date(
    new Date("2026-12-22T18:00:00.000Z").getTime() + BROADCAST_WINDOW_MS,
  ),
};

describe("broadcast publish gates", () => {
  it("keeps kitchenCanPublishPaidBroadcast false with zero license rows", () => {
    assert.equal(kitchenCanPublishFromLicenseCount(0), false);
    assert.equal(
      PUBLISH_BLOCKED_WITHOUT_LICENSE,
      "Publishing a paid broadcast is blocked until a license is uploaded.",
    );
  });

  it("blocks publish when the license gate is false", () => {
    assert.throws(
      () => assertPublishReady({ ...readyInput, licenseUploadCount: 0 }),
      DomainRuleError,
    );
  });

  it("rejects a food price of 0", () => {
    assert.throws(
      () => assertPublishReady({ ...readyInput, priceCents: 0 }),
      DomainRuleError,
    );
  });

  it("rejects a missing kitchen fee and accepts a kitchen fee of 0", () => {
    assert.throws(
      () => assertPublishReady({ ...readyInput, kitchenFeeCents: null }),
      DomainRuleError,
    );
    assert.doesNotThrow(() =>
      assertPublishReady({ ...readyInput, kitchenFeeCents: 0 }),
    );
  });

  it("rejects max portions less than 1", () => {
    assert.throws(
      () => assertPublishReady({ ...readyInput, portionsMax: 0 }),
      DomainRuleError,
    );
  });

  it("rejects missing ingredients", () => {
    assert.throws(
      () => assertPublishReady({ ...readyInput, ingredients: [] }),
      DomainRuleError,
    );
  });

  it("rejects ingredients without a store or purchase date", () => {
    assert.throws(
      () =>
        assertPublishReady({
          ...readyInput,
          ingredients: [
            { name: "Chicken thighs", storeName: null, purchasedOn: null },
          ],
        }),
      DomainRuleError,
    );
  });

  it("rejects an incomplete packaging checklist", () => {
    assert.throws(
      () =>
        assertPublishReady({
          ...readyInput,
          packagingChecklistComplete: false,
        }),
      DomainRuleError,
    );
  });

  it("rejects a missing allergen declaration", () => {
    assert.throws(
      () =>
        assertPublishReady({
          ...readyInput,
          allergensDeclared: false,
          noMajorAllergens: false,
          allergenCount: 0,
        }),
      DomainRuleError,
    );
  });

  it("accepts No major allergens declared when no allergen rows exist", () => {
    assert.doesNotThrow(() =>
      assertPublishReady({
        ...readyInput,
        noMajorAllergens: true,
        allergenCount: 0,
      }),
    );
  });

  it("omits private identity, address, receipt, and OCR fields from the public payload", () => {
    const payload = toPublicBroadcastPayload({
      title: "Chicken stew",
      mealPeriod: "dinner",
      priceCents: 1200,
      kitchenFeeCents: 0,
      portionsMax: 4,
      neighborhoodPublic: "Mount Vernon",
      remainingPortions: 4,
      legalName: "Private Cook",
      streetLine1: "100 Holliday St",
      ocrText: "secret receipt text",
      storageKey: "kitchens/abc/receipts/file.pdf",
    });

    assert.equal("legalName" in payload, false);
    assert.equal("email" in payload, false);
    assert.equal("phone" in payload, false);
    assert.equal("streetLine1" in payload, false);
    assert.equal("postalCode" in payload, false);
    assert.equal("latitude" in payload, false);
    assert.equal("longitude" in payload, false);
    assert.equal("storageKey" in payload, false);
    assert.equal("ocrText" in payload, false);
    assert.equal(payload.neighborhoodPublic, "Mount Vernon");
  });

  it("accepts a custom publish duration from the form", () => {
    const customStart = new Date("2026-12-22T18:00:00.000Z");
    assert.doesNotThrow(() =>
      assertPublishReady({
        ...readyInput,
        windowStartsAt: customStart,
        windowEndsAt: new Date(customStart.getTime() + 90 * 60 * 1000),
        windowDurationMinutes: 90,
      }),
    );
  });

  it("does not return approved, verified, or free-listing copy", () => {
    assert.equal(
      containsForbiddenBroadcastCopy(PUBLISH_BLOCKED_WITHOUT_LICENSE),
      false,
    );
  });
});
