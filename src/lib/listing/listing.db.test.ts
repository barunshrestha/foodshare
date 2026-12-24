import assert from "node:assert/strict";
import { after, describe, it } from "node:test";
import { prisma } from "../db.ts";
import { saveKitchenProfileForUser } from "../kitchen/profile.ts";
import { CHECKLIST_LABELS } from "../broadcast/types.ts";
import { saveBroadcastDraftForKitchen } from "../broadcast/draft.ts";
import { publishBroadcastForKitchen } from "../broadcast/publish.ts";
import { getDiscoverableBroadcastPhoto } from "../discovery/query.ts";
import { BROADCAST_WINDOW_MS } from "../config/broadcast.ts";
import { loadPublicListingDetail } from "./query.ts";

const testEmail = `listing-${Date.now()}@example.com`;

describe("listing detail persistence", () => {
  let userId = "";

  after(async () => {
    if (userId) {
      await prisma.user.deleteMany({ where: { id: userId } });
    }
    await prisma.$disconnect();
  });

  it("loads a published paid listing without private fields and hides drafts", async () => {
    const user = await prisma.user.create({ data: { email: testEmail } });
    userId = user.id;

    const kitchen = await saveKitchenProfileForUser({
      userId,
      sessionEmail: testEmail,
      fields: {
        brandName: "Listing Test Kitchen",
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
        title: "Listing stew",
        mealPeriod: "dinner",
        foodPrice: "12.00",
        kitchenFee: "2.00",
        portionsMax: "3",
        pickupInstructionsPrivate: "Ring the side door",
        ingredientNames: ["Chicken thighs"],
        allergenCodes: ["dairy"],
        dietaryCodes: ["vegetarian"],
        noMajorAllergens: false,
        checklistAttested: CHECKLIST_LABELS.map(() => true),
        storeName: "Northeast Market",
        purchasedOn: "2026-12-21",
      },
    });
    assert.equal(draft.ok, true);
    if (!draft.ok) {
      return;
    }

    const photo = await prisma.broadcastPhoto.create({
      data: {
        broadcastId: draft.broadcastId,
        storageKey: "kitchens/test/photos/meal.jpg",
        sortOrder: 0,
      },
    });

    const hidden = await loadPublicListingDetail({
      id: draft.broadcastId,
      location: null,
    });
    assert.equal(hidden.status, "not_found");
    assert.equal(await getDiscoverableBroadcastPhoto(photo.id), null);

    const published = await publishBroadcastForKitchen({
      kitchenId: kitchen.kitchen.id,
      fields: {
        broadcastId: draft.broadcastId,
        title: "Listing stew",
        mealPeriod: "dinner",
        foodPrice: "12.00",
        kitchenFee: "2.00",
        portionsMax: "3",
        pickupInstructionsPrivate: "Ring the side door",
        ingredientNames: ["Chicken thighs"],
        allergenCodes: ["dairy"],
        dietaryCodes: ["vegetarian"],
        noMajorAllergens: false,
        checklistAttested: CHECKLIST_LABELS.map(() => true),
        storeName: "Northeast Market",
        purchasedOn: "2026-12-21",
      },
    });
    assert.equal(published.ok, true);

    const detail = await loadPublicListingDetail({
      id: draft.broadcastId,
      location: {
        label: "21202, Baltimore",
        lat: 39.2965,
        lng: -76.6074,
        inBaltimore: true,
      },
      claimerExclusions: ["dairy"],
    });
    assert.equal(detail.status, "ok");
    if (detail.status !== "ok") {
      return;
    }

    assert.equal(detail.listing.title, "Listing stew");
    assert.equal(detail.listing.licenseBadge, "License uploaded");
    assert.equal(detail.listing.storeName, "Northeast Market");
    assert.equal(detail.listing.purchasedOn, "2026-12-21");
    assert.deepEqual(detail.listing.ingredientNames, ["Chicken thighs"]);
    assert.deepEqual(detail.listing.allergenCodes, ["dairy"]);
    assert.deepEqual(detail.allergenWarnings, ["dairy"]);
    assert.equal(detail.listing.orderable, true);
    assert.equal("legalName" in detail.listing, false);
    assert.equal("streetLine1" in detail.listing, false);
    assert.equal("pickupInstructionsPrivate" in detail.listing, false);
    assert.equal("latitude" in detail.listing, false);

    const endedAt = new Date(Date.now() - 60 * 1000);
    await prisma.broadcast.update({
      where: { id: draft.broadcastId },
      data: {
        windowStartsAt: new Date(endedAt.getTime() - BROADCAST_WINDOW_MS),
        windowEndsAt: endedAt,
      },
    });

    const expired = await loadPublicListingDetail({
      id: draft.broadcastId,
      location: null,
    });
    assert.equal(expired.status, "ok");
    if (expired.status !== "ok") {
      return;
    }
    assert.equal(expired.listing.orderable, false);
    assert.equal(expired.listing.unavailableReason, "expired");
  });
});
