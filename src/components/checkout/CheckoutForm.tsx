"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { formatUsd } from "@/lib/broadcast/types";
import {
  DELIVERY_UNAVAILABLE_COPY,
  PAYMENT_UNAVAILABLE_COPY,
  STRIPE_FALLBACK_COPY,
  TIP_REQUIRED_COPY,
} from "@/lib/checkout/copy";
import type { PublicListingDetail } from "@/lib/listing/types";
import {
  bodyClass,
  checkClass,
  errorClass,
  fieldClass,
  fieldsetClass,
  formClass,
  helperClass,
  inputClass,
  labelClass,
  pageClass,
  pageTitleClass,
  sectionTitleClass,
} from "@/lib/ui/classes";

type QuoteCard = {
  provider: "doordash" | "uber_eats";
  amountCents: number;
  etaMinutes: number;
  source: "stub" | "live";
};

export function CheckoutForm({
  listing,
  quantity,
  kitchenHasPickupAddress,
  stripeFallbackEnabled,
}: {
  listing: PublicListingDetail;
  quantity: number;
  kitchenHasPickupAddress: boolean;
  stripeFallbackEnabled: boolean;
}) {
  const router = useRouter();
  const [fulfillment, setFulfillment] = useState<"pickup" | "delivery">(
    "pickup",
  );
  const [provider, setProvider] = useState<"doordash" | "uber_eats" | null>(
    null,
  );
  const [streetLine1, setStreetLine1] = useState("");
  const [streetLine2, setStreetLine2] = useState("");
  const [city, setCity] = useState("Baltimore");
  const [state, setState] = useState("MD");
  const [postalCode, setPostalCode] = useState("21202");
  const [tipDollars, setTipDollars] = useState("2.00");
  const [acknowledged, setAcknowledged] = useState(
    listing.allergenCodes.length === 0,
  );
  const [quotes, setQuotes] = useState<QuoteCard[]>([]);
  const [taxCents, setTaxCents] = useState<number | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const selectedQuote = quotes.find((quote) => quote.provider === provider);
  const deliveryCents =
    fulfillment === "pickup" ? 0 : (selectedQuote?.amountCents ?? null);
  const foodSubtotalCents = listing.priceCents * quantity;
  const tipCents = Math.round(Number(tipDollars) * 100) || 0;
  const totalFeeCents =
    listing.kitchenFeeCents + (deliveryCents ?? 0) + Math.max(tipCents, 0);
  const totalCents =
    taxCents === null
      ? null
      : foodSubtotalCents + totalFeeCents + taxCents;

  const deliveryBlocked =
    fulfillment === "delivery" &&
    (!kitchenHasPickupAddress || quotes.length === 0);

  async function lookupTax() {
    const response = await fetch("/api/checkout/tax", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        streetLine1,
        city,
        state,
        postalCode,
        taxableCents: foodSubtotalCents,
      }),
    });
    const payload = (await response.json()) as { taxCents?: number };
    if (typeof payload.taxCents === "number") {
      setTaxCents(payload.taxCents);
    }
  }

  async function loadQuotes() {
    setBusy(true);
    setMessage(null);
    const response = await fetch("/api/checkout/quote", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        listingId: listing.id,
        dropoff: { streetLine1, streetLine2, city, state, postalCode },
      }),
    });
    const payload = (await response.json()) as {
      ok: boolean;
      quotes?: Array<
        | { ok: true; quote: QuoteCard }
        | { ok: false; provider: "doordash" | "uber_eats" }
      >;
      reason?: string;
    };
    setBusy(false);

    if (!payload.ok) {
      setQuotes([]);
      setFulfillment("pickup");
      setProvider(null);
      setMessage(payload.reason ?? DELIVERY_UNAVAILABLE_COPY);
      return;
    }

    const available = (payload.quotes ?? [])
      .filter((quote): quote is { ok: true; quote: QuoteCard } => quote.ok)
      .map((quote) => quote.quote);
    setQuotes(available);
    if (available.length === 0) {
      setFulfillment("pickup");
      setProvider(null);
      setMessage(DELIVERY_UNAVAILABLE_COPY);
      return;
    }

    setProvider(available[0]?.provider ?? null);
    await lookupTax();
  }

  async function submit() {
    setBusy(true);
    setMessage(null);
    const response = await fetch("/api/checkout/place", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        listingId: listing.id,
        quantity,
        fulfillment,
        deliveryProvider: fulfillment === "delivery" ? provider : null,
        streetLine1,
        streetLine2,
        city,
        state,
        postalCode,
        tipDollars,
        allergenAcknowledged: acknowledged,
      }),
    });
    const payload = (await response.json()) as {
      ok: boolean;
      orderId?: string;
      message?: string;
    };
    setBusy(false);

    if (!payload.ok || !payload.orderId) {
      setMessage(payload.message ?? "Checkout could not be saved.");
      return;
    }

    router.push(`/orders/${payload.orderId}`);
  }

  const allergenText = useMemo(() => {
    if (listing.allergenCodes.length === 0) {
      return "No major allergens declared";
    }
    return listing.allergenCodes.join(", ");
  }, [listing.allergenCodes]);

  return (
    <form
      className={`${pageClass} ${formClass} pb-24`}
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
    >
      <h1 className={pageTitleClass}>Checkout</h1>
      <p className={bodyClass}>
        {listing.title} · {quantity} · {listing.kitchen.brandName}
      </p>

      <fieldset className={fieldsetClass}>
        <legend className={labelClass}>Fulfillment</legend>
        <label className={checkClass}>
          <input
            type="radio"
            name="fulfillment"
            checked={fulfillment === "pickup"}
            onChange={() => {
              setFulfillment("pickup");
              setProvider(null);
            }}
          />
          Pickup
        </label>
        <label className={checkClass}>
          <input
            type="radio"
            name="fulfillment"
            checked={fulfillment === "delivery"}
            onChange={() => setFulfillment("delivery")}
          />
          Delivery
        </label>
      </fieldset>

      <div className={`${fieldsetClass} gap-3`}>
        <div className={fieldClass}>
          <label className={labelClass} htmlFor="checkout-street">
            Street address
          </label>
          <input
            id="checkout-street"
            className={inputClass}
            value={streetLine1}
            onChange={(event) => setStreetLine1(event.target.value)}
            autoComplete="address-line1"
          />
        </div>
        <div className={fieldClass}>
          <label className={labelClass} htmlFor="checkout-street2">
            Apartment, suite, or unit
          </label>
          <input
            id="checkout-street2"
            className={inputClass}
            value={streetLine2}
            onChange={(event) => setStreetLine2(event.target.value)}
            autoComplete="address-line2"
          />
        </div>
        <div className={fieldClass}>
          <label className={labelClass} htmlFor="checkout-city">
            City
          </label>
          <input
            id="checkout-city"
            className={inputClass}
            value={city}
            onChange={(event) => setCity(event.target.value)}
          />
        </div>
        <div className={fieldClass}>
          <label className={labelClass} htmlFor="checkout-state">
            State
          </label>
          <input
            id="checkout-state"
            className={inputClass}
            value={state}
            onChange={(event) => setState(event.target.value)}
          />
        </div>
        <div className={fieldClass}>
          <label className={labelClass} htmlFor="checkout-zip">
            ZIP
          </label>
          <input
            id="checkout-zip"
            className={`${inputClass} fs-numeric`}
            value={postalCode}
            onChange={(event) => setPostalCode(event.target.value)}
          />
        </div>
        <Button
          type="button"
          variant="secondary"
          loading={busy && fulfillment === "delivery"}
          onClick={() => {
            void lookupTax();
            if (fulfillment === "delivery") {
              void loadQuotes();
            }
          }}
        >
          {fulfillment === "delivery" ? "Get delivery quotes" : "Look up tax"}
        </Button>
      </div>

      {fulfillment === "delivery" ? (
        <div className={`${fieldsetClass} gap-3`}>
          <h2 className={sectionTitleClass}>Delivery provider</h2>
          {quotes.map((quote) => (
            <label key={quote.provider} className={checkClass}>
              <input
                type="radio"
                name="provider"
                checked={provider === quote.provider}
                onChange={() => setProvider(quote.provider)}
              />
              {quote.provider === "doordash" ? "DoorDash" : "Uber Eats"} ·{" "}
              {formatUsd(quote.amountCents)} · {quote.etaMinutes} min
              {quote.source === "stub" ? " · estimate" : ""}
            </label>
          ))}
          {deliveryBlocked ? (
            <p className={helperClass}>{DELIVERY_UNAVAILABLE_COPY}</p>
          ) : null}
        </div>
      ) : null}

      <div className={fieldClass}>
        <label className={labelClass} htmlFor="checkout-tip">
          Tip
        </label>
        <input
          id="checkout-tip"
          className={`${inputClass} fs-numeric`}
          value={tipDollars}
          onChange={(event) => setTipDollars(event.target.value)}
        />
      </div>
      {tipCents <= 0 ? <p className={errorClass}>{TIP_REQUIRED_COPY}</p> : null}

      <section
        className="flex flex-col gap-2 rounded-card bg-ink p-4 text-ink-inverse"
        aria-labelledby="checkout-allergens"
      >
        <h2 id="checkout-allergens" className="m-0 text-section">
          Allergens
        </h2>
        <p className="m-0">{allergenText}</p>
        {listing.allergenCodes.length > 0 ? (
          <label className="flex items-start gap-2">
            <input
              type="checkbox"
              checked={acknowledged}
              onChange={(event) => setAcknowledged(event.target.checked)}
            />
            I understand the allergen list.
          </label>
        ) : null}
      </section>

      <section className="flex flex-col gap-2">
        <p className="m-0 fs-numeric">Food {formatUsd(foodSubtotalCents)}</p>
        <p className="m-0 fs-numeric">
          Kitchen fee {formatUsd(listing.kitchenFeeCents)}
        </p>
        <p className="m-0 fs-numeric">
          Delivery{" "}
          {deliveryCents === null ? "—" : formatUsd(deliveryCents)}
        </p>
        <p className="m-0 fs-numeric">Tip {formatUsd(Math.max(tipCents, 0))}</p>
        <p className="m-0 fs-numeric">
          Tax {taxCents === null ? "—" : formatUsd(taxCents)}
        </p>
        <p className="m-0 fs-numeric">
          Total {totalCents === null ? "—" : formatUsd(totalCents)}
        </p>
      </section>

      {stripeFallbackEnabled ? (
        <p className={helperClass}>{STRIPE_FALLBACK_COPY}</p>
      ) : null}
      <p className={helperClass}>{PAYMENT_UNAVAILABLE_COPY}</p>
      {message ? (
        <p className={errorClass} role="alert">
          {message}
        </p>
      ) : null}

      <Button
        className="w-full"
        type="submit"
        loading={busy}
        disabled={busy || tipCents <= 0}
      >
        Save checkout
      </Button>
    </form>
  );
}
