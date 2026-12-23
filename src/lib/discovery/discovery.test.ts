import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { gpsIsBaltimore, zipIsBaltimore } from "./baltimore-gate.ts";
import { formatDistanceMiles } from "./distance.ts";
import { parseDiscoveryFilters } from "./filters.ts";
import { jitterPublicPin } from "./jitter.ts";
import { buildOsmViewport, projectPoint } from "./map-tiles.ts";
import { applyDiscoveryFilters, rankDiscoveryCards } from "./rank.ts";
import type { PublicDiscoveryCard } from "./types.ts";
import { baltimoreZipCentroid } from "../geo/zip-centroids.ts";
import { publicPayloadContainsPrivateIdentity } from "../identity.ts";

function card(
  overrides: Partial<PublicDiscoveryCard> & Pick<PublicDiscoveryCard, "id">,
): PublicDiscoveryCard {
  return {
    title: "Chicken stew",
    mealPeriod: "dinner",
    photoUrl: "/api/broadcast/public-photo/photo",
    priceCents: 1200,
    kitchenFeeCents: 0,
    remainingPortions: 3,
    timeRemainingMs: 40 * 60 * 1000,
    distanceMiles: 0.4,
    distanceLabel: "0.4 mi",
    neighborhoodPublic: "Mount Vernon",
    dietaryCodes: ["vegetarian"],
    allergenCodes: [],
    kitchen: {
      brandName: "Harbor Pot Kitchen",
      brandSlug: "harbor-pot-kitchen",
      avatarUrl: null,
    },
    licenseBadge: "License uploaded",
    ratingAvg: 0,
    publishedAtMs: 1,
    freshnessLabel: "Open · 40 min left",
    freshnessTone: "fresh",
    publicPin: { lat: 39.3, lng: -76.61 },
    ...overrides,
  };
}

describe("discovery rules", () => {
  it("formats miles with one decimal under 10 miles", () => {
    assert.equal(formatDistanceMiles(0.44), "0.4 mi");
    assert.equal(formatDistanceMiles(12.2), "12 mi");
  });

  it("blocks locations outside Baltimore", () => {
    assert.equal(zipIsBaltimore("21202"), true);
    assert.equal(zipIsBaltimore("21204"), false);
    assert.equal(gpsIsBaltimore(39.2904, -76.6122), true);
    assert.equal(gpsIsBaltimore(40.7128, -74.006), false);
    assert.equal(baltimoreZipCentroid("21204"), null);
  });

  it("ranks open nearby licensed meals first", () => {
    const ranked = rankDiscoveryCards([
      card({
        id: "far",
        distanceMiles: 3,
        licenseBadge: null,
        publishedAtMs: 9,
      }),
      card({
        id: "near",
        distanceMiles: 0.4,
        licenseBadge: "License uploaded",
        publishedAtMs: 2,
      }),
    ]);
    assert.equal(ranked[0]?.id, "near");
  });

  it("applies dietary, allergen, distance, and search filters after rank", () => {
    const filters = parseDiscoveryFilters({
      q: "stew",
      diet: "vegetarian",
      allergen: "peanuts",
      distance: "1",
    });
    const visible = applyDiscoveryFilters(
      [
        card({ id: "match" }),
        card({ id: "peanut", allergenCodes: ["peanuts"] }),
        card({ id: "far", distanceMiles: 2.4 }),
        card({ id: "plain", dietaryCodes: [] }),
      ],
      filters,
    );
    assert.deepEqual(
      visible.map((item) => item.id),
      ["match"],
    );
  });

  it("jitters public pins away from the exact kitchen point", () => {
    const exact = { lat: 39.2904, lng: -76.6122 };
    const first = jitterPublicPin("broadcast-1", exact);
    const second = jitterPublicPin("broadcast-1", exact);
    assert.deepEqual(first, second);
    assert.notEqual(first.lat, exact.lat);
    assert.notEqual(first.lng, exact.lng);
  });

  it("projects jittered pins onto OpenStreetMap tiles", () => {
    const viewport = buildOsmViewport({
      lat: 39.2904,
      lng: -76.6122,
      width: 720,
      height: 420,
    });
    const center = projectPoint({ lat: 39.2904, lng: -76.6122 }, viewport);
    assert.equal(viewport.tiles.length > 0, true);
    assert.equal(
      viewport.tiles.every((tile) => tile.url.startsWith("https://tile.openstreetmap.org/")),
      true,
    );
    assert.ok(Math.abs(center.left - 360) < 1);
    assert.ok(Math.abs(center.top - 210) < 1);
  });

  it("keeps private identity fields off the public card shape", () => {
    const payload = card({ id: "public" }) as unknown as Record<string, unknown>;
    assert.equal(publicPayloadContainsPrivateIdentity(payload), false);
    assert.equal("latitude" in payload, false);
    assert.equal("pickupInstructionsPrivate" in payload, false);
    assert.equal("legalName" in payload, false);
  });
});
