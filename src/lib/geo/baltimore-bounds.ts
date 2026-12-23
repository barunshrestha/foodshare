/**
 * Baltimore City bounding box used only as a GPS city gate.
 * This is not a neighborhood list and does not invent neighborhood boundaries.
 */
export const BALTIMORE_BOUNDS = {
  minLat: 39.1972,
  maxLat: 39.3722,
  minLng: -76.7115,
  maxLng: -76.5294,
} as const;

export function isInsideBaltimoreBounds(lat: number, lng: number): boolean {
  return (
    lat >= BALTIMORE_BOUNDS.minLat &&
    lat <= BALTIMORE_BOUNDS.maxLat &&
    lng >= BALTIMORE_BOUNDS.minLng &&
    lng <= BALTIMORE_BOUNDS.maxLng
  );
}
