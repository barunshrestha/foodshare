import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { cn } from "./cn.ts";

describe("cn", () => {
  it("merges conditional classes and resolves Tailwind conflicts", () => {
    assert.equal(cn("px-4", false && "hidden", "px-6"), "px-6");
    assert.equal(cn("bg-primary", "bg-surface"), "bg-surface");
  });
});
