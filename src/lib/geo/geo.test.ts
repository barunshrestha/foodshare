import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { geocodeBaltimoreAddress } from "./geocode.ts";
import { isInsideBaltimoreBounds } from "./baltimore-bounds.ts";

describe("Baltimore geocoding fallback", () => {
  it("uses a ZIP centroid when no provider is configured", async () => {
    const previousUrl = process.env.GEOCODE_API_URL;
    delete process.env.GEOCODE_API_URL;
    const point = await geocodeBaltimoreAddress({
      streetLine1: "100 Holliday St",
      postalCode: "21202",
    });
    if (previousUrl) {
      process.env.GEOCODE_API_URL = previousUrl;
    }

    assert.ok(point);
    assert.equal(point?.label, "100 Holliday St, Baltimore");
    assert.equal(isInsideBaltimoreBounds(point!.lat, point!.lng), true);
  });
});
