import { isBaltimoreCityZip } from "../baltimore-address";

/**
 * Approximate Baltimore City ZIP centroids for local discovery when a
 * street-level geocoder is unavailable. These are city ZIP centers, not
 * neighborhood polygons.
 */
const BALTIMORE_ZIP_CENTROIDS: Record<string, { lat: number; lng: number }> = {
  "21201": { lat: 39.2948, lng: -76.6222 },
  "21202": { lat: 39.2965, lng: -76.6074 },
  "21203": { lat: 39.2904, lng: -76.6122 },
  "21205": { lat: 39.3012, lng: -76.5798 },
  "21206": { lat: 39.3304, lng: -76.5446 },
  "21209": { lat: 39.3548, lng: -76.6547 },
  "21210": { lat: 39.3576, lng: -76.6321 },
  "21211": { lat: 39.3328, lng: -76.6376 },
  "21212": { lat: 39.3601, lng: -76.6104 },
  "21213": { lat: 39.3148, lng: -76.5849 },
  "21214": { lat: 39.3446, lng: -76.5748 },
  "21215": { lat: 39.3449, lng: -76.6698 },
  "21216": { lat: 39.3046, lng: -76.6648 },
  "21217": { lat: 39.3049, lng: -76.6398 },
  "21218": { lat: 39.3248, lng: -76.6146 },
  "21223": { lat: 39.2847, lng: -76.6498 },
  "21224": { lat: 39.2849, lng: -76.5648 },
  "21225": { lat: 39.2298, lng: -76.6097 },
  "21226": { lat: 39.2246, lng: -76.5849 },
  "21229": { lat: 39.2798, lng: -76.6797 },
  "21230": { lat: 39.2748, lng: -76.6246 },
  "21231": { lat: 39.2846, lng: -76.5898 },
  "21233": { lat: 39.2904, lng: -76.6122 },
  "21235": { lat: 39.2904, lng: -76.6122 },
  "21239": { lat: 39.3547, lng: -76.5848 },
  "21241": { lat: 39.2904, lng: -76.6122 },
  "21251": { lat: 39.2904, lng: -76.6122 },
  "21263": { lat: 39.2904, lng: -76.6122 },
  "21264": { lat: 39.2904, lng: -76.6122 },
  "21265": { lat: 39.2904, lng: -76.6122 },
  "21270": { lat: 39.2904, lng: -76.6122 },
  "21273": { lat: 39.2904, lng: -76.6122 },
  "21274": { lat: 39.2904, lng: -76.6122 },
  "21275": { lat: 39.2904, lng: -76.6122 },
  "21278": { lat: 39.2904, lng: -76.6122 },
  "21279": { lat: 39.2904, lng: -76.6122 },
  "21281": { lat: 39.2904, lng: -76.6122 },
  "21282": { lat: 39.2904, lng: -76.6122 },
  "21283": { lat: 39.2904, lng: -76.6122 },
  "21284": { lat: 39.2904, lng: -76.6122 },
  "21285": { lat: 39.2904, lng: -76.6122 },
  "21287": { lat: 39.2972, lng: -76.5926 },
  "21289": { lat: 39.2904, lng: -76.6122 },
  "21290": { lat: 39.2904, lng: -76.6122 },
  "21297": { lat: 39.2904, lng: -76.6122 },
  "21298": { lat: 39.2904, lng: -76.6122 },
};

export function baltimoreZipCentroid(
  postalCode: string,
): { lat: number; lng: number } | null {
  const zip = postalCode.trim().slice(0, 5);
  if (!isBaltimoreCityZip(zip)) {
    return null;
  }

  return BALTIMORE_ZIP_CENTROIDS[zip] ?? { lat: 39.2904, lng: -76.6122 };
}
