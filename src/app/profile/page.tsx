import Link from "next/link";
import { BaltimoreAddressForm } from "@/components/BaltimoreAddressForm";
import { PlaceholderPage } from "@/components/PlaceholderPage";
import { getSession } from "@/lib/auth/get-session";
import { isSignedIn } from "@/lib/auth/session";

export default async function ProfilePage() {
  const session = await getSession();

  return (
    <PlaceholderPage title="Profile">
      {isSignedIn(session) ? (
        <>
          <p className="m-0">
            Signed in. Public kitchen brand:{" "}
            {session.publicKitchenBrand?.brandName ?? "Not set"}
          </p>
          <p className="m-0">Legal name, email, phone, and street address stay private.</p>
          <section className="flex flex-col gap-2" aria-labelledby="profile-kitchen-heading">
            <h2 id="profile-kitchen-heading" className="m-0 text-section text-ink">
              Kitchen
            </h2>
            <p className="m-0">
              Manage the public kitchen brand, license upload, private kitchen
              details, and pickup address. Neighbors see the brand, not a legal
              name.
            </p>
            <p className="m-0">
              <Link href="/profile/kitchen">Open kitchen profile</Link>
            </p>
          </section>
          <BaltimoreAddressForm />
        </>
      ) : (
        <>
          <p className="m-0">
            You are signed out. Sign in to keep a private profile. Public
            surfaces show kitchen brands only.
          </p>
          <p className="m-0">
            <Link href="/login">Sign in</Link> to manage a kitchen under Profile.
          </p>
          <BaltimoreAddressForm />
        </>
      )}
    </PlaceholderPage>
  );
}
