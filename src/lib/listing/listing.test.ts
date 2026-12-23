import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { LICENSE_UPLOADED_BADGE } from "../domain/money.ts";
import { publicPayloadContainsPrivateIdentity } from "../identity.ts";
import {
  clampListingQuantity,
  intersectAllergens,
  listingIsOrderable,
} from "./allergens.ts";
import {
  listingCountdownExpired,
  remainingCountdownMs,
} from "./countdown.ts";
import { publicListingOmitsPrivateFields } from "./privacy.ts";
import type { PublicListingDetail } from "./types.ts";

function listing(
  overrides: Partial<PublicListingDetail> = {},
): PublicListingDetail {
  return {
    id: "listing-1",
    title: "Chicken stew",
    mealPeriod: "dinner",
    photoUrls: ["/api/broadcast/public-photo/photo"],
    timeRemainingMs: 40 * 60 * 1000,
    windowEndsAtMs: Date.now() + 40 * 60 * 1000,
    freshnessLabel: "Open · 40 min left",
    freshnessTone: "fresh",
    kitchen: {
      brandName: "Harbor Pot Kitchen",
      brandSlug: "harbor-pot-kitchen",
      avatarUrl: null,
    },
    licenseBadge: LICENSE_UPLOADED_BADGE,
    inspectionLabel: "Inspection: unknown",
    neighborhoodPublic: "Mount Vernon",
    distanceLabel: "0.4 mi",
    ingredientNames: ["Chicken thighs"],
    storeName: "Northeast Market",
    purchasedOn: "2026-12-21",
    allergenCodes: [],
    noMajorAllergens: true,
    packagingItems: [{ label: "Food is packed for handoff", attested: true }],
    priceCents: 1200,
    kitchenFeeCents: 200,
    remainingPortions: 3,
    portionsMax: 3,
    dietaryCodes: ["vegetarian"],
    orderable: true,
    unavailableReason: null,
    ...overrides,
  };
}

describe("listing detail rules", () => {
  it("omits private identity, address, pickup notes, and receipt files", () => {
    const payload = listing() as unknown as Record<string, unknown>;
    assert.equal(publicListingOmitsPrivateFields(listing()), true);
    assert.equal(publicPayloadContainsPrivateIdentity(payload), false);
    assert.equal("legalName" in payload, false);
    assert.equal("streetLine1" in payload, false);
    assert.equal("pickupInstructionsPrivate" in payload, false);
    assert.equal("storageKey" in payload, false);
  });

  it("blocks checkout when the window ended or portions are gone", () => {
    assert.equal(
      listingIsOrderable({
        status: "published",
        priceCents: 1200,
        kitchenFeeCents: 0,
        windowEnded: true,
        remainingPortions: 2,
      }),
      false,
    );
    assert.equal(
      listingIsOrderable({
        status: "published",
        priceCents: 1200,
        kitchenFeeCents: 0,
        windowEnded: false,
        remainingPortions: 0,
      }),
      false,
    );
    assert.equal(
      listingIsOrderable({
        status: "published",
        priceCents: 1200,
        kitchenFeeCents: 200,
        windowEnded: false,
        remainingPortions: 2,
      }),
      true,
    );
  });

  it("warns only when saved exclusions intersect the listing", () => {
    assert.deepEqual(intersectAllergens(["dairy", "eggs"], []), []);
    assert.deepEqual(intersectAllergens(["dairy", "eggs"], ["peanuts"]), []);
    assert.deepEqual(intersectAllergens(["dairy", "eggs"], ["eggs", "soy"]), [
      "eggs",
    ]);
  });

  it("clamps quantity to remaining portions", () => {
    assert.equal(clampListingQuantity(0, 3), 1);
    assert.equal(clampListingQuantity(9, 3), 3);
    assert.equal(clampListingQuantity(2, 0), 0);
  });

  it("counts down from the window end and expires at zero", () => {
    const endsAt = Date.parse("2026-12-23T03:00:00.000Z");
    assert.equal(
      remainingCountdownMs(endsAt, Date.parse("2026-12-23T02:20:00.000Z")),
      40 * 60 * 1000,
    );
    assert.equal(
      remainingCountdownMs(endsAt, Date.parse("2026-12-23T03:00:00.000Z")),
      0,
    );
    assert.equal(listingCountdownExpired(endsAt, endsAt), true);
    assert.equal(remainingCountdownMs(null, endsAt), 0);
  });

  it("uses License uploaded and never approved or verified copy", () => {
    const detail = listing();
    assert.equal(detail.licenseBadge, "License uploaded");
    assert.equal(detail.licenseBadge?.includes("Approved"), false);
    assert.equal(detail.licenseBadge?.includes("Verified"), false);
    assert.equal(detail.noMajorAllergens, true);
    assert.deepEqual(detail.allergenCodes, []);
  });
});
