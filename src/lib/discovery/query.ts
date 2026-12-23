import { prisma } from "../db";
import { LICENSE_UPLOADED_BADGE } from "../domain/money";
import { getBroadcastActivePortions } from "../domain/active-portions-query";
import { publicPayloadContainsPrivateIdentity } from "../identity";
import { remainingPortions, timeRemainingMs, windowHasEnded } from "../broadcast/window";
import { expireBroadcastIfWindowEnded } from "../broadcast/publish";
import { saveKitchenCoordinates } from "../kitchen/profile";
import { decimalCoordinate } from "../geo/geocode";
import { distanceMiles, formatDistanceMiles } from "./distance";
import { freshnessBadge } from "./freshness";
import { jitterPublicPin } from "./jitter";
import { applyDiscoveryFilters, rankDiscoveryCards } from "./rank";
import type {
  DiscoveryFeedResult,
  DiscoveryFilters,
  DiscoveryLocation,
  PublicDiscoveryCard,
} from "./types";
import { OUTSIDE_BALTIMORE_MESSAGE } from "./baltimore-gate";

function toNumber(value: { toString(): string } | number | null): number | null {
  if (value === null) {
    return null;
  }

  const parsed = Number(value.toString());
  return Number.isFinite(parsed) ? parsed : null;
}

async function ensureBroadcastPoint(broadcast: {
  id: string;
  latitude: { toString(): string } | null;
  longitude: { toString(): string } | null;
  kitchen: {
    id: string;
    latitude: { toString(): string } | null;
    longitude: { toString(): string } | null;
    streetLine1: string | null;
    city: string | null;
    state: string | null;
    postalCode: string | null;
  };
}): Promise<{ lat: number; lng: number } | null> {
  const existingLat = toNumber(broadcast.latitude) ?? toNumber(broadcast.kitchen.latitude);
  const existingLng =
    toNumber(broadcast.longitude) ?? toNumber(broadcast.kitchen.longitude);
  if (existingLat !== null && existingLng !== null) {
    return { lat: existingLat, lng: existingLng };
  }

  if (
    !broadcast.kitchen.streetLine1 ||
    !broadcast.kitchen.city ||
    !broadcast.kitchen.state ||
    !broadcast.kitchen.postalCode
  ) {
    return null;
  }

  const saved = await saveKitchenCoordinates(broadcast.kitchen.id, {
    streetLine1: broadcast.kitchen.streetLine1,
    city: broadcast.kitchen.city,
    state: broadcast.kitchen.state,
    postalCode: broadcast.kitchen.postalCode,
  });
  if (!saved) {
    return null;
  }

  await prisma.broadcast.update({
    where: { id: broadcast.id },
    data: {
      latitude: decimalCoordinate(saved.lat),
      longitude: decimalCoordinate(saved.lng),
    },
  });

  return saved;
}

export function publicDiscoveryCardOmitsPrivateFields(
  card: PublicDiscoveryCard,
): boolean {
  return !publicPayloadContainsPrivateIdentity(
    card as unknown as Record<string, unknown>,
  );
}

export async function loadDiscoveryFeed(input: {
  location: DiscoveryLocation | null;
  filters: DiscoveryFilters;
  now?: Date;
}): Promise<DiscoveryFeedResult> {
  if (!input.location) {
    return { status: "location_empty" };
  }

  if (!input.location.inBaltimore) {
    return {
      status: "outside_baltimore",
      message: OUTSIDE_BALTIMORE_MESSAGE,
    };
  }

  const now = input.now ?? new Date();
  const published = await prisma.broadcast.findMany({
    where: {
      status: "published",
      priceCents: { gt: 0 },
    },
    include: {
      photos: { orderBy: { sortOrder: "asc" }, take: 1 },
      allergens: true,
      dietaryTags: true,
      kitchen: {
        include: {
          licenseUploads: { select: { id: true } },
        },
      },
    },
  });

  const cards: PublicDiscoveryCard[] = [];

  for (const broadcast of published) {
    if (windowHasEnded(broadcast.windowEndsAt, now)) {
      await expireBroadcastIfWindowEnded(broadcast.id);
      continue;
    }

    if (broadcast.kitchenFeeCents === null) {
      continue;
    }

    const activePortions = await getBroadcastActivePortions(broadcast.id);
    const portionsLeft = remainingPortions(broadcast.portionsMax, activePortions);
    if (portionsLeft <= 0) {
      continue;
    }

    const point = await ensureBroadcastPoint(broadcast);
    if (!point) {
      continue;
    }

    const remainingMs = timeRemainingMs(broadcast.windowEndsAt, now);
    const miles = distanceMiles(input.location, point);
    const freshness = freshnessBadge(remainingMs);
    const photoId = broadcast.photos[0]?.id ?? null;

    const card: PublicDiscoveryCard = {
      id: broadcast.id,
      title: broadcast.title,
      mealPeriod: broadcast.mealPeriod,
      photoUrl: photoId ? `/api/broadcast/public-photo/${photoId}` : null,
      priceCents: broadcast.priceCents,
      kitchenFeeCents: broadcast.kitchenFeeCents,
      remainingPortions: portionsLeft,
      timeRemainingMs: remainingMs,
      distanceMiles: miles,
      distanceLabel: formatDistanceMiles(miles),
      neighborhoodPublic: broadcast.neighborhoodPublic,
      dietaryCodes: broadcast.dietaryTags.map((tag) => tag.dietaryCode),
      allergenCodes: broadcast.allergens.map((allergen) => allergen.allergenCode),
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
      ratingAvg: Number(broadcast.kitchen.ratingAvg),
      publishedAtMs: broadcast.publishedAt?.getTime() ?? 0,
      freshnessLabel: freshness.label,
      freshnessTone: freshness.tone,
      publicPin: jitterPublicPin(broadcast.id, point),
    };

    cards.push(card);
  }

  return {
    status: "ok",
    cards: applyDiscoveryFilters(rankDiscoveryCards(cards), input.filters),
  };
}

export async function getDiscoverableBroadcastPhoto(photoId: string) {
  const photo = await prisma.broadcastPhoto.findUnique({
    where: { id: photoId },
    include: {
      broadcast: {
        select: {
          id: true,
          status: true,
          priceCents: true,
          windowEndsAt: true,
          portionsMax: true,
        },
      },
    },
  });

  if (!photo) {
    return null;
  }

  if (
    photo.broadcast.status !== "published" ||
    photo.broadcast.priceCents <= 0 ||
    windowHasEnded(photo.broadcast.windowEndsAt)
  ) {
    return null;
  }

  const activePortions = await getBroadcastActivePortions(photo.broadcast.id);
  if (remainingPortions(photo.broadcast.portionsMax, activePortions) <= 0) {
    return null;
  }

  return { storageKey: photo.storageKey };
}
