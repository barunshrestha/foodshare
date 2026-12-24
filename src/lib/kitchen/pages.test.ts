import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";

const appShell = readFileSync(
  new URL("../../components/AppShell.tsx", import.meta.url),
  "utf8",
);
const kitchenRedirect = readFileSync(
  new URL("../../app/kitchen/page.tsx", import.meta.url),
  "utf8",
);
const profilePage = readFileSync(
  new URL("../../app/profile/page.tsx", import.meta.url),
  "utf8",
);
const kitchenPage = readFileSync(
  new URL("../../app/profile/kitchen/page.tsx", import.meta.url),
  "utf8",
);
const kitchenForm = readFileSync(
  new URL("../../app/profile/kitchen/KitchenProfileForm.tsx", import.meta.url),
  "utf8",
);
const kitchenActions = readFileSync(
  new URL("../../app/profile/kitchen/actions.ts", import.meta.url),
  "utf8",
);
const sharePage = readFileSync(
  new URL("../../app/share/page.tsx", import.meta.url),
  "utf8",
);
const nextConfig = readFileSync(
  new URL("../../../next.config.ts", import.meta.url),
  "utf8",
);

describe("kitchen under profile", () => {
  it("keeps Kitchen off the primary nav and leaves Profile in place", () => {
    assert.match(appShell, /href: "\/profile"/);
    assert.match(appShell, /label: "Profile"/);
    assert.equal(appShell.includes('href: "/kitchen"'), false);
    assert.equal(appShell.includes('label: "Kitchen"'), false);
  });

  it("redirects /kitchen to the nested Profile kitchen route", () => {
    assert.match(kitchenRedirect, /permanentRedirect\("\/profile\/kitchen"\)/);
    assert.match(nextConfig, /source: "\/kitchen"/);
    assert.match(nextConfig, /destination: "\/profile\/kitchen"/);
    assert.match(nextConfig, /permanent: true/);
  });

  it("links the Profile page to the nested kitchen profile", () => {
    assert.match(profilePage, /href="\/profile\/kitchen"/);
    assert.match(profilePage, /Open kitchen profile/);
    assert.match(profilePage, /Legal name, email, phone, and street address stay private/);
  });

  it("preserves kitchen profile management on the nested route", () => {
    assert.match(kitchenPage, /KitchenProfileForm/);
    assert.match(kitchenPage, /Sign in to manage a kitchen/);
    for (const label of [
      "Public kitchen profile",
      "PUBLISH_BLOCKED_WITHOUT_LICENSE",
      "Brand name",
      "Baltimore neighborhood",
      "Private kitchen details",
      "Legal name",
      "Street address",
      "inspectionLabel",
      "Save kitchen profile",
      "License upload",
      "Upload license",
    ]) {
      assert.match(kitchenForm, new RegExp(label));
    }
    assert.match(kitchenForm, /Legal identity stays private/);
    assert.match(kitchenActions, /revalidatePath\("\/profile\/kitchen"\)/);
  });

  it("sends kitchens without a profile to the nested kitchen route", () => {
    assert.match(sharePage, /href="\/profile\/kitchen"/);
    assert.equal(sharePage.includes('href="/kitchen"'), false);
  });
});
