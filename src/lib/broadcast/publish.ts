import { prisma } from "../db";
import { parseBroadcastWindowMinutes } from "../config/broadcast";
import { getBroadcastActivePortions } from "../domain/active-portions-query";
import { DomainRuleError } from "../domain/errors";
import { assertPublishReady } from "../domain/publish";
import { kitchenCanPublishPaidBroadcast } from "../kitchen/publish-gate";
import { PUBLISH_BLOCKED_WITHOUT_LICENSE } from "../kitchen/types";
import {
  saveBroadcastDraftForKitchen,
  toBroadcastDraftView,
  type BroadcastDraftFields,
} from "./draft";
import {
  remainingPortions,
  timeRemainingMs,
  windowHasEnded,
  publishedWindowFrom,
} from "./window";
import type { OwnedBroadcastView } from "./types";

const ownedBroadcastInclude = {
  photos: { orderBy: { sortOrder: "asc" as const } },
  allergens: true,
  dietaryTags: true,
  checklistItems: { orderBy: { sortOrder: "asc" as const } },
  ingredients: { orderBy: { sortOrder: "asc" as const } },
  receipts: { orderBy: { createdAt: "desc" as const }, take: 1 },
};

export async function expireBroadcastIfWindowEnded(broadcastId: string) {
  const broadcast = await prisma.broadcast.findUnique({
    where: { id: broadcastId },
    select: { id: true, status: true, windowEndsAt: true },
  });

  if (
    broadcast?.status === "published" &&
    windowHasEnded(broadcast.windowEndsAt)
  ) {
    return prisma.broadcast.update({
      where: { id: broadcast.id },
      data: { status: "expired" },
    });
  }

  return broadcast;
}

export async function getKitchenBroadcasts(kitchenId: string) {
  const broadcasts = await prisma.broadcast.findMany({
    where: { kitchenId },
    orderBy: { updatedAt: "desc" },
    select: { id: true },
  });

  await Promise.all(
    broadcasts.map((broadcast) => expireBroadcastIfWindowEnded(broadcast.id)),
  );

  return prisma.broadcast.findMany({
    where: { kitchenId },
    orderBy: { updatedAt: "desc" },
    include: ownedBroadcastInclude,
  });
}

export async function getOwnedBroadcast(
  kitchenId: string,
  broadcastId: string,
): Promise<OwnedBroadcastView | null> {
  await expireBroadcastIfWindowEnded(broadcastId);

  const broadcast = await prisma.broadcast.findFirst({
    where: { id: broadcastId, kitchenId },
    include: ownedBroadcastInclude,
  });

  if (!broadcast) {
    return null;
  }

  const activePortions = await getBroadcastActivePortions(broadcast.id);

  return {
    ...toBroadcastDraftView(broadcast),
    status: broadcast.status,
    neighborhoodPublic: broadcast.neighborhoodPublic,
    remainingPortions: remainingPortions(broadcast.portionsMax, activePortions),
    timeRemainingMs: timeRemainingMs(broadcast.windowEndsAt),
    windowStartsAt: broadcast.windowStartsAt?.toISOString() ?? null,
    windowEndsAt: broadcast.windowEndsAt?.toISOString() ?? null,
  };
}

export async function publishBroadcastForKitchen(input: {
  kitchenId: string;
  fields: BroadcastDraftFields;
  now?: Date;
}): Promise<
  | { ok: true; broadcastId: string }
  | { ok: false; message: string; fieldErrors?: Record<string, string> }
> {
  const canPublish = await kitchenCanPublishPaidBroadcast(input.kitchenId);
  if (!canPublish) {
    return { ok: false, message: PUBLISH_BLOCKED_WITHOUT_LICENSE };
  }

  const saved = await saveBroadcastDraftForKitchen({
    kitchenId: input.kitchenId,
    fields: input.fields,
  });
  if (!saved.ok) {
    return {
      ok: false,
      message: "Fix the highlighted fields and try again.",
      fieldErrors: saved.fieldErrors,
    };
  }

  const kitchen = await prisma.kitchen.findUnique({
    where: { id: input.kitchenId },
  });
  const broadcast = await prisma.broadcast.findFirst({
    where: { id: saved.broadcastId, kitchenId: input.kitchenId },
    include: ownedBroadcastInclude,
  });

  if (!kitchen || !broadcast) {
    return { ok: false, message: "Broadcast not found." };
  }

  const now = input.now ?? new Date();
  const parsedDuration = parseBroadcastWindowMinutes(
    input.fields.windowDurationMinutes ?? broadcast.windowDurationMinutes,
  );
  if (!parsedDuration.ok) {
    return {
      ok: false,
      message: parsedDuration.message,
      fieldErrors: { windowDurationMinutes: parsedDuration.message },
    };
  }

  const window = publishedWindowFrom(now, parsedDuration.minutes);
  const licenseUploadCount = await prisma.licenseUpload.count({
    where: { kitchenId: kitchen.id },
  });

  try {
    if (broadcast.title.trim().length < 3) {
      throw new DomainRuleError("Enter a dish name between 3 and 60 characters.");
    }

    assertPublishReady({
      licenseUploadCount,
      photoCount: broadcast.photos.length,
      priceCents: broadcast.priceCents,
      kitchenFeeCents: broadcast.kitchenFeeCents,
      portionsMax: broadcast.portionsMax,
      ingredients: broadcast.ingredients.map((ingredient) => ({
        name: ingredient.name,
        storeName: ingredient.storeName,
        purchasedOn: ingredient.purchasedOn,
      })),
      packagingChecklistComplete: broadcast.packagingChecklistComplete,
      allergensDeclared: broadcast.allergensDeclared,
      allergenCount: broadcast.allergens.length,
      noMajorAllergens: broadcast.noMajorAllergens,
      kitchenAddress:
        kitchen.streetLine1 && kitchen.city && kitchen.state && kitchen.postalCode
          ? {
              streetLine1: kitchen.streetLine1,
              streetLine2: kitchen.streetLine2 ?? undefined,
              city: kitchen.city,
              state: kitchen.state,
              postalCode: kitchen.postalCode,
            }
          : null,
      windowStartsAt: window.windowStartsAt,
      windowEndsAt: window.windowEndsAt,
      windowDurationMinutes: parsedDuration.minutes,
    });
  } catch (error) {
    return {
      ok: false,
      message:
        error instanceof DomainRuleError
          ? error.message
          : "Could not publish this meal.",
    };
  }

  await prisma.broadcast.update({
    where: { id: broadcast.id },
    data: {
      status: "published",
      publishedAt: now,
      windowStartsAt: window.windowStartsAt,
      windowEndsAt: window.windowEndsAt,
      windowDurationMinutes: parsedDuration.minutes,
      neighborhoodPublic: kitchen.neighborhoodPublic,
      latitude: kitchen.latitude,
      longitude: kitchen.longitude,
    },
  });

  return { ok: true, broadcastId: broadcast.id };
}

export function toPublicBroadcastPayload(broadcast: {
  title: string;
  mealPeriod: string;
  priceCents: number;
  kitchenFeeCents: number | null;
  portionsMax: number;
  neighborhoodPublic: string | null;
  remainingPortions: number;
  legalName?: string | null;
  streetLine1?: string | null;
  ocrText?: string | null;
  storageKey?: string | null;
}) {
  return {
    title: broadcast.title,
    mealPeriod: broadcast.mealPeriod,
    priceCents: broadcast.priceCents,
    kitchenFeeCents: broadcast.kitchenFeeCents,
    portionsMax: broadcast.portionsMax,
    neighborhoodPublic: broadcast.neighborhoodPublic,
    remainingPortions: broadcast.remainingPortions,
  };
}
