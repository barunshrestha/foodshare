import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import { getMagicLinkEnvStatus } from "./config.ts";

const ENV_KEYS = [
  "AUTH_SECRET",
  "AUTH_EMAIL_FROM",
  "EMAIL_SERVER_HOST",
  "EMAIL_SERVER_USER",
  "EMAIL_SERVER_PASSWORD",
  "DATABASE_URL",
] as const;

const originalEnv = Object.fromEntries(
  ENV_KEYS.map((key) => [key, process.env[key]]),
);

afterEach(() => {
  for (const key of ENV_KEYS) {
    const originalValue = originalEnv[key];
    if (originalValue === undefined) {
      delete process.env[key];
    } else {
      process.env[key] = originalValue;
    }
  }
});

describe("getMagicLinkEnvStatus", () => {
  it("is not ready when secrets and mail settings are empty", () => {
    for (const key of ENV_KEYS) {
      delete process.env[key];
    }

    const status = getMagicLinkEnvStatus();

    assert.equal(status.readyForMagicLink, false);
    assert.equal(status.authSecretConfigured, false);
    assert.equal(status.emailProviderConfigured, false);
    assert.equal(status.databaseConfigured, false);
  });

  it("is ready only when secret, mail, and database settings are present", () => {
    process.env.AUTH_SECRET = "test-secret";
    process.env.AUTH_EMAIL_FROM = "login@example.com";
    process.env.EMAIL_SERVER_HOST = "smtp.example.com";
    process.env.EMAIL_SERVER_USER = "smtp-user";
    process.env.EMAIL_SERVER_PASSWORD = "smtp-password";
    process.env.DATABASE_URL =
      "postgresql://foodshare:foodshare@localhost:5433/foodshare?schema=public";

    const status = getMagicLinkEnvStatus();

    assert.equal(status.readyForMagicLink, true);
  });
});
