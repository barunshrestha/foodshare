import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  AVATAR_MAX_BYTES,
  LICENSE_MAX_BYTES,
  resolveStoragePath,
  validateUploadFile,
} from "./storage.ts";

const jpegBytes = Buffer.from([0xff, 0xd8, 0xff, 0xdb, 0x00]);
const pngBytes = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const pdfBytes = Buffer.from("%PDF-1.4 license");

describe("validateUploadFile", () => {
  it("rejects an empty license file", () => {
    const result = validateUploadFile(
      { name: "license.pdf", type: "application/pdf", size: 0, bytes: Buffer.alloc(0) },
      "license",
    );

    assert.equal(result.ok, false);
    if (!result.ok) {
      assert.equal(result.error, "Choose a license file.");
    }
  });

  it("rejects an oversized avatar", () => {
    const result = validateUploadFile(
      {
        name: "avatar.jpg",
        type: "image/jpeg",
        size: AVATAR_MAX_BYTES + 1,
        bytes: jpegBytes,
      },
      "avatar",
    );

    assert.equal(result.ok, false);
    if (!result.ok) {
      assert.equal(result.error, "Avatar must be 5 MB or smaller.");
    }
  });

  it("rejects an oversized license", () => {
    const result = validateUploadFile(
      {
        name: "license.pdf",
        type: "application/pdf",
        size: LICENSE_MAX_BYTES + 1,
        bytes: pdfBytes,
      },
      "license",
    );

    assert.equal(result.ok, false);
    if (!result.ok) {
      assert.equal(result.error, "License file must be 10 MB or smaller.");
    }
  });

  it("rejects a disallowed license type", () => {
    const result = validateUploadFile(
      {
        name: "license.webp",
        type: "image/webp",
        size: 12,
        bytes: Buffer.from("RIFF....WEBP"),
      },
      "license",
    );

    assert.equal(result.ok, false);
    if (!result.ok) {
      assert.equal(result.error, "License must be a PDF, JPEG, or PNG file.");
    }
  });

  it("accepts a PDF license and a PNG avatar", () => {
    const license = validateUploadFile(
      {
        name: "license.pdf",
        type: "application/pdf",
        size: pdfBytes.length,
        bytes: pdfBytes,
      },
      "license",
    );
    const avatar = validateUploadFile(
      {
        name: "avatar.png",
        type: "image/png",
        size: pngBytes.length,
        bytes: pngBytes,
      },
      "avatar",
    );

    assert.equal(license.ok, true);
    assert.equal(avatar.ok, true);
  });
});

describe("resolveStoragePath", () => {
  it("rejects a storage key that escapes the upload root", () => {
    assert.throws(() => resolveStoragePath("../secret.pdf"), /Invalid storage key/);
  });
});
