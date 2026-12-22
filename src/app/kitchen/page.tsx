import { BaltimoreAddressForm } from "@/components/BaltimoreAddressForm";
import { PlaceholderPage } from "@/components/PlaceholderPage";
import { getSession } from "@/lib/auth/get-session";
import { isSignedIn } from "@/lib/auth/session";

export default async function KitchenPage() {
  const session = await getSession();

  return (
    <PlaceholderPage title="Your kitchen">
      {isSignedIn(session) ? (
        <>
          <p>
            Public brand:{" "}
            {session.publicKitchenBrand?.brandName ?? "Brand not set yet"}
          </p>
          <p>
            Legal identity stays private and is not shown on public kitchen
            pages.
          </p>
          <BaltimoreAddressForm />
        </>
      ) : (
        <p>
          Sign in to manage a kitchen. Public pages will show the kitchen brand,
          not a legal name. License upload is a later task.
        </p>
      )}
    </PlaceholderPage>
  );
}
