import { isPlaceholderCredential } from "../delivery/env";

export type TaxLookupInput = {
  streetLine1: string;
  city: string;
  state: string;
  postalCode: string;
  taxableCents: number;
};

export type TaxLookupResult = {
  taxCents: number;
  locality: string;
  source: "stub" | "live";
};

function taxEnvMode(): "stub" | "live" {
  const url = process.env.TAX_API_URL?.trim() ?? "";
  const key = process.env.TAX_API_KEY?.trim() ?? "";
  if (!url || !key || isPlaceholderCredential(url) || isPlaceholderCredential(key)) {
    return "stub";
  }

  return "live";
}

function stubTaxCents(postalCode: string, taxableCents: number): number {
  const zipFactor = Number(postalCode.slice(-2)) || 1;
  return Math.max(1, Math.round(taxableCents * (0.05 + (zipFactor % 5) * 0.002)));
}

export async function lookupTax(
  input: TaxLookupInput,
): Promise<TaxLookupResult> {
  if (taxEnvMode() === "stub") {
    return {
      taxCents: stubTaxCents(input.postalCode, input.taxableCents),
      locality: `Baltimore ${input.postalCode}`,
      source: "stub",
    };
  }

  const response = await fetch(process.env.TAX_API_URL as string, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.TAX_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(input),
  });

  if (!response.ok) {
    throw new Error("Tax lookup failed.");
  }

  const payload = (await response.json()) as {
    taxCents?: number;
    locality?: string;
  };
  const taxCents = Number(payload.taxCents);
  if (!Number.isInteger(taxCents) || taxCents < 0) {
    throw new Error("Tax lookup returned an invalid amount.");
  }

  return {
    taxCents,
    locality: payload.locality?.trim() || `Baltimore ${input.postalCode}`,
    source: "live",
  };
}
