/**
 * Stable public map offset. The exact kitchen point never leaves the server.
 */
export function jitterPublicPin(
  broadcastId: string,
  point: { lat: number; lng: number },
): { lat: number; lng: number } {
  let hash = 0;
  for (let index = 0; index < broadcastId.length; index += 1) {
    hash = (hash * 31 + broadcastId.charCodeAt(index)) >>> 0;
  }

  const angle = ((hash % 360) * Math.PI) / 180;
  const meters = 180 + (hash % 220);
  const latOffset = (meters / 111_320) * Math.cos(angle);
  const lngOffset =
    (meters / (111_320 * Math.cos((point.lat * Math.PI) / 180))) * Math.sin(angle);

  return {
    lat: Number((point.lat + latOffset).toFixed(6)),
    lng: Number((point.lng + lngOffset).toFixed(6)),
  };
}
