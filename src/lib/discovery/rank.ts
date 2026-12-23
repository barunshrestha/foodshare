import { mealPeriodLabel, type MealPeriod } from "../broadcast/types";
import type { DiscoveryFilters, PublicDiscoveryCard } from "./types";

const ENDING_SOON_MS = 15 * 60 * 1000;

export function rankDiscoveryCards(
  cards: PublicDiscoveryCard[],
): PublicDiscoveryCard[] {
  return [...cards].sort((left, right) => {
    const leftOpen = left.timeRemainingMs > 0 ? 0 : 1;
    const rightOpen = right.timeRemainingMs > 0 ? 0 : 1;
    if (leftOpen !== rightOpen) {
      return leftOpen - rightOpen;
    }

    if (left.distanceMiles !== right.distanceMiles) {
      return left.distanceMiles - right.distanceMiles;
    }

    if (left.timeRemainingMs !== right.timeRemainingMs) {
      return right.timeRemainingMs - left.timeRemainingMs;
    }

    const leftLicense = left.licenseBadge ? 0 : 1;
    const rightLicense = right.licenseBadge ? 0 : 1;
    if (leftLicense !== rightLicense) {
      return leftLicense - rightLicense;
    }

    if (left.ratingAvg !== right.ratingAvg) {
      return right.ratingAvg - left.ratingAvg;
    }

    return right.publishedAtMs - left.publishedAtMs;
  });
}

export function cardMatchesSearch(
  card: PublicDiscoveryCard,
  query: string,
): boolean {
  if (!query) {
    return true;
  }

  const haystack = [
    card.title,
    mealPeriodLabel(card.mealPeriod as MealPeriod),
    card.mealPeriod,
    ...card.dietaryCodes,
  ]
    .join(" ")
    .toLowerCase();

  return haystack.includes(query.toLowerCase());
}

export function applyDiscoveryFilters(
  cards: PublicDiscoveryCard[],
  filters: DiscoveryFilters,
): PublicDiscoveryCard[] {
  return cards.filter((card) => {
    if (filters.category !== "all" && card.mealPeriod !== filters.category) {
      return false;
    }

    if (
      filters.dietary.length > 0 &&
      !filters.dietary.every((code) => card.dietaryCodes.includes(code))
    ) {
      return false;
    }

    if (
      filters.allergens.length > 0 &&
      filters.allergens.some((code) => card.allergenCodes.includes(code))
    ) {
      return false;
    }

    if (
      filters.distanceMiles !== null &&
      card.distanceMiles > filters.distanceMiles
    ) {
      return false;
    }

    if (filters.time.includes("open_now") && card.timeRemainingMs <= 0) {
      return false;
    }

    if (
      filters.time.includes("ending_soon") &&
      card.timeRemainingMs > ENDING_SOON_MS
    ) {
      return false;
    }

    return cardMatchesSearch(card, filters.q);
  });
}
