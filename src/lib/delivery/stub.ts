import type {
  DeliveryProviderId,
  DeliveryQuoteRequest,
  DeliveryQuoteResult,
  PickupReadyRequest,
  PickupReadyResult,
} from "./types";

const STUB_QUOTES: Record<DeliveryProviderId, { amountCents: number; etaMinutes: number }> =
  {
    doordash: { amountCents: 499, etaMinutes: 28 },
    uber_eats: { amountCents: 549, etaMinutes: 32 },
  };

export const stubWebhookLog: Array<{
  provider: DeliveryProviderId;
  orderId: string;
  readyAt: string;
}> = [];

function quoteIdFor(
  provider: DeliveryProviderId,
  request: DeliveryQuoteRequest,
): string {
  return `stub-${provider}-${request.dropoff.postalCode}-${request.pickup.postalCode}`;
}

export async function stubQuote(
  provider: DeliveryProviderId,
  request: DeliveryQuoteRequest,
): Promise<DeliveryQuoteResult> {
  const stub = STUB_QUOTES[provider];
  return {
    ok: true,
    quote: {
      provider,
      amountCents: stub.amountCents,
      etaMinutes: stub.etaMinutes,
      quoteId: quoteIdFor(provider, request),
      source: "stub",
    },
  };
}

export async function stubNotifyPickupReady(
  provider: DeliveryProviderId,
  request: PickupReadyRequest,
): Promise<PickupReadyResult> {
  stubWebhookLog.push({
    provider,
    orderId: request.orderId,
    readyAt: request.readyAt.toISOString(),
  });

  return {
    ok: true,
    externalId: `stub-dispatch-${provider}-${request.orderId}`,
    source: "stub",
  };
}
