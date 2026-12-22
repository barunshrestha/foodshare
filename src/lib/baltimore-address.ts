/**
 * Baltimore city-level address gate for Foundation.
 * This is not a neighborhood list and does not invent neighborhood boundaries.
 * Overlapping city/county ZIP codes still need a later geocode check.
 */

export const BALTIMORE_CITY = "Baltimore";
export const BALTIMORE_STATE = "MD";

/**
 * USPS ZIP codes commonly assigned to Baltimore City.
 * County-only ZIPs such as Towson 21204 or Pikesville 21208 are excluded.
 */
export const BALTIMORE_CITY_ZIPS = [
  "21201",
  "21202",
  "21203",
  "21205",
  "21206",
  "21209",
  "21210",
  "21211",
  "21212",
  "21213",
  "21214",
  "21215",
  "21216",
  "21217",
  "21218",
  "21223",
  "21224",
  "21225",
  "21226",
  "21229",
  "21230",
  "21231",
  "21233",
  "21235",
  "21239",
  "21241",
  "21251",
  "21263",
  "21264",
  "21265",
  "21270",
  "21273",
  "21274",
  "21275",
  "21278",
  "21279",
  "21281",
  "21282",
  "21283",
  "21284",
  "21285",
  "21287",
  "21289",
  "21290",
  "21297",
  "21298",
] as const;

const BALTIMORE_CITY_ZIP_SET = new Set<string>(BALTIMORE_CITY_ZIPS);

export type BaltimoreAddressInput = {
  streetLine1: string;
  streetLine2?: string;
  city: string;
  state: string;
  postalCode: string;
};

export type BaltimoreAddress = {
  streetLine1: string;
  streetLine2: string | null;
  city: typeof BALTIMORE_CITY;
  state: typeof BALTIMORE_STATE;
  postalCode: string;
};

export type AddressValidationResult =
  | { ok: true; address: BaltimoreAddress }
  | { ok: false; errors: Partial<Record<keyof BaltimoreAddressInput, string>> };

function normalizeCity(city: string): string {
  return city.trim().replace(/\s+/g, " ").toLowerCase();
}

function normalizeState(state: string): string {
  return state.trim().toUpperCase();
}

function normalizePostalCode(postalCode: string): string {
  return postalCode.trim().slice(0, 5);
}

export function isBaltimoreCityZip(postalCode: string): boolean {
  return BALTIMORE_CITY_ZIP_SET.has(normalizePostalCode(postalCode));
}

export function validateBaltimoreAddress(
  input: BaltimoreAddressInput,
): AddressValidationResult {
  const errors: Partial<Record<keyof BaltimoreAddressInput, string>> = {};
  const streetLine1 = input.streetLine1.trim();
  const streetLine2 = input.streetLine2?.trim() ?? "";
  const city = input.city.trim();
  const state = normalizeState(input.state);
  const postalCode = normalizePostalCode(input.postalCode);

  if (streetLine1.length < 3) {
    errors.streetLine1 = "Enter a street address.";
  }

  if (normalizeCity(city) !== "baltimore") {
    errors.city = "FoodShare currently serves Baltimore, MD only.";
  }

  if (state !== BALTIMORE_STATE) {
    errors.state = "FoodShare currently serves Baltimore, MD only.";
  }

  if (!/^\d{5}$/.test(postalCode)) {
    errors.postalCode = "Enter a 5-digit ZIP code.";
  } else if (!isBaltimoreCityZip(postalCode)) {
    errors.postalCode = "This ZIP code is outside Baltimore, MD.";
  }

  if (Object.keys(errors).length > 0) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    address: {
      streetLine1,
      streetLine2: streetLine2.length > 0 ? streetLine2 : null,
      city: BALTIMORE_CITY,
      state: BALTIMORE_STATE,
      postalCode,
    },
  };
}
