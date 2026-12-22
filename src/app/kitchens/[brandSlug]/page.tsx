import { KitchenBrand } from "@/components/KitchenBrand";
import { PlaceholderPage } from "@/components/PlaceholderPage";
import { toPublicKitchenProfile } from "@/lib/identity";

export default async function PublicKitchenPage({
  params,
}: {
  params: Promise<{ brandSlug: string }>;
}) {
  const { brandSlug } = await params;
  const publicProfile = toPublicKitchenProfile({
    userId: "shell-user",
    brand: {
      brandName: brandSlug.replace(/-/g, " "),
      brandSlug,
    },
    legalIdentity: {
      legalName: "Private legal name",
      email: "private@example.com",
      phone: null,
    },
    kitchenAddress: null,
  });

  return (
    <PlaceholderPage title="Kitchen">
      <KitchenBrand brand={publicProfile} />
    </PlaceholderPage>
  );
}
