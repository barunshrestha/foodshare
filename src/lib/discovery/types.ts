import type { MealPeriod } from "../broadcast/types";

export const DISTANCE_FILTERS = [0.5, 1, 2, 5] as const;
export type DistanceFilter = (typeof DISTANCE_FILTERS)[number];

export const TIME_FILTERS = ["open_now", "ending_soon"] as const;
export type TimeFilter = (typeof TIME_FILTERS)[number];

export type DiscoveryFilters = {
  q: string;
  category: MealPeriod | "all";
  dietary: string[];
  allergens: string[];
  distanceMiles: DistanceFilter | null;
  time: TimeFilter[];
};

export type DiscoveryLocation = {
  label: string;
  lat: number;
  lng: number;
  inBaltimore: boolean;
};

export type PublicDiscoveryCard = {
  id: string;
  title: string;
  mealPeriod: MealPeriod;
  photoUrl: string | null;
  priceCents: number;
  kitchenFeeCents: number;
  remainingPortions: number;
  timeRemainingMs: number;
  distanceMiles: number;
  distanceLabel: string;
  neighborhoodPublic: string | null;
  dietaryCodes: string[];
  allergenCodes: string[];
  kitchen: {
    brandName: string;
    brandSlug: string;
    avatarUrl: string | null;
  };
  licenseBadge: "License uploaded" | null;
  ratingAvg: number;
  publishedAtMs: number;
  freshnessLabel: string;
  freshnessTone: "fresh" | "expiring" | "urgent";
  publicPin: { lat: number; lng: number };
};

export type DiscoveryFeedResult =
  | { status: "location_empty" }
  | { status: "outside_baltimore"; message: string }
  | { status: "ok"; cards: PublicDiscoveryCard[] };
