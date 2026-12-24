import assert from "node:assert/strict";
import { after, describe, it } from "node:test";
import { prisma } from "../db.ts";
import { saveKitchenProfileForUser } from "../kitchen/profile.ts";
import { kitchenCanPublishPaidBroadcast } from "../kitchen/publish-gate.ts";
import { CHECKLIST_LABELS } from "./types.ts";
import { getLatestDraft, saveBroadcastDraftForKitchen } from "./draft.ts";
import {
  expireBroadcastIfWindowEnded,
  getOwnedBroadcast,
  publishBroadcastForKitchen,
} from "./publish.ts";
import { BROADCAST_WINDOW_MS } from "../domain/money.ts";

const testEmail = `broadcast-${Date.now()}@example.com`;

const completeFields = {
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

describe("broadcast persistence", () => {
  let userId = "";
  let kitchenId = "";
  let otherKitchenId = "";
  let otherUserId = "";

  after(async () => {
    if (userId) {
      await prisma.user.deleteMany({ where: { id: userId } });
    }
    if (otherUserId) {
      await prisma.user.deleteMany({ where: { id: otherUserId } });
    }
    await prisma.$disconnect();
  });

  it("saves one draft for the owning kitchen", async () => {
    const user = await prisma.user.create({ data: { email: testEmail } });
    userId = user.id;

    const savedKitchen = await saveKitchenProfileForUser({
      userId,
      sessionEmail: testEmail,
      fields: {
        brandName: "Broadcast Test Kitchen",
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
    assert.equal(savedKitchen.ok, true);
    if (!savedKitchen.ok) {
      return;
    }
    kitchenId = savedKitchen.kitchen.id;

    const saved = await saveBroadcastDraftForKitchen({
      kitchenId,
      fields: completeFields,
    });
    assert.equal(saved.ok, true);
    if (!saved.ok) {
      return;
    }

    completeFields.broadcastId = saved.broadcastId;
    const drafts = await prisma.broadcast.findMany({
      where: { kitchenId, status: "draft" },
    });
    assert.equal(drafts.length, 1);
    assert.equal(drafts[0]?.windowStartsAt, null);
    assert.equal((await getLatestDraft(kitchenId))?.id, saved.broadcastId);
  });

  it("blocks publish without a license upload", async () => {
    assert.equal(await kitchenCanPublishPaidBroadcast(kitchenId), false);
    const published = await publishBroadcastForKitchen({
      kitchenId,
      fields: completeFields,
    });
    assert.equal(published.ok, false);
    if (!published.ok) {
      assert.equal(
        published.message,
        "Publishing a paid broadcast is blocked until a license is uploaded.",
      );
    }
  });

  it("publishes a complete licensed broadcast with the configured window", async () => {
    await prisma.licenseUpload.create({
      data: {
        kitchenId,
        storageKey: "kitchens/test/licenses/file.pdf",
        fileName: "license.pdf",
        contentType: "application/pdf",
      },
    });
    await prisma.broadcastPhoto.create({
      data: {
        broadcastId: completeFields.broadcastId,
        storageKey: "kitchens/test/photos/meal.jpg",
        sortOrder: 0,
      },
    });

    const now = new Date();
    const published = await publishBroadcastForKitchen({
      kitchenId,
      fields: completeFields,
      now,
    });
    assert.equal(published.ok, true);
    if (!published.ok) {
      return;
    }

    const owned = await getOwnedBroadcast(kitchenId, published.broadcastId);
    assert.equal(owned?.status, "published");
    assert.equal(owned?.remainingPortions, 4);
    assert.ok((owned?.timeRemainingMs ?? 0) >= 0);
    assert.equal(owned?.neighborhoodPublic, "Mount Vernon");
    assert.equal("legalName" in (owned ?? {}), false);
    assert.equal("streetLine1" in (owned ?? {}), false);
    assert.equal("ocrText" in (owned ?? {}), false);

    const row = await prisma.broadcast.findUnique({
      where: { id: published.broadcastId },
    });
    assert.equal(row?.status, "published");
    assert.equal(
      (row?.windowEndsAt?.getTime() ?? 0) - (row?.windowStartsAt?.getTime() ?? 0),
      BROADCAST_WINDOW_MS,
    );
    assert.equal(row?.neighborhoodPublic, "Mount Vernon");
  });

  it("publishes with a custom duration passed from the form", async () => {
    const saved = await saveBroadcastDraftForKitchen({
      kitchenId,
      fields: {
        ...completeFields,
        broadcastId: "",
        title: "Custom window stew",
        windowDurationMinutes: "90",
      },
    });
    assert.equal(saved.ok, true);
    if (!saved.ok) {
      return;
    }

    await prisma.broadcastPhoto.create({
      data: {
        broadcastId: saved.broadcastId,
        storageKey: "kitchens/test/photos/custom-meal.jpg",
        sortOrder: 0,
      },
    });

    const now = new Date();
    const published = await publishBroadcastForKitchen({
      kitchenId,
      fields: {
        ...completeFields,
        broadcastId: saved.broadcastId,
        title: "Custom window stew",
        windowDurationMinutes: "90",
      },
      now,
    });
    assert.equal(published.ok, true);
    if (!published.ok) {
      return;
    }

    const row = await prisma.broadcast.findUnique({
      where: { id: published.broadcastId },
    });
    assert.equal(row?.status, "published");
    assert.equal(row?.windowDurationMinutes, 90);
    assert.equal(
      (row?.windowEndsAt?.getTime() ?? 0) - (row?.windowStartsAt?.getTime() ?? 0),
      90 * 60 * 1000,
    );
  });

  it("hides another kitchen's broadcast and expires a closed window", async () => {
    const otherUser = await prisma.user.create({
      data: { email: `other-${Date.now()}@example.com` },
    });
    otherUserId = otherUser.id;
    const otherKitchen = await saveKitchenProfileForUser({
      userId: otherUserId,
      sessionEmail: otherUser.email ?? "",
      fields: {
        brandName: "Other Kitchen",
        neighborhoodPublic: "Fells Point",
        legalName: "",
        email: "",
        phone: "",
        streetLine1: "100 Holliday St",
        streetLine2: "",
        city: "Baltimore",
        state: "MD",
        postalCode: "21202",
      },
    });
    assert.equal(otherKitchen.ok, true);
    if (!otherKitchen.ok) {
      return;
    }
    otherKitchenId = otherKitchen.kitchen.id;

    const hidden = await getOwnedBroadcast(
      otherKitchenId,
      completeFields.broadcastId,
    );
    assert.equal(hidden, null);

    await prisma.broadcast.update({
      where: { id: completeFields.broadcastId },
      data: {
        windowStartsAt: new Date("2026-12-22T16:00:00.000Z"),
        windowEndsAt: new Date("2026-12-22T17:00:00.000Z"),
      },
    });
    await expireBroadcastIfWindowEnded(completeFields.broadcastId);
    const expired = await getOwnedBroadcast(kitchenId, completeFields.broadcastId);
    assert.equal(expired?.status, "expired");
  });
});
