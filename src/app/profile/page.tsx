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
          <p>
            Signed in. Public kitchen brand:{" "}
            {session.publicKitchenBrand?.brandName ?? "Not set"}
          </p>
          <p>Legal name, email, phone, and street address stay private.</p>
          <BaltimoreAddressForm />
        </>
      ) : (
        <>
          <p>
            You are signed out. Sign in to keep a private profile. Public
            surfaces show kitchen brands only.
          </p>
          <BaltimoreAddressForm />
        </>
      )}
    </PlaceholderPage>
  );
}
