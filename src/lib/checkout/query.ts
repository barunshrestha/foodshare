import { prisma } from "../db";
import { loadPublicListingDetail } from "../listing/query";
import { clampListingQuantity } from "../listing/allergens";
import type { PublicListingDetail } from "../listing/types";
import { loadKitchenPickupAddress } from "./handoff";

export type CheckoutListing = {
  listing: PublicListingDetail;
  quantity: number;
  kitchenHasPickupAddress: boolean;
};

export async function loadCheckoutListing(input: {
  listingId: string;
  quantity: number;
}): Promise<CheckoutListing | null> {
  const result = await loadPublicListingDetail({
    id: input.listingId,
    location: null,
    claimerExclusions: [],
  });

  if (result.status !== "ok" || !result.listing.orderable) {
    return null;
  }

  const broadcast = await prisma.broadcast.findUnique({
    where: { id: input.listingId },
    select: { kitchenId: true },
  });

  if (!broadcast) {
    return null;
  }

  const pickup = await loadKitchenPickupAddress(broadcast.kitchenId);

  return {
    listing: result.listing,
    quantity: clampListingQuantity(
      input.quantity,
      result.listing.remainingPortions,
    ),
    kitchenHasPickupAddress: pickup !== null,
  };
}
