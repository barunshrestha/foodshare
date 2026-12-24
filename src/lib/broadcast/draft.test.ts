import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { BROADCAST_WINDOW_MINUTES } from "../config/broadcast.ts";
import { validateBroadcastDraftFields } from "./draft.ts";
import {
  CHECKLIST_LABELS,
  NO_MAJOR_ALLERGENS_LABEL,
  containsForbiddenBroadcastCopy,
  dollarsToCents,
} from "./types.ts";

const validFields = {
  broadcastId: "",
  title: "Chicken stew",
  mealPeriod: "dinner",
  foodPrice: "12.00",
  kitchenFee: "0",
  portionsMax: "4",
  pickupInstructionsPrivate: "Ring the side door",
  ingredientNames: ["Chicken thighs"],
  allergenCodes: [] as string[],
  dietaryCodes: ["vegetarian"] as string[],
  noMajorAllergens: true,
  checklistAttested: CHECKLIST_LABELS.map(() => true),
  storeName: "Northeast Market",
  purchasedOn: "2026-12-21",
};

describe("broadcast draft validation", () => {
  it("converts dollar amounts to integer cents", () => {
    assert.equal(dollarsToCents("12.50"), 1250);
    assert.equal(dollarsToCents("0"), 0);
  });

  it("rejects a food price of 0", () => {
    const result = validateBroadcastDraftFields({
      ...validFields,
      foodPrice: "0",
    });
    assert.equal(result.ok, false);
    if (!result.ok) {
      assert.equal(result.fieldErrors.foodPrice, "Food price must be greater than $0.");
    }
  });

  it("accepts a kitchen fee of 0 and leaves a missing fee null", () => {
    const withZero = validateBroadcastDraftFields(validFields);
    assert.equal(withZero.ok, true);
    if (withZero.ok) {
      assert.equal(withZero.kitchenFeeCents, 0);
    }

    const missing = validateBroadcastDraftFields({
      ...validFields,
      kitchenFee: "",
    });
    assert.equal(missing.ok, true);
    if (missing.ok) {
      assert.equal(missing.kitchenFeeCents, null);
    }
  });

  it("rejects max portions less than 1", () => {
    const result = validateBroadcastDraftFields({
      ...validFields,
      portionsMax: "0",
    });
    assert.equal(result.ok, false);
    if (!result.ok) {
      assert.equal(result.fieldErrors.portionsMax, "Max portions must be at least 1.");
    }
  });

  it("accepts No major allergens declared when no allergen rows exist", () => {
    const result = validateBroadcastDraftFields(validFields);
    assert.equal(result.ok, true);
    if (result.ok) {
      assert.equal(result.noMajorAllergens, true);
      assert.equal(result.allergensDeclared, true);
      assert.deepEqual(result.allergenCodes, []);
    }
    assert.equal(NO_MAJOR_ALLERGENS_LABEL, "No major allergens declared");
  });

  it("rejects choosing listed allergens and No major allergens declared together", () => {
    const result = validateBroadcastDraftFields({
      ...validFields,
      noMajorAllergens: true,
      allergenCodes: ["dairy"],
    });
    assert.equal(result.ok, false);
    if (!result.ok) {
      assert.match(result.fieldErrors.allergens ?? "", /not both/);
    }
  });

  it("defaults a missing duration to the configured window and accepts a custom duration", () => {
    const fallback = validateBroadcastDraftFields(validFields);
    assert.equal(fallback.ok, true);
    if (fallback.ok) {
      assert.equal(fallback.windowDurationMinutes, BROADCAST_WINDOW_MINUTES);
    }

    const custom = validateBroadcastDraftFields({
      ...validFields,
      windowDurationMinutes: "90",
    });
    assert.equal(custom.ok, true);
    if (custom.ok) {
      assert.equal(custom.windowDurationMinutes, 90);
    }
  });

  it("does not return approved, verified, or free-listing copy", () => {
    const copy = [
      NO_MAJOR_ALLERGENS_LABEL,
      ...CHECKLIST_LABELS,
      "Publishing a paid broadcast is blocked until a license is uploaded.",
    ].join(" ");

    assert.equal(containsForbiddenBroadcastCopy(copy), false);
  });
});
