export type OcrResult = {
  text: string;
  storeName: string | null;
  purchasedOn: string | null;
  usedCloudOcr: boolean;
  needsManualEntry: boolean;
};

export function ocrCredentialsPresent(): boolean {
  return Boolean(process.env.OCR_API_URL?.trim() && process.env.OCR_API_KEY?.trim());
}

export function parseReceiptText(text: string): {
  storeName: string | null;
  purchasedOn: string | null;
} {
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  const storeName = lines[0] ?? null;
  const isoDate = text.match(/\b(20\d{2}-\d{2}-\d{2})\b/);
  const usDate = text.match(/\b(\d{1,2})\/(\d{1,2})\/(20\d{2})\b/);

  let purchasedOn: string | null = isoDate?.[1] ?? null;
  if (!purchasedOn && usDate) {
    const month = usDate[1].padStart(2, "0");
    const day = usDate[2].padStart(2, "0");
    purchasedOn = `${usDate[3]}-${month}-${day}`;
  }

  return { storeName, purchasedOn };
}

export async function extractReceiptText(input: {
  bytes: Buffer;
  contentType: string;
}): Promise<OcrResult> {
  if (!ocrCredentialsPresent()) {
    return {
      text: "",
      storeName: null,
      purchasedOn: null,
      usedCloudOcr: false,
      needsManualEntry: true,
    };
  }

  try {
    const response = await fetch(process.env.OCR_API_URL as string, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.OCR_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        contentType: input.contentType,
        bytesBase64: input.bytes.toString("base64"),
      }),
    });

    if (!response.ok) {
      return {
        text: "",
        storeName: null,
        purchasedOn: null,
        usedCloudOcr: false,
        needsManualEntry: true,
      };
    }

    const payload = (await response.json()) as { text?: string };
    const text = payload.text?.trim() ?? "";
    const parsed = parseReceiptText(text);

    return {
      text,
      storeName: parsed.storeName,
      purchasedOn: parsed.purchasedOn,
      usedCloudOcr: true,
      needsManualEntry: !parsed.storeName || !parsed.purchasedOn,
    };
  } catch {
    return {
      text: "",
      storeName: null,
      purchasedOn: null,
      usedCloudOcr: false,
      needsManualEntry: true,
    };
  }
}

export function receiptProvenanceReady(input: {
  storeName: string | null;
  purchasedOn: string | null;
}): boolean {
  return Boolean(input.storeName?.trim() && input.purchasedOn?.trim());
}
