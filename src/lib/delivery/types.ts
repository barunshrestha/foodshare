export type DeliveryProviderId = "doordash" | "uber_eats";
export type QuoteSource = "stub" | "live";

export type DeliveryAddress = {
  streetLine1: string;
  streetLine2: string | null;
  city: string;
  state: string;
  postalCode: string;
};

export type DeliveryQuoteRequest = {
  pickup: DeliveryAddress;
  dropoff: DeliveryAddress;
};

export type DeliveryQuote = {
  provider: DeliveryProviderId;
  amountCents: number;
  etaMinutes: number;
  quoteId: string;
  source: QuoteSource;
};

export type DeliveryQuoteResult =
  | { ok: true; quote: DeliveryQuote }
  | { ok: false; provider: DeliveryProviderId; reason: string };

export type PickupReadyRequest = {
  orderId: string;
  quoteId: string | null;
  pickup: DeliveryAddress;
  dropoff: DeliveryAddress;
  readyAt: Date;
};

export type PickupReadyResult = {
  ok: true;
  externalId: string;
  source: QuoteSource;
};

export type DeliveryAdapter = {
  provider: DeliveryProviderId;
  quote: (request: DeliveryQuoteRequest) => Promise<DeliveryQuoteResult>;
  notifyPickupReady: (
    request: PickupReadyRequest,
  ) => Promise<PickupReadyResult>;
};
