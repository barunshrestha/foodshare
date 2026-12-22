import { PlaceholderPage } from "@/components/PlaceholderPage";

export default async function ShareManagePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return (
    <PlaceholderPage title="Manage share">
      <p>
        Share <span className="fs-numeric">{id}</span> management is a
        placeholder for a later broadcast task.
      </p>
    </PlaceholderPage>
  );
}
