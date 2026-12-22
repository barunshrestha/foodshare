import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { publicPayloadContainsPrivateIdentity } from "../identity.ts";
import { isSignedIn, mapAuthSession } from "./session.ts";

describe("mapAuthSession", () => {
  it("maps a signed-in Auth.js session", () => {
    const session = mapAuthSession({
      user: { id: "user_123", email: "cook@example.com" },
    });

    assert.deepEqual(session, {
      userId: "user_123",
      email: "cook@example.com",
      publicKitchenBrand: null,
    });
    assert.equal(isSignedIn(session), true);
  });

  it("returns null when the session is missing an email", () => {
    assert.equal(mapAuthSession({ user: { id: "user_123" } }), null);
    assert.equal(mapAuthSession(null), null);
  });

  it("does not treat a mapped session as a public kitchen payload", () => {
    const session = mapAuthSession({
      user: { id: "user_123", email: "cook@example.com" },
    });

    assert.equal(
      publicPayloadContainsPrivateIdentity(
        session as unknown as Record<string, unknown>,
      ),
      true,
    );
  });
});
