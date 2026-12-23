import { DiscoveryExperience } from "@/components/discovery/DiscoveryExperience";
import { parseDiscoveryFilters } from "@/lib/discovery/filters";
import { readDiscoveryLocation } from "@/lib/discovery/location";
import { loadDiscoveryFeed } from "@/lib/discovery/query";

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const filters = parseDiscoveryFilters(await searchParams);
  const location = await readDiscoveryLocation();
  const feed = await loadDiscoveryFeed({ location, filters });

  return (
    <DiscoveryExperience
      pathname="/search"
      showSlogan={false}
      location={location}
      filters={filters}
      feed={feed}
    />
  );
}
