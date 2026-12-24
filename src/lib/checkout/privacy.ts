const PRIVATE_CHECKOUT_KEYS = [
  "streetLine1",
  "kitchenHandoffStreetLine1",
  "fulfillmentStreetLine1",
  "legalName",
  "pickupInstructionsPrivate",
  "latitude",
  "longitude",
] as const;

export function publicCheckoutOmitsPrivateFields(
  payload: Record<string, unknown>,
): boolean {
  return PRIVATE_CHECKOUT_KEYS.every((key) => !(key in payload));
}
