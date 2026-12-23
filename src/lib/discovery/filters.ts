import { MEAL_PERIODS, type MealPeriod } from "../broadcast/types";
import {
  DISTANCE_FILTERS,
  TIME_FILTERS,
  type DiscoveryFilters,
  type DistanceFilter,
  type TimeFilter,
} from "./types";

function asList(value: string | string[] | undefined): string[] {
  if (!value) {
    return [];
  }

  return (Array.isArray(value) ? value : value.split(","))
    .map((item) => item.trim())
    .filter(Boolean);
}

export function parseDiscoveryFilters(
  searchParams: Record<string, string | string[] | undefined>,
): DiscoveryFilters {
  const categoryValue = Array.isArray(searchParams.category)
    ? searchParams.category[0]
    : searchParams.category;
  const category =
    categoryValue && MEAL_PERIODS.includes(categoryValue as MealPeriod)
      ? (categoryValue as MealPeriod)
      : "all";

  const distanceValue = Number(
    Array.isArray(searchParams.distance)
      ? searchParams.distance[0]
      : searchParams.distance,
  );
  const distanceMiles = DISTANCE_FILTERS.includes(distanceValue as DistanceFilter)
    ? (distanceValue as DistanceFilter)
    : null;

  const time = asList(searchParams.time).filter((value): value is TimeFilter =>
    TIME_FILTERS.includes(value as TimeFilter),
  );

  return {
    q: String(
      Array.isArray(searchParams.q) ? searchParams.q[0] : (searchParams.q ?? ""),
    ).trim(),
    category,
    dietary: asList(searchParams.diet),
    allergens: asList(searchParams.allergen),
    distanceMiles,
    time,
  };
}

export function discoveryFiltersAreActive(filters: DiscoveryFilters): boolean {
  return Boolean(
    filters.q ||
      filters.category !== "all" ||
      filters.dietary.length ||
      filters.allergens.length ||
      filters.distanceMiles ||
      filters.time.length,
  );
}

export function discoveryFilterCount(filters: DiscoveryFilters): number {
  return (
    (filters.q ? 1 : 0) +
    (filters.category !== "all" ? 1 : 0) +
    filters.dietary.length +
    filters.allergens.length +
    (filters.distanceMiles ? 1 : 0) +
    filters.time.length
  );
}
