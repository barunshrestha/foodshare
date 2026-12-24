import Link from "next/link";
import { KitchenProfileForm } from "@/app/profile/kitchen/KitchenProfileForm";
import { PlaceholderPage } from "@/components/PlaceholderPage";
import { getSession } from "@/lib/auth/get-session";
import { isSignedIn } from "@/lib/auth/session";
import { getKitchenForUser } from "@/lib/kitchen/profile";

export default async function KitchenPage() {
  const session = await getSession();

  if (!isSignedIn(session)) {
    return (
      <PlaceholderPage title="Your kitchen">
        <p className="m-0">
          Sign in to manage a kitchen. Public pages will show the kitchen brand,
          not a legal name.
        </p>
        <p className="m-0">
          <Link href="/login">Sign in</Link>
        </p>
        <p className="m-0">
          <Link href="/profile">Back to profile</Link>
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

  return (
    <PlaceholderPage title="Your kitchen">
      <p className="m-0">
        <Link href="/profile">Back to profile</Link>
      </p>
      {loadError ? (
        <p className="m-0" role="alert">
          Could not load the kitchen profile. Try again in a moment.
        </p>
      ) : (
        <KitchenProfileForm kitchen={kitchen} sessionEmail={session.email} />
      )}
    </PlaceholderPage>
  );
}
