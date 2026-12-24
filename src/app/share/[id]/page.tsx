import Link from "next/link";
import { PlaceholderPage } from "@/components/PlaceholderPage";
import { getSession } from "@/lib/auth/get-session";
import { isSignedIn } from "@/lib/auth/session";
import { getOwnedBroadcast } from "@/lib/broadcast/publish";
import {
  formatUsd,
  mealPeriodLabel,
} from "@/lib/broadcast/types";
import { formatTimeRemaining } from "@/lib/broadcast/window";
import { getKitchenForUser } from "@/lib/kitchen/profile";
import { previewClass, stackClass, successClass } from "@/lib/ui/classes";

export default async function ShareManagePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await getSession();
  const { id } = await params;

  if (!isSignedIn(session)) {
    return (
      <PlaceholderPage title="Manage share">
        <p className="m-0">Sign in to view this broadcast.</p>
      </PlaceholderPage>
    );
  }

  const kitchen = await getKitchenForUser(session.userId);
  if (!kitchen) {
    return (
      <PlaceholderPage title="Manage share">
        <p className="m-0">No kitchen found for this broadcast.</p>
      </PlaceholderPage>
    );
  }

  let broadcast = null;
  let loadError = false;

  try {
    broadcast = await getOwnedBroadcast(kitchen.id, id);
  } catch {
    loadError = true;
  }

  if (loadError) {
    return (
      <PlaceholderPage title="Manage share">
        <p className="m-0" role="alert">Could not load this broadcast. Try again in a moment.</p>
      </PlaceholderPage>
    );
  }

  if (!broadcast) {
    return (
      <PlaceholderPage title="Manage share">
        <p className="m-0">No broadcast found for this kitchen.</p>
      </PlaceholderPage>
    );
  }

  return (
    <PlaceholderPage title={broadcast.title}>
      <div className={stackClass}>
        {broadcast.photoIds[0] ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            className={`${previewClass} rounded-card`}
            src={`/api/broadcast/photo/${broadcast.photoIds[0]}`}
            alt=""
          />
        ) : null}
        <p className="m-0">{mealPeriodLabel(broadcast.mealPeriod)}</p>
        <p className="m-0 fs-numeric">Food price {formatUsd(broadcast.priceCents)}</p>
        <p className="m-0 fs-numeric">
          Kitchen fee{" "}
          {broadcast.kitchenFeeCents === null
            ? "not set"
            : formatUsd(broadcast.kitchenFeeCents)}
        </p>
        <p className="m-0 fs-numeric">
          {broadcast.remainingPortions} portions remaining
        </p>
        {broadcast.status === "published" ? (
          <p className="m-0 fs-numeric">
            {formatTimeRemaining(broadcast.timeRemainingMs)}
          </p>
        ) : null}
        <p className="m-0">Status: {broadcast.status}</p>
        {broadcast.neighborhoodPublic ? (
          <p className="m-0">{broadcast.neighborhoodPublic}</p>
        ) : null}
        {broadcast.status === "expired" ? (
          <p className="m-0">This broadcast is no longer open.</p>
        ) : null}
        {broadcast.status === "published" ? (
          <p className={successClass} role="status">
            Meal published
          </p>
        ) : null}
        <p className="m-0">
          <Link href="/share">Back to share</Link>
        </p>
      </div>
    </PlaceholderPage>
  );
}
