import Link from "next/link";
import { FakePayButton } from "@/components/orders/FakePayButton";
import { ReadyForPickupSlider } from "@/components/orders/ReadyForPickupSlider";
import { getSession } from "@/lib/auth/get-session";
import { isSignedIn } from "@/lib/auth/session";
import { formatUsd } from "@/lib/broadcast/types";
import {
  BUYER_NOT_READY_COPY,
  PAYMENT_UNAVAILABLE_COPY,
} from "@/lib/checkout/copy";
import { canRecordFakePaid } from "@/lib/checkout/payment";
import { loadVisibleOrder } from "@/lib/delivery/status";

export default async function OrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await getSession();

  if (!isSignedIn(session)) {
    return (
      <div className="fs-page">
        <h1>Order</h1>
        <p>Sign in to view this order.</p>
        <Link href="/login">Sign in</Link>
      </div>
    );
  }

  const order = await loadVisibleOrder({ orderId: id, userId: session.userId });
  if (!order) {
    return (
      <div className="fs-page">
        <h1>Order not found</h1>
        <Link href="/orders">Back to orders</Link>
      </div>
    );
  }

  const paid = order.paymentStatus === "recorded_paid";
  const overdue = order.deliveryStatus === "ready_overdue";

  return (
    <div className="fs-page">
      <h1>{order.title}</h1>
      <p>
        {order.portions} · {order.fulfillment}
        {order.deliveryProvider
          ? ` · ${order.deliveryProvider === "doordash" ? "DoorDash" : "Uber Eats"}`
          : ""}
      </p>
      <p>Payment: {paid ? "recorded" : PAYMENT_UNAVAILABLE_COPY}</p>
      {order.deliveryStatus ? <p>Delivery status: {order.deliveryStatus}</p> : null}
      {order.quoteSource === "stub" ? <p>Delivery quote is an estimate.</p> : null}
      {order.foodSubtotalCents !== null ? (
        <p className="fs-numeric">Food {formatUsd(order.foodSubtotalCents)}</p>
      ) : null}
      {order.kitchenFeeCents !== null ? (
        <p className="fs-numeric">Kitchen fee {formatUsd(order.kitchenFeeCents)}</p>
      ) : null}
      {order.deliveryCents !== null ? (
        <p className="fs-numeric">Delivery {formatUsd(order.deliveryCents)}</p>
      ) : null}
      {order.tipCents !== null ? (
        <p className="fs-numeric">Tip {formatUsd(order.tipCents)}</p>
      ) : null}
      {order.taxCents !== null ? (
        <p className="fs-numeric">Tax {formatUsd(order.taxCents)}</p>
      ) : null}
      {order.totalCents !== null ? (
        <p className="fs-numeric">Total {formatUsd(order.totalCents)}</p>
      ) : null}
      {order.viewerRole === "buyer" && order.buyerDropoff ? (
        <p>Drop-off: {order.buyerDropoff}</p>
      ) : null}
      {order.viewerRole === "kitchen" && order.kitchenPickup ? (
        <p>Pickup: {order.kitchenPickup}</p>
      ) : null}
      {order.viewerRole === "buyer" && overdue ? (
        <p>{BUYER_NOT_READY_COPY}</p>
      ) : null}
      {order.viewerRole === "kitchen" && order.fulfillment === "delivery" ? (
        <ReadyForPickupSlider
          orderId={order.id}
          ready={Boolean(order.readyForPickupAt)}
          overdue={overdue}
          disabled={!paid}
        />
      ) : null}
      {!paid && canRecordFakePaid() ? <FakePayButton orderId={order.id} /> : null}
    </div>
  );
}
