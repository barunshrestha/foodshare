import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  publicPayloadContainsPrivateIdentity,
  toPublicKitchenProfile,
  type PrivateKitchenRecord,
} from "./identity.ts";

const privateRecord: PrivateKitchenRecord = {
  userId: "user_123",
  brand: {
    brandName: "Oven Window Kitchen",
    brandSlug: "oven-window-kitchen",
  },
  legalIdentity: {
    legalName: "Private Person",
    email: "private@example.com",
    phone: "410-555-0100",
  },
  kitchenAddress: {
    streetLine1: "100 Holliday St",
    streetLine2: null,
    city: "Baltimore",
    state: "MD",
    postalCode: "21202",
  },
};

describe("toPublicKitchenProfile", () => {
  it("returns only the public kitchen brand", () => {
    const publicProfile = toPublicKitchenProfile(privateRecord);

    assert.deepEqual(publicProfile, {
      brandName: "Oven Window Kitchen",
      brandSlug: "oven-window-kitchen",
    });
    assert.equal(
      publicPayloadContainsPrivateIdentity(
        publicProfile as unknown as Record<string, unknown>,
      ),
      false,
    );
  });

  it("detects private legal fields on a public payload", () => {
    assert.equal(
      publicPayloadContainsPrivateIdentity({
        brandName: "Oven Window Kitchen",
        legalName: "Private Person",
      }),
      true,
    );
  });

  it("detects exact coordinates on a public payload", () => {
    assert.equal(
      publicPayloadContainsPrivateIdentity({
        brandName: "Oven Window Kitchen",
        longitude: "-76.612200",
      }),
      true,
    );
  });
});
