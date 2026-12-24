import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { statusBadgeLabel } from "./status-badge.ts";

const badgeSource = readFileSync(
  new URL("../../components/ui/Badge.tsx", import.meta.url),
  "utf8",
);

describe("Badge labels", () => {
  it("requires a text label and defaults to the static status map", () => {
    assert.match(badgeSource, /statusBadgeLabel\[tone\]/);
    assert.match(badgeSource, /children \?\? statusBadgeLabel/);
  });

  it("keeps the license badge copy as License uploaded", () => {
    assert.equal(statusBadgeLabel.license, "License uploaded");
    assert.equal(badgeSource.includes("Approved"), false);
    assert.equal(badgeSource.includes("Verified"), false);
  });
});
