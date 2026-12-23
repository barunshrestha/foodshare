import { publicPayloadContainsPrivateIdentity } from "../identity";
import type { PublicListingDetail } from "./types";

export function publicListingOmitsPrivateFields(
  listing: PublicListingDetail,
): boolean {
  return !publicPayloadContainsPrivateIdentity(
    listing as unknown as Record<string, unknown>,
  );
}
