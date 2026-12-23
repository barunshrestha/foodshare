import {
  ListingDetail,
  ListingNotFound,
} from "@/components/listing/ListingDetail";
import { readDiscoveryLocation } from "@/lib/discovery/location";
import { loadPublicListingDetail } from "@/lib/listing/query";

export default async function ListingDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const location = await readDiscoveryLocation();
  const result = await loadPublicListingDetail({
    id,
    location,
    claimerExclusions: [],
  });

  if (result.status === "not_found") {
    return <ListingNotFound />;
  }

  return (
    <ListingDetail
      listing={result.listing}
      allergenWarnings={result.allergenWarnings}
    />
  );
}
