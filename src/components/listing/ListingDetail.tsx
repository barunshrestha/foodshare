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
import { clampListingQuantity } from "@/lib/listing/allergens";
import { remainingCountdownMs } from "@/lib/listing/countdown";
import type { PublicListingDetail } from "@/lib/listing/types";
import styles from "./listing.module.css";

function allergenLabel(code: string): string {
  return ALLERGEN_OPTIONS.find((option) => option.code === code)?.label ?? code;
}

function dietaryLabel(code: string): string {
  return DIETARY_OPTIONS.find((option) => option.code === code)?.label ?? code;
}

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

  return (
    <article className={`fs-page ${styles.page}`}>
      <p className={styles.back}>
        <Link href="/">Back to meals</Link>
      </p>

      <div className={styles.hero}>
        {photoUrl && !photoFailed ? (
          // Public listing photos stay gated on a discoverable paid broadcast.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            className={styles.photo}
            src={photoUrl}
            alt=""
            onError={() => setPhotoFailed(true)}
          />
        ) : (
          <div className={styles.photo} />
        )}
        <span className={`${styles.badge} ${styles[listing.freshnessTone]}`}>
          {expiredNow ? "No longer available" : listing.freshnessLabel}
        </span>
      </div>

      {listing.photoUrls.length > 1 ? (
        <div className={styles.thumbs} aria-label="More photos">
          {listing.photoUrls.map((url, index) => (
            <button
              key={url}
              type="button"
              className={styles.thumb}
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

      <header className={styles.header}>
        <h1 className={styles.title}>{listing.title}</h1>
        <p className={styles.meta}>
          {mealPeriodLabel(listing.mealPeriod)}
          {listing.neighborhoodPublic ? ` · ${listing.neighborhoodPublic}` : ""}
          {listing.distanceLabel ? ` · ${listing.distanceLabel}` : ""}
        </p>
        <p className={`${styles.countdown} fs-numeric`}>
          {expiredNow ? "0 min left" : formatTimeRemaining(remainingMs)}
        </p>
      </header>

      <section className={styles.brand} aria-labelledby="kitchen-heading">
        <h2 id="kitchen-heading" className="sr-only">
          Kitchen
        </h2>
        {listing.kitchen.avatarUrl ? (
          // Public kitchen avatars are served by brand slug.
          // eslint-disable-next-line @next/next/no-img-element
          <img className={styles.avatar} src={listing.kitchen.avatarUrl} alt="" />
        ) : (
          <div className={styles.avatar} aria-hidden="true">
            {listing.kitchen.brandName.slice(0, 1).toUpperCase()}
          </div>
        )}
        <div>
          <Link href={`/kitchens/${listing.kitchen.brandSlug}`}>
            {listing.kitchen.brandName}
          </Link>
          <p className={styles.badges}>
            {listing.licenseBadge ? (
              <span className={styles.license}>{listing.licenseBadge}</span>
            ) : null}
            <span>{listing.inspectionLabel}</span>
          </p>
        </div>
      </section>

      {listing.dietaryCodes.length > 0 ? (
        <p className={styles.meta}>
          {listing.dietaryCodes.map(dietaryLabel).join(" · ")}
        </p>
      ) : null}

      <section className={styles.block} aria-labelledby="ingredients-heading">
        <h2 id="ingredients-heading">Ingredients</h2>
        <ul>
          {listing.ingredientNames.map((name) => (
            <li key={name}>{name}</li>
          ))}
        </ul>
        <p className={styles.meta}>
          {listing.storeName ?? "Store not listed"}
          {listing.purchasedOn ? ` · Purchased ${listing.purchasedOn}` : ""}
        </p>
      </section>

      <section className={styles.allergens} aria-labelledby="allergens-heading">
        <h2 id="allergens-heading">Allergens</h2>
        <p>{allergenText}</p>
      </section>

      {needsAck ? (
        <section className={styles.warning} role="alert">
          <h2>Allergen warning</h2>
          <p>
            This meal lists {allergenWarnings.map(allergenLabel).join(", ")},
            which matches a saved exclusion.
          </p>
          <label className={styles.ack}>
            <input
              type="checkbox"
              checked={acknowledged}
              onChange={(event) => setAcknowledged(event.target.checked)}
            />
            I understand and still want to continue to checkout.
          </label>
        </section>
      ) : null}

      <section className={styles.block} aria-labelledby="packaging-heading">
        <h2 id="packaging-heading">Packaging and utensils</h2>
        <ul>
          {listing.packagingItems.map((item) => (
            <li key={item.label}>
              {item.label}
              {item.attested ? "" : " · not confirmed"}
            </li>
          ))}
        </ul>
      </section>

      <section className={styles.block} aria-labelledby="price-heading">
        <h2 id="price-heading">Price</h2>
        <p className="fs-numeric">Food {formatUsd(listing.priceCents)}</p>
        <p className="fs-numeric">
          Kitchen fee {formatUsd(listing.kitchenFeeCents)}
        </p>
        <p className="fs-numeric">
          {listing.remainingPortions} of {listing.portionsMax} portions left
        </p>
      </section>

      {listing.orderable && !expiredNow ? (
        <div className={styles.stepper}>
          <button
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
        <p className={styles.unavailable} role="status">
          This meal is no longer available to order.
        </p>
      )}

      <div className={styles.ctaBar}>
        {canCheckout ? (
          <Link className={styles.cta} href={checkoutHref}>
            Continue to checkout
          </Link>
        ) : (
          <button className={styles.cta} type="button" disabled>
            Continue to checkout
          </button>
        )}
      </div>
    </article>
  );
}

export function ListingDetailSkeleton() {
  return (
    <div className={`fs-page ${styles.page}`} aria-busy="true">
      <div className={styles.photo} />
      <div className={styles.skelTitle} />
      <div className={styles.skelMeta} />
    </div>
  );
}

export function ListingNotFound() {
  return (
    <div className="fs-page">
      <h1>Meal not found</h1>
      <p>This listing is not available.</p>
      <Link href="/">Back to meals</Link>
    </div>
  );
}
