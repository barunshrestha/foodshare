import { PlaceholderPage } from "@/components/PlaceholderPage";

export default async function OrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return (
    <PlaceholderPage title="Order">
      <p>
        Order <span className="fs-numeric">{id}</span> is a placeholder. Pickup
        and handoff come later.
      </p>
    </PlaceholderPage>
  );
}
