import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { validateBaltimoreAddress } from "../baltimore-address.ts";
import { LICENSE_UPLOADED_BADGE } from "../domain/money.ts";
import {
  publicKitchenOmitsPrivateIdentity,
  toPublicKitchen,
} from "../domain/public-kitchen.ts";
import { slugifyBrandName } from "../identity.ts";
import {
  containsForbiddenVerificationCopy,
  nextAvailableSlug,
  validateKitchenProfileFields,
} from "./profile.ts";
import { kitchenCanPublishFromLicenseCount } from "./publish-gate.ts";
import { inspectionStatusLabel, PUBLISH_BLOCKED_WITHOUT_LICENSE } from "./types.ts";

const validFields = {
  brandName: "Oven Window Kitchen",
  neighborhoodPublic: "Mount Vernon",
  legalName: "Private Person",
  email: "private@example.com",
  phone: "410-555-0100",
  streetLine1: "100 Holliday St",
  streetLine2: "",
  city: "Baltimore",
  state: "MD",
  postalCode: "21202",
};

describe("kitchen profile rules", () => {
  it("generates a brand slug from the brand name", () => {
    assert.equal(slugifyBrandName("Oven Window Kitchen"), "oven-window-kitchen");
    const result = validateKitchenProfileFields(validFields);
    assert.equal(result.ok, true);
    if (result.ok) {
      assert.equal(result.brandSlugBase, "oven-window-kitchen");
    }
  });

  it("appends a short suffix when the slug is taken", () => {
    assert.equal(
      nextAvailableSlug("oven-window-kitchen", ["oven-window-kitchen"]),
      "oven-window-kitchen-2",
    );
  });

  it("rejects a non-Baltimore kitchen address", () => {
    const address = validateBaltimoreAddress({
      streetLine1: "1 Main St",
      city: "Towson",
      state: "MD",
      postalCode: "21204",
    });
    const profile = validateKitchenProfileFields({
      ...validFields,
      city: "Towson",
      postalCode: "21204",
    });

    assert.equal(address.ok, false);
    assert.equal(profile.ok, false);
  });

  it("keeps inspection unknown until local confirmation", () => {
    assert.equal(inspectionStatusLabel("unknown"), "Inspection: unknown");
    assert.equal(
      inspectionStatusLabel("not_required"),
      "Inspection: not required",
    );
  });
});

describe("public kitchen badge and privacy", () => {
  it("returns brand, avatar key, neighborhood, and License uploaded", () => {
    const publicKitchen = toPublicKitchen({
      brandName: "Oven Window Kitchen",
      brandSlug: "oven-window-kitchen",
      avatarStorageKey: "kitchens/abc/avatar.png",
      neighborhoodPublic: "Mount Vernon",
      licenseUploadCount: 1,
      legalName: "Private Person",
      email: "private@example.com",
      phone: "410-555-0100",
      streetLine1: "100 Holliday St",
      streetLine2: null,
      city: "Baltimore",
      state: "MD",
      postalCode: "21202",
      latitude: "39.290400",
      longitude: "-76.612200",
      licenseStorageKey: "kitchens/abc/licenses/file.pdf",
    });

    assert.deepEqual(publicKitchen, {
      brandName: "Oven Window Kitchen",
      brandSlug: "oven-window-kitchen",
      avatarStorageKey: "kitchens/abc/avatar.png",
      neighborhoodPublic: "Mount Vernon",
      licenseBadge: LICENSE_UPLOADED_BADGE,
    });
    assert.equal(publicKitchen.licenseBadge, "License uploaded");
    assert.equal(
      publicKitchenOmitsPrivateIdentity(
        publicKitchen as unknown as Record<string, unknown>,
      ),
      true,
    );
    assert.equal("legalName" in publicKitchen, false);
    assert.equal("email" in publicKitchen, false);
    assert.equal("phone" in publicKitchen, false);
    assert.equal("streetLine1" in publicKitchen, false);
    assert.equal("postalCode" in publicKitchen, false);
    assert.equal("latitude" in publicKitchen, false);
    assert.equal("licenseStorageKey" in publicKitchen, false);
  });

  it("never uses approved or verified copy", () => {
    const copy = [
      LICENSE_UPLOADED_BADGE,
      inspectionStatusLabel("unknown"),
      inspectionStatusLabel("not_required"),
      PUBLISH_BLOCKED_WITHOUT_LICENSE,
    ].join(" ");

    assert.equal(containsForbiddenVerificationCopy(copy), false);
    assert.equal(copy.includes("Approved"), false);
    assert.equal(copy.includes("Verified"), false);
  });
});

describe("publish gate", () => {
  it("blocks publish with zero license rows and allows it after one upload", () => {
    assert.equal(kitchenCanPublishFromLicenseCount(0), false);
    assert.equal(kitchenCanPublishFromLicenseCount(1), true);
  });
});
