export function intersectAllergens(
  listingAllergens: string[],
  claimerExclusions: string[],
): string[] {
  const listing = new Set(listingAllergens);
  return [...new Set(claimerExclusions)].filter((code) => listing.has(code));
}

export function clampListingQuantity(
  quantity: number,
  remainingPortions: number,
): number {
  if (!Number.isInteger(quantity) || quantity < 1) {
    return remainingPortions > 0 ? 1 : 0;
  }

  if (remainingPortions <= 0) {
    return 0;
  }

  return Math.min(quantity, remainingPortions);
}

export function listingIsOrderable(input: {
  status: string;
  priceCents: number;
  kitchenFeeCents: number | null;
  windowEnded: boolean;
  remainingPortions: number;
}): boolean {
  return (
    input.status === "published" &&
    input.priceCents > 0 &&
    input.kitchenFeeCents !== null &&
    !input.windowEnded &&
    input.remainingPortions > 0
  );
}
