import type {
  DeliveryProviderId,
  DeliveryQuoteRequest,
  DeliveryQuoteResult,
  PickupReadyRequest,
  PickupReadyResult,
} from "./types";
import type { ProviderEnv } from "./env";

async function postJson(
  env: ProviderEnv,
  path: string,
  body: unknown,
): Promise<unknown> {
  const response = await fetch(new URL(path, env.url), {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.key}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    throw new Error("Delivery provider request failed.");
  }

  return response.json();
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === "object"
    ? (value as Record<string, unknown>)
    : null;
}

export async function liveQuote(
  provider: DeliveryProviderId,
  env: ProviderEnv,
  request: DeliveryQuoteRequest,
): Promise<DeliveryQuoteResult> {
  try {
    const payload = asRecord(
      await postJson(env, "/quotes", {
        pickup: request.pickup,
        dropoff: request.dropoff,
      }),
    );
    const amountCents = Number(payload?.amountCents);
    const etaMinutes = Number(payload?.etaMinutes);
    const quoteId = String(payload?.quoteId ?? "");

    if (!Number.isInteger(amountCents) || amountCents < 0 || !quoteId) {
      return { ok: false, provider, reason: "Quote response was incomplete." };
    }

    return {
      ok: true,
      quote: {
        provider,
        amountCents,
        etaMinutes: Number.isFinite(etaMinutes) ? etaMinutes : 0,
        quoteId,
        source: "live",
      },
    };
  } catch {
    return { ok: false, provider, reason: "Quote request failed." };
  }
}

export async function liveNotifyPickupReady(
  provider: DeliveryProviderId,
  env: ProviderEnv,
  request: PickupReadyRequest,
): Promise<PickupReadyResult> {
  const payload = asRecord(
    await postJson(env, "/ready", {
      orderId: request.orderId,
      quoteId: request.quoteId,
      pickup: request.pickup,
      dropoff: request.dropoff,
      readyAt: request.readyAt.toISOString(),
    }),
  );

  return {
    ok: true,
    externalId: String(payload?.externalId ?? `${provider}-${request.orderId}`),
    source: "live",
  };
}
