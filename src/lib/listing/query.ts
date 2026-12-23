import { prisma } from "../db";
import { LICENSE_UPLOADED_BADGE } from "../domain/money";
import { getBroadcastActivePortions } from "../domain/active-portions-query";
import { inspectionStatusLabel } from "../kitchen/types";
import {
  remainingPortions,
  timeRemainingMs,
  windowHasEnded,
} from "../broadcast/window";
import { expireBroadcastIfWindowEnded } from "../broadcast/publish";
import { distanceMiles, formatDistanceMiles } from "../discovery/distance";
import { freshnessBadge } from "../discovery/freshness";
import type { DiscoveryLocation } from "../discovery/types";
import { intersectAllergens, listingIsOrderable } from "./allergens";
import type {
  ListingUnavailableReason,
  PublicListingDetail,
  PublicListingDetailResult,
} from "./types";

function toNumber(value: { toString(): string } | number | null): number | null {
  if (value === null) {
    return null;
  }

  const parsed = Number(value.toString());
  return Number.isFinite(parsed) ? parsed : null;
}

function formatPurchaseDate(value: Date): string {
  return value.toISOString().slice(0, 10);
}

function unavailableReason(input: {
  status: string;
  windowEnded: boolean;
  remainingPortions: number;
}): ListingUnavailableReason | null {
  if (input.status === "closed") {
    return "closed";
  }

  if (input.windowEnded || input.status === "expired") {
    return "expired";
  }

  if (input.remainingPortions <= 0) {
    return "sold_out";
  }

  return null;
}

export async function loadPublicListingDetail(input: {
  id: string;
  location: DiscoveryLocation | null;
  claimerExclusions?: string[];
  now?: Date;
}): Promise<PublicListingDetailResult> {
  const broadcast = await prisma.broadcast.findUnique({
    where: { id: input.id },
    include: {
      photos: { orderBy: { sortOrder: "asc" } },
      allergens: true,
      dietaryTags: true,
      checklistItems: { orderBy: { sortOrder: "asc" } },
      ingredients: { orderBy: { sortOrder: "asc" } },
      receipts: { orderBy: { createdAt: "desc" }, take: 1 },
      kitchen: {
        include: {
          licenseUploads: { select: { id: true } },
        },
      },
    },
  });

  if (!broadcast || broadcast.status === "draft" || broadcast.status === "hidden") {
    return { status: "not_found" };
  }

  if (broadcast.priceCents <= 0 || broadcast.kitchenFeeCents === null) {
    return { status: "not_found" };
  }

  const now = input.now ?? new Date();
  if (windowHasEnded(broadcast.windowEndsAt, now)) {
    await expireBroadcastIfWindowEnded(broadcast.id);
  }

  const status = windowHasEnded(broadcast.windowEndsAt, now)
    ? "expired"
    : broadcast.status;
  const activePortions = await getBroadcastActivePortions(broadcast.id);
  const portionsLeft = remainingPortions(broadcast.portionsMax, activePortions);
  const windowEnded = windowHasEnded(broadcast.windowEndsAt, now);
  const remainingMs = timeRemainingMs(broadcast.windowEndsAt, now);
  const orderable = listingIsOrderable({
    status,
    priceCents: broadcast.priceCents,
    kitchenFeeCents: broadcast.kitchenFeeCents,
    windowEnded,
    remainingPortions: portionsLeft,
  });
  const freshness = orderable
    ? freshnessBadge(remainingMs)
    : { label: "No longer available", tone: "expired" as const };

  const lat =
    toNumber(broadcast.latitude) ?? toNumber(broadcast.kitchen.latitude);
  const lng =
    toNumber(broadcast.longitude) ?? toNumber(broadcast.kitchen.longitude);
  const distanceLabel =
    input.location?.inBaltimore && lat !== null && lng !== null
      ? formatDistanceMiles(distanceMiles(input.location, { lat, lng }))
      : null;

  const receipt = broadcast.receipts[0] ?? null;
  const listing: PublicListingDetail = {
    id: broadcast.id,
    title: broadcast.title,
    mealPeriod: broadcast.mealPeriod,
    photoUrls: broadcast.photos.map(
      (photo) => `/api/broadcast/public-photo/${photo.id}`,
    ),
    timeRemainingMs: remainingMs,
    windowEndsAtMs: broadcast.windowEndsAt?.getTime() ?? null,
    freshnessLabel: freshness.label,
    freshnessTone: freshness.tone,
    kitchen: {
      brandName: broadcast.kitchen.brandName,
      brandSlug: broadcast.kitchen.brandSlug,
      avatarUrl: broadcast.kitchen.avatarStorageKey
        ? `/api/kitchen/avatar/${broadcast.kitchen.brandSlug}`
        : null,
    },
    licenseBadge:
      broadcast.kitchen.licenseUploads.length > 0
        ? LICENSE_UPLOADED_BADGE
        : null,
    inspectionLabel: inspectionStatusLabel(broadcast.kitchen.inspectionStatus),
    neighborhoodPublic:
      broadcast.neighborhoodPublic ?? broadcast.kitchen.neighborhoodPublic,
    distanceLabel,
    ingredientNames: broadcast.ingredients.map((ingredient) => ingredient.name),
    storeName: receipt?.storeName ?? null,
    purchasedOn: receipt ? formatPurchaseDate(receipt.purchasedOn) : null,
    allergenCodes: broadcast.allergens.map((allergen) => allergen.allergenCode),
    noMajorAllergens: broadcast.noMajorAllergens,
    packagingItems: broadcast.checklistItems.map((item) => ({
      label: item.label,
      attested: item.attested,
    })),
    priceCents: broadcast.priceCents,
    kitchenFeeCents: broadcast.kitchenFeeCents,
    remainingPortions: portionsLeft,
    portionsMax: broadcast.portionsMax,
    dietaryCodes: broadcast.dietaryTags.map((tag) => tag.dietaryCode),
    orderable,
    unavailableReason: orderable
      ? null
      : unavailableReason({
          status,
          windowEnded,
          remainingPortions: portionsLeft,
        }),
  };

  return {
    status: "ok",
    listing,
    allergenWarnings: intersectAllergens(
      listing.allergenCodes,
      input.claimerExclusions ?? [],
    ),
  };
}
