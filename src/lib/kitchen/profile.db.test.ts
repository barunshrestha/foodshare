import assert from "node:assert/strict";
import { after, describe, it } from "node:test";
import { prisma } from "../db.ts";
import {
  getKitchenForUser,
  getPublicKitchenBySlug,
  saveKitchenProfileForUser,
} from "./profile.ts";
import { kitchenCanPublishPaidBroadcast } from "./publish-gate.ts";

const testEmail = `kitchen-profile-${Date.now()}@example.com`;

describe("kitchen profile persistence", () => {
  let userId = "";
  let kitchenId = "";

  after(async () => {
    if (userId) {
      await prisma.user.deleteMany({ where: { id: userId } });
    }
    await prisma.$disconnect();
  });

  it("creates one kitchen for the signed-in user", async () => {
    const user = await prisma.user.create({
      data: { email: testEmail },
    });
    userId = user.id;

    const saved = await saveKitchenProfileForUser({
      userId,
      sessionEmail: testEmail,
      fields: {
        brandName: "Harbor Pot Kitchen",
        neighborhoodPublic: "Fells Point",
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

    assert.equal(saved.ok, true);
    if (!saved.ok) {
      return;
    }

    kitchenId = saved.kitchen.id;
    const kitchens = await prisma.kitchen.findMany({ where: { userId } });
    assert.equal(kitchens.length, 1);
    assert.equal(saved.kitchen.email, testEmail);
    assert.equal(saved.kitchen.brandSlug, "harbor-pot-kitchen");

    const again = await getKitchenForUser(userId);
    assert.equal(again?.id, kitchenId);
  });

  it("hides private fields on the public kitchen and gates publish on license upload", async () => {
    assert.equal(await kitchenCanPublishPaidBroadcast(kitchenId), false);

    const publicKitchen = await getPublicKitchenBySlug("harbor-pot-kitchen");
    assert.ok(publicKitchen);
    assert.equal(publicKitchen?.brandName, "Harbor Pot Kitchen");
    assert.equal(publicKitchen?.neighborhoodPublic, "Fells Point");
    assert.equal(publicKitchen?.licenseBadge, null);
    assert.equal("legalName" in (publicKitchen ?? {}), false);
    assert.equal("streetLine1" in (publicKitchen ?? {}), false);
    assert.equal("licenseStorageKey" in (publicKitchen ?? {}), false);

    await prisma.licenseUpload.create({
      data: {
        kitchenId,
        storageKey: "kitchens/test/licenses/file.pdf",
        fileName: "license.pdf",
        contentType: "application/pdf",
      },
    });

    assert.equal(await kitchenCanPublishPaidBroadcast(kitchenId), true);
    const uploaded = await getPublicKitchenBySlug("harbor-pot-kitchen");
    assert.equal(uploaded?.licenseBadge, "License uploaded");
  });
});
