import type { MealPeriod } from "../broadcast/types";

export type ListingUnavailableReason = "expired" | "sold_out" | "closed";

export type PublicListingDetail = {
  id: string;
  title: string;
  mealPeriod: MealPeriod;
  photoUrls: string[];
  timeRemainingMs: number;
  windowEndsAtMs: number | null;
  freshnessLabel: string;
  freshnessTone: "fresh" | "expiring" | "urgent" | "expired";
  kitchen: {
    brandName: string;
    brandSlug: string;
    avatarUrl: string | null;
  };
  licenseBadge: "License uploaded" | null;
  inspectionLabel: string;
  neighborhoodPublic: string | null;
  distanceLabel: string | null;
  ingredientNames: string[];
  storeName: string | null;
  purchasedOn: string | null;
  allergenCodes: string[];
  noMajorAllergens: boolean;
  packagingItems: Array<{ label: string; attested: boolean }>;
  priceCents: number;
  kitchenFeeCents: number;
  remainingPortions: number;
  portionsMax: number;
  dietaryCodes: string[];
  orderable: boolean;
  unavailableReason: ListingUnavailableReason | null;
};

export type PublicListingDetailResult =
  | { status: "not_found" }
  | {
      status: "ok";
      listing: PublicListingDetail;
      allergenWarnings: string[];
    };
