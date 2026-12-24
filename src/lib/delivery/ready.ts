import { prisma } from "../db";
import { getDeliveryAdapter } from "./adapter";
import { isReadyOverdue } from "./overdue";
import type { DeliveryAddress, DeliveryProviderId } from "./types";

function addressFrom(order: {
  kitchenHandoffStreetLine1: string | null;
  kitchenHandoffStreetLine2: string | null;
  kitchenHandoffCity: string | null;
  kitchenHandoffState: string | null;
  kitchenHandoffPostalCode: string | null;
}): DeliveryAddress | null {
  if (
    !order.kitchenHandoffStreetLine1 ||
    !order.kitchenHandoffCity ||
    !order.kitchenHandoffState ||
    !order.kitchenHandoffPostalCode
  ) {
    return null;
  }

  return {
    streetLine1: order.kitchenHandoffStreetLine1,
    streetLine2: order.kitchenHandoffStreetLine2,
    city: order.kitchenHandoffCity,
    state: order.kitchenHandoffState,
    postalCode: order.kitchenHandoffPostalCode,
  };
}

function dropoffFrom(order: {
  fulfillmentStreetLine1: string | null;
  fulfillmentStreetLine2: string | null;
  fulfillmentCity: string | null;
  fulfillmentState: string | null;
  fulfillmentPostalCode: string | null;
}): DeliveryAddress | null {
  if (
    !order.fulfillmentStreetLine1 ||
    !order.fulfillmentCity ||
    !order.fulfillmentState ||
    !order.fulfillmentPostalCode
  ) {
    return null;
  }

  return {
    streetLine1: order.fulfillmentStreetLine1,
    streetLine2: order.fulfillmentStreetLine2,
    city: order.fulfillmentCity,
    state: order.fulfillmentState,
    postalCode: order.fulfillmentPostalCode,
  };
}

export async function refreshReadyOverdue(orderId: string): Promise<void> {
  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order) {
    return;
  }

  if (
    isReadyOverdue({
      fulfillment: order.fulfillment,
      readyForPickupAt: order.readyForPickupAt,
      scheduledPickupAt: order.scheduledPickupAt,
    }) &&
    order.deliveryStatus !== "ready_overdue"
  ) {
    await prisma.order.update({
      where: { id: orderId },
      data: {
        deliveryStatus: "ready_overdue",
        readyPromptedAt: order.readyPromptedAt ?? new Date(),
      },
    });
  }
}

export async function markOrderReadyForPickup(input: {
  orderId: string;
  kitchenUserId: string;
}): Promise<{ ok: true } | { ok: false; message: string }> {
  const order = await prisma.order.findUnique({
    where: { id: input.orderId },
    include: { broadcast: { include: { kitchen: true } } },
  });

  if (!order || order.broadcast.kitchen.userId !== input.kitchenUserId) {
    return { ok: false, message: "Order not found." };
  }

  if (order.fulfillment !== "delivery") {
    return { ok: false, message: "Ready for pickup is only for delivery orders." };
  }

  if (order.paymentStatus !== "recorded_paid") {
    return { ok: false, message: "Payment must be recorded before dispatch." };
  }

  if (order.readyForPickupAt) {
    return { ok: false, message: "This order is already marked ready." };
  }

  if (!order.deliveryProvider) {
    return { ok: false, message: "No delivery provider is selected." };
  }

  const pickup = addressFrom(order);
  const dropoff = dropoffFrom(order);
  if (!pickup || !dropoff) {
    return { ok: false, message: "Delivery addresses are incomplete." };
  }

  const readyAt = new Date();
  const adapter = getDeliveryAdapter(order.deliveryProvider as DeliveryProviderId);
  const notified = await adapter.notifyPickupReady({
    orderId: order.id,
    quoteId: order.deliveryQuoteId,
    pickup,
    dropoff,
    readyAt,
  });

  await prisma.order.update({
    where: { id: order.id },
    data: {
      readyForPickupAt: readyAt,
      deliveryStatus: "requested",
      deliveryExternalId: notified.externalId,
      quoteSource: notified.source,
    },
  });

  return { ok: true };
}

export async function recordFakePaid(orderId: string): Promise<void> {
  await prisma.order.update({
    where: { id: orderId },
    data: {
      paymentStatus: "recorded_paid",
      status: "paid",
    },
  });
  await prisma.portionHold.updateMany({
    where: { order: { id: orderId } },
    data: { status: "paid" },
  });
}
