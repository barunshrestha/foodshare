import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { containsForbiddenBroadcastCopy } from "./types.ts";

const sharePage = readFileSync(new URL("../../app/share/page.tsx", import.meta.url), "utf8");
const shareForm = readFileSync(
  new URL("../../app/share/BroadcastForm.tsx", import.meta.url),
  "utf8",
);
const managePage = readFileSync(
  new URL("../../app/share/[id]/page.tsx", import.meta.url),
  "utf8",
);

describe("share pages", () => {
  it("asks a signed-out kitchen to sign in", () => {
    assert.match(sharePage, /Sign in to publish a paid meal/);
    assert.match(sharePage, /href="\/login"/);
  });

  it("keeps the required broadcast fields and publish CTA on the form", () => {
    for (const label of [
      "Add a photo",
      "Title",
      "Meal period",
      "Food price",
      "Kitchen fee",
      "Max portions",
      "Required ingredients",
      "Receipt scan or manual entry",
      "NO_MAJOR_ALLERGENS_LABEL",
      "Packaging and utensils checklist",
      "Publish meal",
    ]) {
      assert.match(shareForm, new RegExp(label));
    }
  });

  it("shows remaining portions and time remaining without private identity", () => {
    assert.match(managePage, /portions remaining/);
    assert.match(managePage, /formatTimeRemaining/);
    assert.equal(managePage.includes("legalName"), false);
    assert.equal(managePage.includes("streetLine1"), false);
    assert.equal(managePage.includes("ocrText"), false);
    assert.equal(managePage.includes("storageKey"), false);
  });

  it("does not use approved, verified, or free-listing copy on the form", () => {
    assert.equal(containsForbiddenBroadcastCopy(shareForm), false);
    assert.equal(containsForbiddenBroadcastCopy(managePage), false);
  });
});
