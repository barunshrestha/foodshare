import {
  publicPayloadContainsPrivateIdentity,
  type PublicKitchenBrand,
} from "../identity";
import { LICENSE_UPLOADED_BADGE } from "./money";

export type PrivateKitchenDomainRecord = PublicKitchenBrand & {
  avatarStorageKey: string | null;
  neighborhoodPublic: string | null;
  licenseUploadCount: number;
  legalName: string | null;
  email: string | null;
  phone: string | null;
  streetLine1: string | null;
  streetLine2: string | null;
  city: string | null;
  state: string | null;
  postalCode: string | null;
  latitude: string | null;
  longitude: string | null;
  licenseStorageKey: string | null;
};

export type PublicKitchen = PublicKitchenBrand & {
  avatarStorageKey: string | null;
  neighborhoodPublic: string | null;
  licenseBadge: typeof LICENSE_UPLOADED_BADGE | null;
};

export function toPublicKitchen(
  record: PrivateKitchenDomainRecord,
): PublicKitchen {
  return {
    brandName: record.brandName,
    brandSlug: record.brandSlug,
    avatarStorageKey: record.avatarStorageKey,
    neighborhoodPublic: record.neighborhoodPublic,
    licenseBadge:
      record.licenseUploadCount > 0 ? LICENSE_UPLOADED_BADGE : null,
  };
}

export function publicKitchenOmitsPrivateIdentity(
  payload: Record<string, unknown>,
): boolean {
  return !publicPayloadContainsPrivateIdentity(payload);
}
