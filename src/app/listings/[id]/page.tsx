import { PlaceholderPage } from "@/components/PlaceholderPage";

export default async function ListingDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return (
    <PlaceholderPage title="Listing">
      <p>
        Listing <span className="fs-numeric">{id}</span> is a placeholder. Detail
        and ordering are later tasks.
      </p>
    </PlaceholderPage>
  );
}
