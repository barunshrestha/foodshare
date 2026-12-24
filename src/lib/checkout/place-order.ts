import { validateBaltimoreAddress } from "../baltimore-address";
import { CHECKOUT_HOLD_MINUTES, checkoutTotals } from "../domain/money";
import { prisma } from "../db";
import { quoteListingDelivery, selectedQuoteAmount } from "../delivery/quote";
import type { DeliveryProviderId } from "../delivery/types";
import { TIP_REQUIRED_COPY } from "./copy";
import { loadCheckoutListing } from "./query";
import { lookupTax } from "./tax";
import { stripeFallbackEnabled } from "../delivery/env";

export type PlaceOrderInput = {
  listingId: string;
  claimerUserId: string;
  quantity: number;
  fulfillment: "pickup" | "delivery";
  deliveryProvider: DeliveryProviderId | null;
  streetLine1: string;
  streetLine2: string;
  city: string;
  state: string;
  postalCode: string;
  tipDollars: string;
  allergenAcknowledged: boolean;
};

export async function placeCheckoutOrder(input: PlaceOrderInput): Promise<
  | { ok: false; message: string }
  | { ok: true; orderId: string }
> {
  const checkout = await loadCheckoutListing({
    listingId: input.listingId,
    quantity: input.quantity,
  });

  if (!checkout) {
    return { ok: false, message: "This meal is no longer available." };
  }

  const address = validateBaltimoreAddress({
    streetLine1: input.streetLine1,
    streetLine2: input.streetLine2,
    city: input.city,
    state: input.state,
    postalCode: input.postalCode,
  });

  if (!address.ok) {
    return { ok: false, message: "Enter a Baltimore street address." };
  }

  const tipCents = (() => {
    const trimmed = input.tipDollars.trim();
    if (!/^\d+(\.\d{1,2})?$/.test(trimmed)) {
      return 0;
    }
    const [dollars, cents = ""] = trimmed.split(".");
    return Number(dollars) * 100 + Number(cents.padEnd(2, "0"));
  })();

  if (tipCents <= 0) {
    return { ok: false, message: TIP_REQUIRED_COPY };
  }

  if (
    checkout.listing.allergenCodes.length > 0 &&
    !input.allergenAcknowledged
  ) {
    return { ok: false, message: "Acknowledge the allergen list to continue." };
  }

  let deliveryCents: number | null = 0;
  let deliveryQuoteId: string | null = null;
  let quoteSource: "stub" | "live" | null = null;
  let doordashQuoteCents: number | null = null;
  let uberQuoteCents: number | null = null;
  let scheduledPickupAt: Date | null = null;
  let pickupSnapshot: {
    streetLine1: string;
    streetLine2: string | null;
    city: string;
    state: string;
    postalCode: string;
  } | null = null;

  if (input.fulfillment === "delivery") {
    if (!input.deliveryProvider) {
      return { ok: false, message: "Choose DoorDash or Uber Eats." };
    }

    const quoted = await quoteListingDelivery({
      listingId: input.listingId,
      dropoff: {
        streetLine1: address.address.streetLine1,
        streetLine2: address.address.streetLine2 ?? "",
        city: address.address.city,
        state: address.address.state,
        postalCode: address.address.postalCode,
      },
    });

    if (!quoted.ok) {
      return { ok: false, message: quoted.reason };
    }

    doordashQuoteCents = selectedQuoteAmount(quoted.quotes, "doordash");
    uberQuoteCents = selectedQuoteAmount(quoted.quotes, "uber_eats");
    const selected = quoted.quotes.find(
      (quote) => quote.ok && quote.quote.provider === input.deliveryProvider,
    );

    if (!selected || !selected.ok) {
      return {
        ok: false,
        message: "Delivery is not available yet. You can still choose pickup.",
      };
    }

    deliveryCents = selected.quote.amountCents;
    deliveryQuoteId = selected.quote.quoteId;
    quoteSource = selected.quote.source;
    scheduledPickupAt = new Date(
      Date.now() + selected.quote.etaMinutes * 60 * 1000,
    );

    const kitchen = await prisma.broadcast.findUnique({
      where: { id: input.listingId },
      select: { kitchenId: true },
    });
    const { loadKitchenPickupAddress } = await import("./handoff");
    pickupSnapshot = kitchen
      ? await loadKitchenPickupAddress(kitchen.kitchenId)
      : null;
  }

  const foodSubtotalCents = checkout.listing.priceCents * checkout.quantity;
  const tax = await lookupTax({
    streetLine1: address.address.streetLine1,
    city: address.address.city,
    state: address.address.state,
    postalCode: address.address.postalCode,
    taxableCents: foodSubtotalCents,
  });

  const totals = checkoutTotals({
    priceCents: checkout.listing.priceCents,
    portions: checkout.quantity,
    kitchenFeeCents: checkout.listing.kitchenFeeCents,
    fulfillment: input.fulfillment,
    deliveryCents,
    tipCents,
    taxCents: tax.taxCents,
  });

  const hold = await prisma.portionHold.create({
    data: {
      broadcastId: input.listingId,
      claimerUserId: input.claimerUserId,
      portions: checkout.quantity,
      status: "checkout_hold",
      expiresAt: new Date(Date.now() + CHECKOUT_HOLD_MINUTES * 60 * 1000),
    },
  });

  const order = await prisma.order.create({
    data: {
      broadcastId: input.listingId,
      claimerUserId: input.claimerUserId,
      holdId: hold.id,
      portions: checkout.quantity,
      fulfillment: input.fulfillment,
      fulfillmentStreetLine1: address.address.streetLine1,
      fulfillmentStreetLine2: address.address.streetLine2,
      fulfillmentCity: address.address.city,
      fulfillmentState: address.address.state,
      fulfillmentPostalCode: address.address.postalCode,
      allergenAcknowledgedAt: input.allergenAcknowledged ? new Date() : null,
      paymentProcessor: "doordash",
      stripeFallbackEnabled: stripeFallbackEnabled(),
      paymentStatus: "blocked",
      status: "draft",
      deliveryProvider:
        input.fulfillment === "delivery" ? input.deliveryProvider : null,
      deliveryQuoteId,
      deliveryStatus: input.fulfillment === "delivery" ? "quoted" : null,
      quoteSource,
      scheduledPickupAt,
      kitchenHandoffStreetLine1: pickupSnapshot?.streetLine1 ?? null,
      kitchenHandoffStreetLine2: pickupSnapshot?.streetLine2 ?? null,
      kitchenHandoffCity: pickupSnapshot?.city ?? null,
      kitchenHandoffState: pickupSnapshot?.state ?? null,
      kitchenHandoffPostalCode: pickupSnapshot?.postalCode ?? null,
      checkoutSnapshot: {
        create: {
          foodSubtotalCents: totals.foodSubtotalCents,
          kitchenFeeCents: totals.kitchenFeeCents,
          deliveryCents: totals.deliveryCents,
          tipCents: totals.tipCents,
          taxCents: totals.taxCents,
          taxLocality: tax.locality,
          totalFeeCents: totals.totalFeeCents,
          totalCents: totals.totalCents,
          deliveryProvider:
            input.fulfillment === "delivery" ? input.deliveryProvider : null,
          deliveryQuoteId,
          doordashQuoteCents,
          uberQuoteCents,
          quoteSource,
        },
      },
    },
  });

  return { ok: true, orderId: order.id };
}
