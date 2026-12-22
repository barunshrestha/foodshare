import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { magicLinkSendFailed } from "./magic-link-result.ts";

describe("magicLinkSendFailed", () => {
  it("detects an Auth.js error redirect", () => {
    assert.equal(
      magicLinkSendFailed("http://localhost:3000/login?error=EmailSignin"),
      true,
    );
  });

  it("treats a verify-request redirect as success", () => {
    assert.equal(
      magicLinkSendFailed("http://localhost:3000/login?checkEmail=1"),
      false,
    );
  });
});
