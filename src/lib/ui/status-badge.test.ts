import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { statusBadgeClass, statusBadgeLabel } from "./status-badge.ts";

describe("status badge maps", () => {
  it("keeps complete class strings and text labels for every tone", () => {
    for (const tone of Object.keys(statusBadgeClass) as Array<
      keyof typeof statusBadgeClass
    >) {
      assert.equal(statusBadgeClass[tone].includes("${"), false);
      assert.equal(statusBadgeLabel[tone].length > 0, true);
    }
  });

  it("uses the License uploaded badge copy", () => {
    assert.equal(statusBadgeLabel.license, "License uploaded");
    assert.equal(statusBadgeClass.license, "bg-fresh-tint text-fresh");
  });
});
