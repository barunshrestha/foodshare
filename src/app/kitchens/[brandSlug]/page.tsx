import { KitchenBrand } from "@/components/KitchenBrand";
import { PlaceholderPage } from "@/components/PlaceholderPage";
import { getPublicKitchenBySlug } from "@/lib/kitchen/profile";

export default async function PublicKitchenPage({
  params,
}: {
  params: Promise<{ brandSlug: string }>;
}) {
  const { brandSlug } = await params;

  let publicKitchen = null;
  let loadError = false;

  try {
    publicKitchen = await getPublicKitchenBySlug(brandSlug);
  } catch {
    loadError = true;
  }

  if (loadError) {
    return (
      <PlaceholderPage title="Kitchen">
        <p className="m-0" role="alert">Could not load this kitchen. Try again in a moment.</p>
      </PlaceholderPage>
    );
  }

  if (!publicKitchen) {
    return (
      <PlaceholderPage title="Kitchen">
        <p className="m-0">No kitchen found for this brand.</p>
      </PlaceholderPage>
    );
  }

  return (
    <PlaceholderPage title="Kitchen">
      <KitchenBrand brand={publicKitchen} />
    </PlaceholderPage>
  );
}
