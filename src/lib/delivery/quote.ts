import { validateBaltimoreAddress } from "../baltimore-address";
import { loadKitchenPickupAddress } from "../checkout/handoff";
import { prisma } from "../db";
import { allDeliveryAdapters } from "./adapter";
import type { DeliveryAddress, DeliveryQuoteResult } from "./types";

export async function quoteListingDelivery(input: {
  listingId: string;
  dropoff: {
    streetLine1: string;
    streetLine2?: string | null;
    city: string;
    state: string;
    postalCode: string;
  };
  pickupOverride?: unknown;
}): Promise<
  | { ok: false; reason: string }
  | {
      ok: true;
      pickupPostalCode: string;
      quotes: DeliveryQuoteResult[];
    }
> {
  void input.pickupOverride;

  const listing = await prisma.broadcast.findUnique({
    where: { id: input.listingId },
    select: { kitchenId: true, status: true },
  });

  if (!listing || listing.status === "draft" || listing.status === "hidden") {
    return { ok: false, reason: "Listing is not available." };
  }

  const pickup = await loadKitchenPickupAddress(listing.kitchenId);
  if (!pickup) {
    return { ok: false, reason: "Kitchen pickup address is incomplete." };
  }

  const dropoff = validateBaltimoreAddress({
    streetLine1: input.dropoff.streetLine1,
    streetLine2: input.dropoff.streetLine2 ?? "",
    city: input.dropoff.city,
    state: input.dropoff.state,
    postalCode: input.dropoff.postalCode,
  });

  if (!dropoff.ok) {
    return { ok: false, reason: "Enter a Baltimore delivery address." };
  }

  const quotes = await Promise.all(
    allDeliveryAdapters().map((adapter) =>
      adapter.quote({ pickup, dropoff: dropoff.address }),
    ),
  );

  return {
    ok: true,
    pickupPostalCode: pickup.postalCode,
    quotes,
  };
}

export function selectedQuoteAmount(
  quotes: DeliveryQuoteResult[],
  provider: "doordash" | "uber_eats",
): number | null {
  const match = quotes.find(
    (quote) => quote.ok && quote.quote.provider === provider,
  );
  return match && match.ok ? match.quote.amountCents : null;
}

export function anyQuoteAvailable(quotes: DeliveryQuoteResult[]): boolean {
  return quotes.some((quote) => quote.ok);
}

export type { DeliveryAddress };
