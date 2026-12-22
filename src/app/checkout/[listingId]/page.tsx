import { PlaceholderPage } from "@/components/PlaceholderPage";

export default async function CheckoutPage({
  params,
}: {
  params: Promise<{ listingId: string }>;
}) {
  const { listingId } = await params;

  return (
    <PlaceholderPage title="Checkout">
      <p>
        Checkout for listing <span className="fs-numeric">{listingId}</span> is a
        placeholder. Payment is not available yet.
      </p>
    </PlaceholderPage>
  );
}
