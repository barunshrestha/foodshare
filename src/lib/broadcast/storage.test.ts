import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  PHOTO_MAX_BYTES,
  RECEIPT_MAX_BYTES,
  validateUploadFile,
} from "../kitchen/storage.ts";

const jpegBytes = Buffer.from([0xff, 0xd8, 0xff, 0xdb, 0x00]);
const pdfBytes = Buffer.from("%PDF-1.4 receipt");

describe("broadcast photo and receipt uploads", () => {
  it("rejects an empty photo", () => {
    const result = validateUploadFile(
      { name: "meal.jpg", type: "image/jpeg", size: 0, bytes: Buffer.alloc(0) },
      "photo",
    );
    assert.equal(result.ok, false);
    if (!result.ok) {
      assert.equal(result.error, "Add a photo.");
    }
  });

  it("rejects an oversized photo", () => {
    const result = validateUploadFile(
      {
        name: "meal.jpg",
        type: "image/jpeg",
        size: PHOTO_MAX_BYTES + 1,
        bytes: jpegBytes,
      },
      "photo",
    );
    assert.equal(result.ok, false);
    if (!result.ok) {
      assert.equal(result.error, "Photo must be 5 MB or smaller.");
    }
  });

  it("rejects a disallowed photo type", () => {
    const result = validateUploadFile(
      {
        name: "meal.pdf",
        type: "application/pdf",
        size: pdfBytes.length,
        bytes: pdfBytes,
      },
      "photo",
    );
    assert.equal(result.ok, false);
    if (!result.ok) {
      assert.equal(result.error, "Photo must be a JPEG, PNG, or WebP image.");
    }
  });

  it("rejects an empty receipt", () => {
    const result = validateUploadFile(
      {
        name: "receipt.pdf",
        type: "application/pdf",
        size: 0,
        bytes: Buffer.alloc(0),
      },
      "receipt",
    );
    assert.equal(result.ok, false);
    if (!result.ok) {
      assert.equal(result.error, "Choose a receipt file.");
    }
  });

  it("rejects an oversized receipt", () => {
    const result = validateUploadFile(
      {
        name: "receipt.pdf",
        type: "application/pdf",
        size: RECEIPT_MAX_BYTES + 1,
        bytes: pdfBytes,
      },
      "receipt",
    );
    assert.equal(result.ok, false);
    if (!result.ok) {
      assert.equal(result.error, "Receipt must be 10 MB or smaller.");
    }
  });

  it("rejects a disallowed receipt type", () => {
    const result = validateUploadFile(
      {
        name: "receipt.webp",
        type: "image/webp",
        size: 12,
        bytes: Buffer.from("RIFF....WEBP"),
      },
      "receipt",
    );
    assert.equal(result.ok, false);
    if (!result.ok) {
      assert.equal(result.error, "Receipt must be a PDF, JPEG, or PNG file.");
    }
  });
});
