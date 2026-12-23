import { baltimoreZipCentroid } from "./zip-centroids";
import { isInsideBaltimoreBounds } from "./baltimore-bounds";

export type GeocodedPoint = {
  lat: number;
  lng: number;
  label: string;
  source: "provider" | "zip_centroid";
};

type GeocodeInput = {
  streetLine1?: string | null;
  city?: string | null;
  state?: string | null;
  postalCode: string;
};

function locationLabel(input: GeocodeInput): string {
  const street = input.streetLine1?.trim();
  if (street) {
    return `${street}, Baltimore`;
  }

  return `${input.postalCode.trim().slice(0, 5)}, Baltimore`;
}

async function geocodeWithProvider(
  input: GeocodeInput,
): Promise<GeocodedPoint | null> {
  const endpoint = process.env.GEOCODE_API_URL?.trim();
  if (!endpoint) {
    return null;
  }

  const query = [
    input.streetLine1,
    input.city ?? "Baltimore",
    input.state ?? "MD",
    input.postalCode,
  ]
    .filter(Boolean)
    .join(", ");

  const url = new URL(endpoint);
  url.searchParams.set("q", query);

  const headers: HeadersInit = { Accept: "application/json" };
  const apiKey = process.env.GEOCODE_API_KEY?.trim();
  if (apiKey) {
    headers.Authorization = `Bearer ${apiKey}`;
  }

  const response = await fetch(url, { headers, cache: "no-store" });
  if (!response.ok) {
    return null;
  }

  const payload = (await response.json()) as {
    lat?: number;
    lng?: number;
    latitude?: number;
    longitude?: number;
    label?: string;
  };
  const lat = Number(payload.lat ?? payload.latitude);
  const lng = Number(payload.lng ?? payload.longitude);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    return null;
  }

  return {
    lat,
    lng,
    label: payload.label?.trim() || locationLabel(input),
    source: "provider",
  };
}

export async function geocodeBaltimoreAddress(
  input: GeocodeInput,
): Promise<GeocodedPoint | null> {
  try {
    const providerPoint = await geocodeWithProvider(input);
    if (providerPoint && isInsideBaltimoreBounds(providerPoint.lat, providerPoint.lng)) {
      return providerPoint;
    }
  } catch {
    // Local ZIP centroids keep discovery usable when the provider is down.
  }

  const centroid = baltimoreZipCentroid(input.postalCode);
  if (!centroid) {
    return null;
  }

  return {
    lat: centroid.lat,
    lng: centroid.lng,
    label: locationLabel(input),
    source: "zip_centroid",
  };
}

export function decimalCoordinate(value: number): string {
  return value.toFixed(6);
}
