import { prisma } from "../db";
import { refreshReadyOverdue } from "./ready";

export type VisibleOrder = {
  id: string;
  title: string;
  portions: number;
  fulfillment: "pickup" | "delivery";
  paymentStatus: string;
  deliveryProvider: "doordash" | "uber_eats" | null;
  deliveryStatus: string | null;
  quoteSource: "stub" | "live" | null;
  readyForPickupAt: string | null;
  scheduledPickupAt: string | null;
  viewerRole: "buyer" | "kitchen";
  foodSubtotalCents: number | null;
  kitchenFeeCents: number | null;
  deliveryCents: number | null;
  tipCents: number | null;
  taxCents: number | null;
  totalCents: number | null;
  buyerDropoff: string | null;
  kitchenPickup: string | null;
};

export async function loadVisibleOrder(input: {
  orderId: string;
  userId: string;
}): Promise<VisibleOrder | null> {
  await refreshReadyOverdue(input.orderId);

  const order = await prisma.order.findUnique({
    where: { id: input.orderId },
    include: {
      broadcast: { include: { kitchen: true } },
      checkoutSnapshot: true,
    },
  });

  if (!order) {
    return null;
  }

  const isBuyer = order.claimerUserId === input.userId;
  const isKitchen = order.broadcast.kitchen.userId === input.userId;
  if (!isBuyer && !isKitchen) {
    return null;
  }

  const formatAddress = (
    line1: string | null,
    city: string | null,
    postal: string | null,
  ) => (line1 && city && postal ? `${line1}, ${city} ${postal}` : null);

  return {
    id: order.id,
    title: order.broadcast.title,
    portions: order.portions,
    fulfillment: order.fulfillment,
    paymentStatus: order.paymentStatus,
    deliveryProvider: order.deliveryProvider,
    deliveryStatus: order.deliveryStatus,
    quoteSource: order.quoteSource,
    readyForPickupAt: order.readyForPickupAt?.toISOString() ?? null,
    scheduledPickupAt: order.scheduledPickupAt?.toISOString() ?? null,
    viewerRole: isKitchen ? "kitchen" : "buyer",
    foodSubtotalCents: order.checkoutSnapshot?.foodSubtotalCents ?? null,
    kitchenFeeCents: order.checkoutSnapshot?.kitchenFeeCents ?? null,
    deliveryCents: order.checkoutSnapshot?.deliveryCents ?? null,
    tipCents: order.checkoutSnapshot?.tipCents ?? null,
    taxCents: order.checkoutSnapshot?.taxCents ?? null,
    totalCents: order.checkoutSnapshot?.totalCents ?? null,
    buyerDropoff: formatAddress(
      order.fulfillmentStreetLine1,
      order.fulfillmentCity,
      order.fulfillmentPostalCode,
    ),
    kitchenPickup: isKitchen
      ? formatAddress(
          order.kitchenHandoffStreetLine1,
          order.kitchenHandoffCity,
          order.kitchenHandoffPostalCode,
        )
      : null,
  };
}

export async function listVisibleOrders(userId: string) {
  const kitchen = await prisma.kitchen.findUnique({
    where: { userId },
    select: { id: true },
  });

  return prisma.order.findMany({
    where: kitchen
      ? {
          OR: [
            { claimerUserId: userId },
            { broadcast: { kitchenId: kitchen.id } },
          ],
        }
      : { claimerUserId: userId },
    include: { broadcast: true },
    orderBy: { createdAt: "desc" },
  });
}
