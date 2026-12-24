export const MEAL_PERIODS = [
  "breakfast",
  "lunch",
  "dinner",
  "late_night",
] as const;

export type MealPeriod = (typeof MEAL_PERIODS)[number];

export const DIETARY_OPTIONS = [
  { code: "vegetarian", label: "Vegetarian" },
  { code: "vegan", label: "Vegan" },
  { code: "gluten_free", label: "Gluten-free" },
  { code: "dairy_free", label: "Dairy-free" },
  { code: "nut_free", label: "Nut-free" },
  { code: "halal", label: "Halal" },
  { code: "kosher", label: "Kosher" },
] as const;

export type DietaryCode = (typeof DIETARY_OPTIONS)[number]["code"];

export const ALLERGEN_OPTIONS = [
  { code: "peanuts", label: "Peanuts" },
  { code: "tree_nuts", label: "Tree nuts" },
  { code: "dairy", label: "Dairy" },
  { code: "eggs", label: "Eggs" },
  { code: "soy", label: "Soy" },
  { code: "wheat", label: "Wheat" },
  { code: "fish", label: "Fish" },
  { code: "shellfish", label: "Shellfish" },
  { code: "sesame", label: "Sesame" },
] as const;

export const CHECKLIST_LABELS = [
  "Food is packed for handoff",
  "Utensils are included or marked not needed",
  "Allergens on the listing match the meal",
  "Pickup instructions stay private until a later handoff story",
] as const;

export const NO_MAJOR_ALLERGENS_LABEL = "No major allergens declared";

export type BroadcastActionState = {
  status: "idle" | "success" | "error";
  message: string;
  fieldErrors?: Record<string, string>;
  broadcastId?: string;
};

export type BroadcastDraftView = {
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
  allergenCodes: string[];
  dietaryCodes: string[];
  ingredientNames: string[];
  checklistAttested: boolean[];
  photoIds: string[];
  receipt: {
    id: string;
    entryMethod: "upload" | "manual";
    storeName: string;
    purchasedOn: string;
    hasFile: boolean;
  } | null;
};

export type OwnedBroadcastView = BroadcastDraftView & {
  status: "draft" | "published" | "closed" | "hidden" | "expired";
  neighborhoodPublic: string | null;
  remainingPortions: number;
  timeRemainingMs: number;
  windowStartsAt: string | null;
  windowEndsAt: string | null;
};

export function dollarsToCents(value: string): number | null {
  const trimmed = value.trim();
  if (!trimmed) {
    return null;
  }

  if (!/^\d+(\.\d{1,2})?$/.test(trimmed)) {
    return null;
  }

  const [dollars, cents = ""] = trimmed.split(".");
  return Number(dollars) * 100 + Number(cents.padEnd(2, "0"));
}

export function centsToDollars(cents: number | null): string {
  if (cents === null) {
    return "";
  }

  return (cents / 100).toFixed(2);
}

export function formatUsd(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`;
}

export const FORBIDDEN_BROADCAST_COPY = [
  "Approved",
  "Verified",
  "free listing",
  "free food",
] as const;

export function containsForbiddenBroadcastCopy(text: string): boolean {
  return FORBIDDEN_BROADCAST_COPY.some((phrase) =>
    text.toLowerCase().includes(phrase.toLowerCase()),
  );
}

export function mealPeriodLabel(period: MealPeriod): string {
  if (period === "late_night") {
    return "Late night";
  }

  return period.slice(0, 1).toUpperCase() + period.slice(1);
}
