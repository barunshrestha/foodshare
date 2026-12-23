import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { publicPayloadContainsPrivateIdentity } from "../identity.ts";
import { LICENSE_UPLOADED_BADGE } from "./money.ts";
import {
  publicKitchenOmitsPrivateIdentity,
  toPublicKitchen,
  type PrivateKitchenDomainRecord,
} from "./public-kitchen.ts";

const privateKitchen: PrivateKitchenDomainRecord = {
  brandName: "Oven Window Kitchen",
  brandSlug: "oven-window-kitchen",
  avatarStorageKey: "avatars/oven-window.png",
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
  licenseStorageKey: "licenses/private.pdf",
};

describe("toPublicKitchen", () => {
  it("returns brand fields and the License uploaded badge", () => {
    const publicKitchen = toPublicKitchen(privateKitchen);

    assert.deepEqual(publicKitchen, {
      brandName: "Oven Window Kitchen",
      brandSlug: "oven-window-kitchen",
      avatarStorageKey: "avatars/oven-window.png",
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
  });

  it("omits the badge when no license is uploaded", () => {
    const publicKitchen = toPublicKitchen({
      ...privateKitchen,
      licenseUploadCount: 0,
    });

    assert.equal(publicKitchen.licenseBadge, null);
  });

  it("treats exact address, legal name, license file, and coordinates as private", () => {
    assert.equal(
      publicPayloadContainsPrivateIdentity({
        brandName: "Oven Window Kitchen",
        legalName: "Private Person",
      }),
      true,
    );
    assert.equal(
      publicPayloadContainsPrivateIdentity({
        brandName: "Oven Window Kitchen",
        streetLine1: "100 Holliday St",
      }),
      true,
    );
    assert.equal(
      publicPayloadContainsPrivateIdentity({
        brandName: "Oven Window Kitchen",
        licenseStorageKey: "licenses/private.pdf",
      }),
      true,
    );
    assert.equal(
      publicPayloadContainsPrivateIdentity({
        brandName: "Oven Window Kitchen",
        latitude: "39.290400",
      }),
      true,
    );
  });
});
