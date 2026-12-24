import Link from "next/link";
import { BroadcastForm } from "@/app/share/BroadcastForm";
import { PlaceholderPage } from "@/components/PlaceholderPage";
import { getSession } from "@/lib/auth/get-session";
import { isSignedIn } from "@/lib/auth/session";
import { getLatestDraft, toBroadcastDraftView } from "@/lib/broadcast/draft";
import { getKitchenForUser } from "@/lib/kitchen/profile";
import { kitchenCanPublishPaidBroadcast } from "@/lib/kitchen/publish-gate";

export default async function SharePage() {
  const session = await getSession();

  if (!isSignedIn(session)) {
    return (
      <PlaceholderPage title="Share a meal">
        <p className="m-0">Sign in to publish a paid meal. FoodShare does not offer free listings.</p>
        <p className="m-0">
          <Link href="/login">Sign in</Link>
        </p>
      </PlaceholderPage>
    );
  }

  let kitchen = null;
  let loadError = false;

  try {
    kitchen = await getKitchenForUser(session.userId);
  } catch {
    loadError = true;
  }

  if (loadError) {
    return (
      <PlaceholderPage title="Share a meal">
        <p className="m-0" role="alert">Could not load the broadcast form. Try again in a moment.</p>
      </PlaceholderPage>
    );
  }

  if (!kitchen) {
    return (
      <PlaceholderPage title="Share a meal">
        <p className="m-0">Save a kitchen profile before publishing a paid meal.</p>
        <p className="m-0">
          <Link href="/profile/kitchen">Go to kitchen profile</Link>
        </p>
      </PlaceholderPage>
    );
  }

  const draft = await getLatestDraft(kitchen.id);
  const canPublish = await kitchenCanPublishPaidBroadcast(kitchen.id);
  const hasAddress = Boolean(
    kitchen.streetLine1 && kitchen.city && kitchen.state && kitchen.postalCode,
  );

  return (
    <PlaceholderPage title="Share a meal">
      <BroadcastForm
        draft={draft ? toBroadcastDraftView(draft) : null}
        neighborhoodPublic={kitchen.neighborhoodPublic}
        canPublish={canPublish}
        hasAddress={hasAddress}
      />
    </PlaceholderPage>
  );
}
