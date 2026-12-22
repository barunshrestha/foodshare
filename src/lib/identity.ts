/**
 * Public kitchen brand vs private legal identity.
 * Public surfaces may show the brand. Legal name, contact, and exact address stay private.
 */

import type { BaltimoreAddress } from "./baltimore-address";

export type PublicKitchenBrand = {
  brandName: string;
  brandSlug: string;
};

export type PrivateLegalIdentity = {
  legalName: string;
  email: string;
  phone: string | null;
};

export type PrivateKitchenRecord = {
  userId: string;
  brand: PublicKitchenBrand;
  legalIdentity: PrivateLegalIdentity;
  kitchenAddress: BaltimoreAddress | null;
};

export type PublicKitchenProfile = PublicKitchenBrand;

const PRIVATE_FIELD_NAMES = [
  "legalName",
  "email",
  "phone",
  "streetLine1",
  "streetLine2",
  "kitchenAddress",
  "legalIdentity",
  "userId",
] as const;

export function toPublicKitchenProfile(
  record: PrivateKitchenRecord,
): PublicKitchenProfile {
  return {
    brandName: record.brand.brandName,
    brandSlug: record.brand.brandSlug,
  };
}

export function publicPayloadContainsPrivateIdentity(
  payload: Record<string, unknown>,
): boolean {
  return PRIVATE_FIELD_NAMES.some((field) => field in payload);
}

export function slugifyBrandName(brandName: string): string {
  return brandName
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
