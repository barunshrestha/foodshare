import assert from "node:assert/strict";
import { after, describe, it } from "node:test";
import { prisma } from "../db.ts";
import { saveKitchenProfileForUser } from "../kitchen/profile.ts";
import { CHECKLIST_LABELS } from "../broadcast/types.ts";
import { saveBroadcastDraftForKitchen } from "../broadcast/draft.ts";
import { publishBroadcastForKitchen } from "../broadcast/publish.ts";
import { parseDiscoveryFilters } from "./filters.ts";
import { loadDiscoveryFeed } from "./query.ts";

const testEmail = `discovery-${Date.now()}@example.com`;

describe("discovery feed persistence", () => {
  let userId = "";

  after(async () => {
    if (userId) {
      await prisma.user.deleteMany({ where: { id: userId } });
    }
    await prisma.$disconnect();
  });

  it("returns an open paid broadcast for a Baltimore location and hides private fields", async () => {
    const user = await prisma.user.create({ data: { email: testEmail } });
    userId = user.id;

    const kitchen = await saveKitchenProfileForUser({
      userId,
      sessionEmail: testEmail,
      fields: {
        brandName: "Discovery Test Kitchen",
        neighborhoodPublic: "Mount Vernon",
        legalName: "Private Cook",
        email: "",
        phone: "",
        streetLine1: "100 Holliday St",
        streetLine2: "",
        city: "Baltimore",
        state: "MD",
        postalCode: "21202",
      },
    });
    assert.equal(kitchen.ok, true);
    if (!kitchen.ok) {
      return;
    }

    const storedKitchen = await prisma.kitchen.findUnique({
      where: { id: kitchen.kitchen.id },
    });
    assert.ok(storedKitchen?.latitude);
    assert.ok(storedKitchen?.longitude);

    await prisma.licenseUpload.create({
      data: {
        kitchenId: kitchen.kitchen.id,
        storageKey: "kitchens/test/licenses/file.pdf",
        fileName: "license.pdf",
        contentType: "application/pdf",
      },
    });

    const draft = await saveBroadcastDraftForKitchen({
      kitchenId: kitchen.kitchen.id,
      fields: {
        broadcastId: "",
        title: "Discovery stew",
        mealPeriod: "dinner",
        foodPrice: "12.00",
        kitchenFee: "2.00",
        portionsMax: "3",
        pickupInstructionsPrivate: "Ring the side door",
        ingredientNames: ["Chicken thighs"],
        allergenCodes: [],
        dietaryCodes: ["vegetarian"],
        noMajorAllergens: true,
        checklistAttested: CHECKLIST_LABELS.map(() => true),
        storeName: "Northeast Market",
        purchasedOn: "2026-12-21",
      },
    });
    assert.equal(draft.ok, true);
    if (!draft.ok) {
      return;
    }

    await prisma.broadcastPhoto.create({
      data: {
        broadcastId: draft.broadcastId,
        storageKey: "kitchens/test/photos/meal.jpg",
        sortOrder: 0,
      },
    });

    const published = await publishBroadcastForKitchen({
      kitchenId: kitchen.kitchen.id,
      fields: {
        broadcastId: draft.broadcastId,
        title: "Discovery stew",
        mealPeriod: "dinner",
        foodPrice: "12.00",
        kitchenFee: "2.00",
        portionsMax: "3",
        pickupInstructionsPrivate: "Ring the side door",
        ingredientNames: ["Chicken thighs"],
        allergenCodes: [],
        dietaryCodes: ["vegetarian"],
        noMajorAllergens: true,
        checklistAttested: CHECKLIST_LABELS.map(() => true),
        storeName: "Northeast Market",
        purchasedOn: "2026-12-21",
      },
    });
    assert.equal(published.ok, true);

    const feed = await loadDiscoveryFeed({
      location: {
        label: "21202, Baltimore",
        lat: 39.2965,
        lng: -76.6074,
        inBaltimore: true,
      },
      filters: parseDiscoveryFilters({ diet: "vegetarian" }),
    });
    assert.equal(feed.status, "ok");
    if (feed.status !== "ok") {
      return;
    }

    const match = feed.cards.find((item) => item.title === "Discovery stew");
    assert.ok(match);
    assert.equal(match?.licenseBadge, "License uploaded");
    assert.equal("legalName" in (match ?? {}), false);
    assert.equal("latitude" in (match ?? {}), false);
    assert.equal("pickupInstructionsPrivate" in (match ?? {}), false);
    assert.notEqual(match?.publicPin.lat, Number(storedKitchen?.latitude));

    const blocked = await loadDiscoveryFeed({
      location: {
        label: "Outside Baltimore",
        lat: 40.7,
        lng: -74,
        inBaltimore: false,
      },
      filters: parseDiscoveryFilters({}),
    });
    assert.equal(blocked.status, "outside_baltimore");
  });
});
