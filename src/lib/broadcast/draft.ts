import { prisma } from "../db";
import { parseBroadcastWindowMinutes } from "../config/broadcast";
import { assertKitchenFee, assertPaidPrice } from "../domain/money";
import { DomainRuleError } from "../domain/errors";
import {
  ALLERGEN_OPTIONS,
  CHECKLIST_LABELS,
  DIETARY_OPTIONS,
  MEAL_PERIODS,
  dollarsToCents,
  type BroadcastDraftView,
  type MealPeriod,
} from "./types";

export type BroadcastDraftFields = {
  broadcastId: string;
  title: string;
  mealPeriod: string;
  foodPrice: string;
  kitchenFee: string;
  portionsMax: string;
  windowDurationMinutes?: string;
  pickupInstructionsPrivate: string;
  ingredientNames: string[];
  allergenCodes: string[];
  dietaryCodes: string[];
  noMajorAllergens: boolean;
  checklistAttested: boolean[];
  storeName: string;
  purchasedOn: string;
};

export function readBroadcastDraftFields(
  formData: FormData,
): BroadcastDraftFields {
  return {
    broadcastId: String(formData.get("broadcastId") ?? ""),
    title: String(formData.get("title") ?? ""),
    mealPeriod: String(formData.get("mealPeriod") ?? ""),
    foodPrice: String(formData.get("foodPrice") ?? ""),
    kitchenFee: String(formData.get("kitchenFee") ?? ""),
    portionsMax: String(formData.get("portionsMax") ?? ""),
    windowDurationMinutes: String(formData.get("windowDurationMinutes") ?? ""),
    pickupInstructionsPrivate: String(
      formData.get("pickupInstructionsPrivate") ?? "",
    ),
    ingredientNames: formData
      .getAll("ingredientName")
      .map((value) => String(value).trim())
      .filter(Boolean),
    allergenCodes: formData.getAll("allergenCode").map((value) => String(value)),
    dietaryCodes: formData.getAll("dietaryCode").map((value) => String(value)),
    noMajorAllergens: formData.get("noMajorAllergens") === "on",
    checklistAttested: CHECKLIST_LABELS.map(
      (_, index) => formData.get(`checklist-${index}`) === "on",
    ),
    storeName: String(formData.get("storeName") ?? ""),
    purchasedOn: String(formData.get("purchasedOn") ?? ""),
  };
}

export function validateBroadcastDraftFields(fields: BroadcastDraftFields): {
  ok: true;
  title: string;
  mealPeriod: MealPeriod;
  priceCents: number;
  kitchenFeeCents: number | null;
  portionsMax: number;
  windowDurationMinutes: number;
  pickupInstructionsPrivate: string | null;
  ingredientNames: string[];
  allergenCodes: string[];
  dietaryCodes: string[];
  noMajorAllergens: boolean;
  allergensDeclared: boolean;
  checklistAttested: boolean[];
  packagingChecklistComplete: boolean;
  storeName: string | null;
  purchasedOn: Date | null;
} | {
  ok: false;
  fieldErrors: Record<string, string>;
} {
  const fieldErrors: Record<string, string> = {};
  const title = fields.title.trim();
  const mealPeriod = fields.mealPeriod as MealPeriod;
  const priceCents = dollarsToCents(fields.foodPrice);
  const kitchenFeeCents =
    fields.kitchenFee.trim() === "" ? null : dollarsToCents(fields.kitchenFee);
  const portionsMax = Number(fields.portionsMax);
  const parsedDuration = parseBroadcastWindowMinutes(fields.windowDurationMinutes);

  if (title.length < 3 || title.length > 60) {
    fieldErrors.title = "Enter a dish name between 3 and 60 characters.";
  }

  if (!MEAL_PERIODS.includes(mealPeriod)) {
    fieldErrors.mealPeriod = "Choose a meal period.";
  }

  try {
    if (priceCents === null) {
      throw new DomainRuleError("Food price must be greater than 0 cents.");
    }
    assertPaidPrice(priceCents);
  } catch {
    fieldErrors.foodPrice = "Food price must be greater than $0.";
  }

  if (fields.kitchenFee.trim() !== "") {
    try {
      if (kitchenFeeCents === null) {
        throw new DomainRuleError("Kitchen fee cannot be negative.");
      }
      assertKitchenFee(kitchenFeeCents);
    } catch {
      fieldErrors.kitchenFee = "Kitchen fee must be $0 or more.";
    }
  }

  if (!Number.isInteger(portionsMax) || portionsMax < 1) {
    fieldErrors.portionsMax = "Max portions must be at least 1.";
  }

  if (!parsedDuration.ok) {
    fieldErrors.windowDurationMinutes = parsedDuration.message;
  }

  const allowedAllergens = new Set(ALLERGEN_OPTIONS.map((option) => option.code));
  const allergenCodes = fields.allergenCodes.filter((code) =>
    allowedAllergens.has(code as (typeof ALLERGEN_OPTIONS)[number]["code"]),
  );
  const allowedDietary = new Set(DIETARY_OPTIONS.map((option) => option.code));
  const dietaryCodes = fields.dietaryCodes.filter((code) =>
    allowedDietary.has(code as (typeof DIETARY_OPTIONS)[number]["code"]),
  );

  if (fields.noMajorAllergens && allergenCodes.length > 0) {
    fieldErrors.allergens =
      "Choose listed allergens or No major allergens declared, not both.";
  }

  let purchasedOn: Date | null = null;
  if (fields.purchasedOn.trim()) {
    purchasedOn = new Date(`${fields.purchasedOn.trim()}T00:00:00.000Z`);
    if (Number.isNaN(purchasedOn.getTime())) {
      fieldErrors.purchasedOn = "Enter a valid purchase date.";
      purchasedOn = null;
    }
  }

  if (Object.keys(fieldErrors).length > 0) {
    return { ok: false, fieldErrors };
  }

  const allergensDeclared =
    fields.noMajorAllergens || allergenCodes.length > 0;

  return {
    ok: true,
    title,
    mealPeriod,
    priceCents: priceCents as number,
    kitchenFeeCents,
    portionsMax,
    windowDurationMinutes: parsedDuration.ok ? parsedDuration.minutes : 0,
    pickupInstructionsPrivate: fields.pickupInstructionsPrivate.trim() || null,
    ingredientNames: fields.ingredientNames,
    allergenCodes: fields.noMajorAllergens ? [] : allergenCodes,
    dietaryCodes,
    noMajorAllergens: fields.noMajorAllergens,
    allergensDeclared,
    checklistAttested: fields.checklistAttested,
    packagingChecklistComplete: fields.checklistAttested.every(Boolean),
    storeName: fields.storeName.trim() || null,
    purchasedOn,
  };
}

function toDateInput(value: Date | null): string {
  return value ? value.toISOString().slice(0, 10) : "";
}

export async function getLatestDraft(kitchenId: string) {
  return prisma.broadcast.findFirst({
    where: { kitchenId, status: "draft" },
    orderBy: { updatedAt: "desc" },
    include: broadcastDraftInclude,
  });
}

const broadcastDraftInclude = {
  photos: { orderBy: { sortOrder: "asc" as const } },
  allergens: true,
  dietaryTags: true,
  checklistItems: { orderBy: { sortOrder: "asc" as const } },
  ingredients: { orderBy: { sortOrder: "asc" as const } },
  receipts: { orderBy: { createdAt: "desc" as const }, take: 1 },
};

export function toBroadcastDraftView(broadcast: {
  id: string;
  title: string;
  mealPeriod: MealPeriod;
  priceCents: number;
  kitchenFeeCents: number | null;
  portionsMax: number;
  windowDurationMinutes: number | null;
  pickupInstructionsPrivate: string | null;
  allergensDeclared: boolean;
  noMajorAllergens: boolean;
  photos: { id: string }[];
  allergens: { allergenCode: string }[];
  dietaryTags: { dietaryCode: string }[];
  checklistItems: { attested: boolean }[];
  ingredients: { name: string }[];
  receipts: {
    id: string;
    entryMethod: "upload" | "manual";
    storeName: string;
    purchasedOn: Date;
    storageKey: string | null;
  }[];
}): BroadcastDraftView {
  const receipt = broadcast.receipts[0] ?? null;

  return {
    id: broadcast.id,
    title: broadcast.title,
    mealPeriod: broadcast.mealPeriod,
    priceCents: broadcast.priceCents,
    kitchenFeeCents: broadcast.kitchenFeeCents,
    portionsMax: broadcast.portionsMax,
    windowDurationMinutes: broadcast.windowDurationMinutes,
    pickupInstructionsPrivate: broadcast.pickupInstructionsPrivate,
    allergensDeclared: broadcast.allergensDeclared,
    noMajorAllergens: broadcast.noMajorAllergens,
    allergenCodes: broadcast.allergens.map((allergen) => allergen.allergenCode),
    dietaryCodes: broadcast.dietaryTags.map((tag) => tag.dietaryCode),
    ingredientNames: broadcast.ingredients.map((ingredient) => ingredient.name),
    checklistAttested: CHECKLIST_LABELS.map(
      (_, index) => broadcast.checklistItems[index]?.attested ?? false,
    ),
    photoIds: broadcast.photos.map((photo) => photo.id),
    receipt: receipt
      ? {
          id: receipt.id,
          entryMethod: receipt.entryMethod,
          storeName: receipt.storeName,
          purchasedOn: toDateInput(receipt.purchasedOn),
          hasFile: Boolean(receipt.storageKey),
        }
      : null,
  };
}

export async function saveBroadcastDraftForKitchen(input: {
  kitchenId: string;
  fields: BroadcastDraftFields;
}): Promise<
  | { ok: true; broadcastId: string }
  | { ok: false; fieldErrors: Record<string, string> }
> {
  const validated = validateBroadcastDraftFields(input.fields);
  if (!validated.ok) {
    return validated;
  }

  const existing = input.fields.broadcastId
    ? await prisma.broadcast.findFirst({
        where: {
          id: input.fields.broadcastId,
          kitchenId: input.kitchenId,
          status: "draft",
        },
      })
    : await getLatestDraft(input.kitchenId);

  const broadcast = existing
    ? await prisma.broadcast.update({
        where: { id: existing.id },
        data: {
          title: validated.title,
          mealPeriod: validated.mealPeriod,
          priceCents: validated.priceCents,
          kitchenFeeCents: validated.kitchenFeeCents,
          portionsMax: validated.portionsMax,
          windowDurationMinutes: validated.windowDurationMinutes,
          pickupInstructionsPrivate: validated.pickupInstructionsPrivate,
          allergensDeclared: validated.allergensDeclared,
          noMajorAllergens: validated.noMajorAllergens,
          packagingChecklistComplete: validated.packagingChecklistComplete,
        },
      })
    : await prisma.broadcast.create({
        data: {
          kitchenId: input.kitchenId,
          title: validated.title,
          mealPeriod: validated.mealPeriod,
          priceCents: validated.priceCents,
          kitchenFeeCents: validated.kitchenFeeCents,
          portionsMax: validated.portionsMax,
          windowDurationMinutes: validated.windowDurationMinutes,
          pickupInstructionsPrivate: validated.pickupInstructionsPrivate,
          allergensDeclared: validated.allergensDeclared,
          noMajorAllergens: validated.noMajorAllergens,
          packagingChecklistComplete: validated.packagingChecklistComplete,
        },
      });

  await prisma.broadcastAllergen.deleteMany({ where: { broadcastId: broadcast.id } });
  if (validated.allergenCodes.length > 0) {
    await prisma.broadcastAllergen.createMany({
      data: validated.allergenCodes.map((allergenCode) => ({
        broadcastId: broadcast.id,
        allergenCode,
      })),
    });
  }

  await prisma.broadcastDietaryTag.deleteMany({
    where: { broadcastId: broadcast.id },
  });
  if (validated.dietaryCodes.length > 0) {
    await prisma.broadcastDietaryTag.createMany({
      data: validated.dietaryCodes.map((dietaryCode) => ({
        broadcastId: broadcast.id,
        dietaryCode,
      })),
    });
  }

  await prisma.broadcastChecklistItem.deleteMany({
    where: { broadcastId: broadcast.id },
  });
  await prisma.broadcastChecklistItem.createMany({
    data: CHECKLIST_LABELS.map((label, index) => ({
      broadcastId: broadcast.id,
      label,
      attested: validated.checklistAttested[index] ?? false,
      sortOrder: index,
    })),
  });

  const receipt =
    validated.storeName && validated.purchasedOn
      ? await upsertManualOrExistingReceipt({
          kitchenId: input.kitchenId,
          broadcastId: broadcast.id,
          storeName: validated.storeName,
          purchasedOn: validated.purchasedOn,
        })
      : await prisma.receipt.findFirst({
          where: { broadcastId: broadcast.id },
          orderBy: { createdAt: "desc" },
        });

  await prisma.ingredient.deleteMany({ where: { broadcastId: broadcast.id } });
  if (validated.ingredientNames.length > 0) {
    await prisma.ingredient.createMany({
      data: validated.ingredientNames.map((name, index) => ({
        broadcastId: broadcast.id,
        receiptId: receipt?.id ?? null,
        name,
        sortOrder: index,
        storeName: receipt?.storeName ?? validated.storeName,
        purchasedOn: receipt?.purchasedOn ?? validated.purchasedOn,
      })),
    });
  }

  return { ok: true, broadcastId: broadcast.id };
}

async function upsertManualOrExistingReceipt(input: {
  kitchenId: string;
  broadcastId: string;
  storeName: string;
  purchasedOn: Date;
}) {
  const existing = await prisma.receipt.findFirst({
    where: { broadcastId: input.broadcastId },
    orderBy: { createdAt: "desc" },
  });

  if (existing) {
    return prisma.receipt.update({
      where: { id: existing.id },
      data: {
        storeName: input.storeName,
        purchasedOn: input.purchasedOn,
      },
    });
  }

  return prisma.receipt.create({
    data: {
      kitchenId: input.kitchenId,
      broadcastId: input.broadcastId,
      entryMethod: "manual",
      storeName: input.storeName,
      purchasedOn: input.purchasedOn,
    },
  });
}

export async function requireOwnedDraft(kitchenId: string, broadcastId: string) {
  return prisma.broadcast.findFirst({
    where: { id: broadcastId, kitchenId, status: "draft" },
  });
}
