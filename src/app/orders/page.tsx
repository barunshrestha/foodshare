import Link from "next/link";
import { getSession } from "@/lib/auth/get-session";
import { isSignedIn } from "@/lib/auth/session";
import { READY_PROMPT_COPY } from "@/lib/checkout/copy";
import { listVisibleOrders } from "@/lib/delivery/status";
import { refreshReadyOverdue } from "@/lib/delivery/ready";
import {
  bodyClass,
  helperClass,
  pageClass,
  pageTitleClass,
  primaryLinkClass,
} from "@/lib/ui/classes";

export default async function OrdersPage() {
  const session = await getSession();
  if (!isSignedIn(session)) {
    return (
      <div className={pageClass}>
        <h1 className={pageTitleClass}>Orders</h1>
        <p className={bodyClass}>Sign in to see orders.</p>
        <Link className={primaryLinkClass} href="/login">
          Sign in
        </Link>
      </div>
    );
  }

  const orders = await listVisibleOrders(session.userId);
  await Promise.all(orders.map((order) => refreshReadyOverdue(order.id)));
  const refreshed = await listVisibleOrders(session.userId);

  return (
    <div className={pageClass}>
      <h1 className={pageTitleClass}>Orders</h1>
      {refreshed.length === 0 ? (
        <p className={bodyClass}>No orders yet.</p>
      ) : null}
      <ul className="m-0 flex list-none flex-col gap-3 p-0">
        {refreshed.map((order) => (
          <li
            key={order.id}
            className="rounded-card border border-border bg-canvas p-4 shadow-card"
          >
            <Link
              className="text-body-strong text-ink no-underline"
              href={`/orders/${order.id}`}
            >
              {order.broadcast.title}
            </Link>
            {order.deliveryStatus === "ready_overdue" ? (
              <p className={`${helperClass} mt-2`}>{READY_PROMPT_COPY}</p>
            ) : null}
          </li>
        ))}
      </ul>
    </div>
  );
}
