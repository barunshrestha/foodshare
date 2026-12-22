import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { validateSignInEmail } from "./email.ts";

describe("validateSignInEmail", () => {
  it("normalizes a valid email", () => {
    const result = validateSignInEmail("  Neighbor@Example.COM ");

    assert.equal(result.ok, true);
    if (result.ok) {
      assert.equal(result.email, "neighbor@example.com");
    }
  });

  it("rejects an empty value", () => {
    const result = validateSignInEmail("   ");

    assert.equal(result.ok, false);
    if (!result.ok) {
      assert.equal(result.error, "Enter an email address.");
    }
  });

  it("rejects an invalid email", () => {
    const result = validateSignInEmail("not-an-email");

    assert.equal(result.ok, false);
    if (!result.ok) {
      assert.equal(result.error, "Enter a valid email address.");
    }
  });
});
