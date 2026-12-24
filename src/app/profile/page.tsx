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
          <BaltimoreAddressForm />
        </>
      ) : (
        <>
          <p className="m-0">
            You are signed out. Sign in to keep a private profile. Public
            surfaces show kitchen brands only.
          </p>
          <BaltimoreAddressForm />
        </>
      )}
    </PlaceholderPage>
  );
}
