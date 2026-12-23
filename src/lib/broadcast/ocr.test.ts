import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  extractReceiptText,
  ocrCredentialsPresent,
  parseReceiptText,
  receiptProvenanceReady,
} from "./ocr.ts";

describe("receipt OCR", () => {
  it("parses store and purchase date from receipt text", () => {
    const parsed = parseReceiptText("Northeast Market\n12/21/2026\nChicken thighs");
    assert.equal(parsed.storeName, "Northeast Market");
    assert.equal(parsed.purchasedOn, "2026-12-21");
  });

  it("falls back to manual entry when OCR credentials are absent", async () => {
    const previousUrl = process.env.OCR_API_URL;
    const previousKey = process.env.OCR_API_KEY;
    delete process.env.OCR_API_URL;
    delete process.env.OCR_API_KEY;

    try {
      assert.equal(ocrCredentialsPresent(), false);
      const result = await extractReceiptText({
        bytes: Buffer.from("%PDF-1.4 receipt"),
        contentType: "application/pdf",
      });

      assert.equal(result.usedCloudOcr, false);
      assert.equal(result.needsManualEntry, true);
      assert.equal(
        receiptProvenanceReady({
          storeName: result.storeName,
          purchasedOn: result.purchasedOn,
        }),
        false,
      );
      assert.equal(
        receiptProvenanceReady({
          storeName: "Northeast Market",
          purchasedOn: "2026-12-21",
        }),
        true,
      );
    } finally {
      if (previousUrl === undefined) {
        delete process.env.OCR_API_URL;
      } else {
        process.env.OCR_API_URL = previousUrl;
      }
      if (previousKey === undefined) {
        delete process.env.OCR_API_KEY;
      } else {
        process.env.OCR_API_KEY = previousKey;
      }
    }
  });
});
