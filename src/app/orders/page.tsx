import Link from "next/link";
import { getSession } from "@/lib/auth/get-session";
import { isSignedIn } from "@/lib/auth/session";
import { READY_PROMPT_COPY } from "@/lib/checkout/copy";
import { listVisibleOrders } from "@/lib/delivery/status";
import { refreshReadyOverdue } from "@/lib/delivery/ready";

export default async function OrdersPage() {
  const session = await getSession();
  if (!isSignedIn(session)) {
    return (
      <div className="fs-page">
        <h1>Orders</h1>
        <p>Sign in to see orders.</p>
        <Link href="/login">Sign in</Link>
      </div>
    );
  }

  const orders = await listVisibleOrders(session.userId);
  await Promise.all(orders.map((order) => refreshReadyOverdue(order.id)));
  const refreshed = await listVisibleOrders(session.userId);

  return (
    <div className="fs-page">
      <h1>Orders</h1>
      {refreshed.length === 0 ? <p>No orders yet.</p> : null}
      <ul>
        {refreshed.map((order) => (
          <li key={order.id}>
            <Link href={`/orders/${order.id}`}>{order.broadcast.title}</Link>
            {order.deliveryStatus === "ready_overdue" ? (
              <p>{READY_PROMPT_COPY}</p>
            ) : null}
          </li>
        ))}
      </ul>
    </div>
  );
}
