"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  ALLERGEN_OPTIONS,
  DIETARY_OPTIONS,
  NO_MAJOR_ALLERGENS_LABEL,
  formatUsd,
  mealPeriodLabel,
} from "@/lib/broadcast/types";
import { formatTimeRemaining } from "@/lib/broadcast/window";
import { cn } from "@/lib/cn";
import { clampListingQuantity } from "@/lib/listing/allergens";
import { remainingCountdownMs } from "@/lib/listing/countdown";
import type { PublicListingDetail } from "@/lib/listing/types";
import { buttonVariants } from "@/components/ui/button-variants";
import {
  freshnessBadgeClass,
  metaClass,
  overlayBadgeClass,
  pageClass,
} from "@/lib/ui/classes";

function allergenLabel(code: string): string {
  return ALLERGEN_OPTIONS.find((option) => option.code === code)?.label ?? code;
}

function dietaryLabel(code: string): string {
  return DIETARY_OPTIONS.find((option) => option.code === code)?.label ?? code;
}

const stepperButtonClass =
  "inline-flex min-h-11 items-center rounded-pill border border-border bg-canvas px-4 text-ink disabled:bg-surface-strong disabled:text-ink-tertiary";

export function ListingDetail({
  listing,
  allergenWarnings,
}: {
  listing: PublicListingDetail;
  allergenWarnings: string[];
}) {
  const [photoIndex, setPhotoIndex] = useState(0);
  const [quantity, setQuantity] = useState(
    listing.remainingPortions > 0 ? 1 : 0,
  );
  const [acknowledged, setAcknowledged] = useState(false);
  const [photoFailed, setPhotoFailed] = useState(false);
  const [remainingMs, setRemainingMs] = useState(listing.timeRemainingMs);
  const expiredNow = remainingMs <= 0;

  useEffect(() => {
    if (!listing.windowEndsAtMs) {
      return;
    }

    const timer = window.setInterval(() => {
      setRemainingMs(remainingCountdownMs(listing.windowEndsAtMs, Date.now()));
    }, 1000);

    return () => window.clearInterval(timer);
  }, [listing.windowEndsAtMs]);
  const needsAck = allergenWarnings.length > 0;
  const canCheckout =
    listing.orderable && !expiredNow && (!needsAck || acknowledged);
  const photoUrl = listing.photoUrls[photoIndex] ?? null;
  const checkoutHref = `/checkout/${listing.id}?quantity=${clampListingQuantity(
    quantity,
    listing.remainingPortions,
  )}`;

  const allergenText = useMemo(() => {
    if (listing.allergenCodes.length === 0) {
      return listing.noMajorAllergens
        ? NO_MAJOR_ALLERGENS_LABEL
        : "No allergens declared";
    }

    return listing.allergenCodes.map(allergenLabel).join(", ");
  }, [listing.allergenCodes, listing.noMajorAllergens]);

  const badgeTone = expiredNow ? "expired" : listing.freshnessTone;

  return (
    <article className={`${pageClass} gap-4 pb-24 md:max-w-[720px]`}>
      <p className={metaClass}>
        <Link href="/">Back to meals</Link>
      </p>

      <div className="relative">
        {photoUrl && !photoFailed ? (
          // Public listing photos stay gated on a discoverable paid broadcast.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            className="aspect-video w-full rounded-card bg-surface-strong object-cover"
            src={photoUrl}
            alt=""
            onError={() => setPhotoFailed(true)}
          />
        ) : (
          <div className="aspect-video w-full rounded-card bg-surface-strong" />
        )}
        <span className={cn(overlayBadgeClass, freshnessBadgeClass[badgeTone])}>
          {expiredNow ? "No longer available" : listing.freshnessLabel}
        </span>
      </div>

      {listing.photoUrls.length > 1 ? (
        <div className="flex items-center gap-2" aria-label="More photos">
          {listing.photoUrls.map((url, index) => (
            <button
              key={url}
              type="button"
              className={cn(
                stepperButtonClass,
                index === photoIndex && "border-primary bg-primary-tint",
              )}
              aria-pressed={index === photoIndex}
              onClick={() => {
                setPhotoIndex(index);
                setPhotoFailed(false);
              }}
            >
              Photo {index + 1}
            </button>
          ))}
        </div>
      ) : null}

      <header className="flex flex-col gap-2">
        <h1 className="m-0 text-display text-ink">{listing.title}</h1>
        <p className={metaClass}>
          {mealPeriodLabel(listing.mealPeriod)}
          {listing.neighborhoodPublic ? ` · ${listing.neighborhoodPublic}` : ""}
          {listing.distanceLabel ? ` · ${listing.distanceLabel}` : ""}
        </p>
        <p className={`${metaClass} fs-numeric`}>
          {expiredNow ? "0 min left" : formatTimeRemaining(remainingMs)}
        </p>
      </header>

      <section className="flex flex-row items-center gap-2" aria-labelledby="kitchen-heading">
        <h2 id="kitchen-heading" className="sr-only">
          Kitchen
        </h2>
        {listing.kitchen.avatarUrl ? (
          // Public kitchen avatars are served by brand slug.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            className="size-12 rounded-pill bg-surface-strong object-cover"
            src={listing.kitchen.avatarUrl}
            alt=""
          />
        ) : (
          <div
            className="grid size-12 place-items-center rounded-pill bg-surface-strong"
            aria-hidden="true"
          >
            {listing.kitchen.brandName.slice(0, 1).toUpperCase()}
          </div>
        )}
        <div>
          <Link href={`/kitchens/${listing.kitchen.brandSlug}`}>
            {listing.kitchen.brandName}
          </Link>
          <p className={metaClass}>
            {listing.licenseBadge ? (
              <span className="mr-2 font-semibold text-fresh">
                {listing.licenseBadge}
              </span>
            ) : null}
            <span>{listing.inspectionLabel}</span>
          </p>
        </div>
      </section>

      {listing.dietaryCodes.length > 0 ? (
        <p className={metaClass}>
          {listing.dietaryCodes.map(dietaryLabel).join(" · ")}
        </p>
      ) : null}

      <section className="flex flex-col gap-2" aria-labelledby="ingredients-heading">
        <h2 id="ingredients-heading" className="m-0 text-section text-ink">
          Ingredients
        </h2>
        <ul className="m-0 pl-5">
          {listing.ingredientNames.map((name) => (
            <li key={name}>{name}</li>
          ))}
        </ul>
        <p className={metaClass}>
          {listing.storeName ?? "Store not listed"}
          {listing.purchasedOn ? ` · Purchased ${listing.purchasedOn}` : ""}
        </p>
      </section>

      <section
        className="flex flex-col gap-2 rounded-card bg-ink p-4 text-ink-inverse"
        aria-labelledby="allergens-heading"
      >
        <h2 id="allergens-heading" className="m-0 text-section">
          Allergens
        </h2>
        <p className="m-0">{allergenText}</p>
      </section>

      {needsAck ? (
        <section
          className="flex flex-col gap-2 rounded-card bg-urgent-tint p-4 text-urgent"
          role="alert"
        >
          <h2 className="m-0 text-section">Allergen warning</h2>
          <p className="m-0">
            This meal lists {allergenWarnings.map(allergenLabel).join(", ")},
            which matches a saved exclusion.
          </p>
          <label className="flex items-start gap-2">
            <input
              type="checkbox"
              checked={acknowledged}
              onChange={(event) => setAcknowledged(event.target.checked)}
            />
            I understand and still want to continue to checkout.
          </label>
        </section>
      ) : null}

      <section className="flex flex-col gap-2" aria-labelledby="packaging-heading">
        <h2 id="packaging-heading" className="m-0 text-section text-ink">
          Packaging and utensils
        </h2>
        <ul className="m-0 pl-5">
          {listing.packagingItems.map((item) => (
            <li key={item.label}>
              {item.label}
              {item.attested ? "" : " · not confirmed"}
            </li>
          ))}
        </ul>
      </section>

      <section className="flex flex-col gap-2" aria-labelledby="price-heading">
        <h2 id="price-heading" className="m-0 text-section text-ink">
          Price
        </h2>
        <p className="m-0 fs-numeric">Food {formatUsd(listing.priceCents)}</p>
        <p className="m-0 fs-numeric">
          Kitchen fee {formatUsd(listing.kitchenFeeCents)}
        </p>
        <p className="m-0 fs-numeric">
          {listing.remainingPortions} of {listing.portionsMax} portions left
        </p>
      </section>

      {listing.orderable && !expiredNow ? (
        <div className="flex items-center gap-2">
          <button
            className={stepperButtonClass}
            type="button"
            onClick={() =>
              setQuantity((current) =>
                clampListingQuantity(current - 1, listing.remainingPortions),
              )
            }
            disabled={quantity <= 1}
          >
            Decrease quantity
          </button>
          <span className="fs-numeric">{quantity}</span>
          <button
            className={stepperButtonClass}
            type="button"
            onClick={() =>
              setQuantity((current) =>
                clampListingQuantity(current + 1, listing.remainingPortions),
              )
            }
            disabled={quantity >= listing.remainingPortions}
          >
            Increase quantity
          </button>
        </div>
      ) : (
        <p className="m-0" role="status">
          This meal is no longer available to order.
        </p>
      )}

      <div className="sticky bottom-0 bg-canvas py-3">
        {canCheckout ? (
          <Link
            className={cn(buttonVariants({ variant: "primary" }), "w-full")}
            href={checkoutHref}
          >
            Continue to checkout
          </Link>
        ) : (
          <button
            className={cn(buttonVariants({ variant: "primary" }), "w-full")}
            type="button"
            disabled
          >
            Continue to checkout
          </button>
        )}
      </div>
    </article>
  );
}

export function ListingDetailSkeleton() {
  return (
    <div className={`${pageClass} gap-4 md:max-w-[720px]`} aria-busy="true">
      <div className="aspect-video w-full rounded-card bg-surface-strong" />
      <div className="h-4 w-[70%] rounded-pill bg-surface-strong" />
      <div className="h-4 w-[40%] rounded-pill bg-surface-strong" />
    </div>
  );
}

export function ListingNotFound() {
  return (
    <div className={pageClass}>
      <h1 className="m-0 text-title text-ink">Meal not found</h1>
      <p className="m-0 text-body text-ink">This listing is not available.</p>
      <Link href="/">Back to meals</Link>
    </div>
  );
}
