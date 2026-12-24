import {
  validateBaltimoreAddress,
  type BaltimoreAddressInput,
} from "../baltimore-address";
import { DomainRuleError } from "./errors";
import { assertKitchenFee, assertPaidPrice } from "./money";
import { assertPublishedWindow } from "./windows";

export type PublishIngredient = {
  name: string;
  storeName: string | null;
  purchasedOn: Date | null;
};

export type PublishReadyInput = {
  licenseUploadCount: number;
  photoCount: number;
  priceCents: number;
  kitchenFeeCents: number | null;
  portionsMax: number;
  ingredients: PublishIngredient[];
  packagingChecklistComplete: boolean;
  allergensDeclared: boolean;
  allergenCount: number;
  noMajorAllergens: boolean;
  kitchenAddress: BaltimoreAddressInput | null;
  windowStartsAt: Date | null;
  windowEndsAt: Date | null;
  windowDurationMinutes?: number;
};

export function assertPublishReady(input: PublishReadyInput): void {
  if (input.licenseUploadCount < 1) {
    throw new DomainRuleError("Upload a license before publishing.");
  }

  if (input.photoCount < 1) {
    throw new DomainRuleError("Add at least one food photo before publishing.");
  }

  assertPaidPrice(input.priceCents);
  assertKitchenFee(input.kitchenFeeCents);

  if (!Number.isInteger(input.portionsMax) || input.portionsMax < 1) {
    throw new DomainRuleError("Max portions must be at least 1.");
  }

  if (input.ingredients.length < 1) {
    throw new DomainRuleError("Add at least one ingredient before publishing.");
  }

  for (const ingredient of input.ingredients) {
    if (!ingredient.name.trim()) {
      throw new DomainRuleError("Each ingredient needs a name.");
    }

    if (!ingredient.storeName?.trim() || !ingredient.purchasedOn) {
      throw new DomainRuleError(
        "Each ingredient needs a store and purchase date from a receipt.",
      );
    }
  }

  if (!input.packagingChecklistComplete) {
    throw new DomainRuleError(
      "Complete the packaging and utensils checklist before publishing.",
    );
  }

  const allergensReady =
    input.allergensDeclared &&
    (input.noMajorAllergens || input.allergenCount > 0);

  if (!allergensReady) {
    throw new DomainRuleError(
      "Declare allergens or explicitly state that the meal has no major allergens.",
    );
  }

  if (!input.kitchenAddress) {
    throw new DomainRuleError("Add a Baltimore kitchen address before publishing.");
  }

  const address = validateBaltimoreAddress(input.kitchenAddress);
  if (!address.ok) {
    throw new DomainRuleError("Kitchen address must be in Baltimore, MD.");
  }

  assertPublishedWindow(
    input.windowStartsAt,
    input.windowEndsAt,
    input.windowDurationMinutes,
  );
}
