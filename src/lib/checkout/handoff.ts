import { validateBaltimoreAddress } from "../baltimore-address";
import { prisma } from "../db";
import type { DeliveryAddress } from "../delivery/types";

export async function loadKitchenPickupAddress(
  kitchenId: string,
): Promise<DeliveryAddress | null> {
  const kitchen = await prisma.kitchen.findUnique({
    where: { id: kitchenId },
    select: {
      streetLine1: true,
      streetLine2: true,
      city: true,
      state: true,
      postalCode: true,
    },
  });

  if (!kitchen?.streetLine1 || !kitchen.city || !kitchen.state || !kitchen.postalCode) {
    return null;
  }

  const validated = validateBaltimoreAddress({
    streetLine1: kitchen.streetLine1,
    streetLine2: kitchen.streetLine2 ?? "",
    city: kitchen.city,
    state: kitchen.state,
    postalCode: kitchen.postalCode,
  });

  return validated.ok ? validated.address : null;
}
