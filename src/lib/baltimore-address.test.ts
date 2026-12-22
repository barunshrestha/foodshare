import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  isBaltimoreCityZip,
  validateBaltimoreAddress,
} from "./baltimore-address.ts";

describe("validateBaltimoreAddress", () => {
  it("accepts a Baltimore street address", () => {
    const result = validateBaltimoreAddress({
      streetLine1: "100 Holliday St",
      city: "Baltimore",
      state: "md",
      postalCode: "21202",
    });

    assert.equal(result.ok, true);
    if (result.ok) {
      assert.equal(result.address.city, "Baltimore");
      assert.equal(result.address.state, "MD");
      assert.equal(result.address.postalCode, "21202");
    }
  });

  it("blocks a city outside Baltimore", () => {
    const result = validateBaltimoreAddress({
      streetLine1: "1 Main St",
      city: "Towson",
      state: "MD",
      postalCode: "21202",
    });

    assert.equal(result.ok, false);
    if (!result.ok) {
      assert.equal(
        result.errors.city,
        "FoodShare currently serves Baltimore, MD only.",
      );
    }
  });

  it("blocks a county ZIP even when the city field says Baltimore", () => {
    const result = validateBaltimoreAddress({
      streetLine1: "1 Main St",
      city: "Baltimore",
      state: "MD",
      postalCode: "21204",
    });

    assert.equal(result.ok, false);
    if (!result.ok) {
      assert.equal(
        result.errors.postalCode,
        "This ZIP code is outside Baltimore, MD.",
      );
    }
  });

  it("does not treat county ZIPs as Baltimore City", () => {
    assert.equal(isBaltimoreCityZip("21204"), false);
    assert.equal(isBaltimoreCityZip("21201"), true);
  });
});
