const TILE_SIZE = 256;

export type MapViewport = {
  zoom: number;
  width: number;
  height: number;
  originX: number;
  originY: number;
  tiles: Array<{ x: number; y: number; left: number; top: number; url: string }>;
};

function lngToWorldX(lng: number, zoom: number): number {
  return ((lng + 180) / 360) * 2 ** zoom * TILE_SIZE;
}

function latToWorldY(lat: number, zoom: number): number {
  const rad = (lat * Math.PI) / 180;
  const mercator = Math.log(Math.tan(rad) + 1 / Math.cos(rad));
  return ((1 - mercator / Math.PI) / 2) * 2 ** zoom * TILE_SIZE;
}

export function projectPoint(
  point: { lat: number; lng: number },
  viewport: MapViewport,
): { left: number; top: number } {
  return {
    left: lngToWorldX(point.lng, viewport.zoom) - viewport.originX,
    top: latToWorldY(point.lat, viewport.zoom) - viewport.originY,
  };
}

export function buildOsmViewport(input: {
  lat: number;
  lng: number;
  zoom?: number;
  width: number;
  height: number;
}): MapViewport {
  const zoom = input.zoom ?? 13;
  const centerX = lngToWorldX(input.lng, zoom);
  const centerY = latToWorldY(input.lat, zoom);
  const originX = centerX - input.width / 2;
  const originY = centerY - input.height / 2;
  const maxTile = 2 ** zoom;
  const startX = Math.floor(originX / TILE_SIZE);
  const startY = Math.floor(originY / TILE_SIZE);
  const endX = Math.floor((originX + input.width) / TILE_SIZE);
  const endY = Math.floor((originY + input.height) / TILE_SIZE);
  const tiles: MapViewport["tiles"] = [];

  for (let x = startX; x <= endX; x += 1) {
    for (let y = startY; y <= endY; y += 1) {
      if (y < 0 || y >= maxTile) {
        continue;
      }
      const wrappedX = ((x % maxTile) + maxTile) % maxTile;
      tiles.push({
        x: wrappedX,
        y,
        left: x * TILE_SIZE - originX,
        top: y * TILE_SIZE - originY,
        url: `https://tile.openstreetmap.org/${zoom}/${wrappedX}/${y}.png`,
      });
    }
  }

  return { zoom, width: input.width, height: input.height, originX, originY, tiles };
}
