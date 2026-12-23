import { cookies } from "next/headers";
import { geocodeBaltimoreAddress } from "../geo/geocode";
import {
  gpsIsBaltimore,
  OUTSIDE_BALTIMORE_MESSAGE,
  typedAddressIsBaltimore,
  zipIsBaltimore,
  type DiscoveryLocationInput,
} from "./baltimore-gate";
import type { DiscoveryLocation } from "./types";

export const DISCOVERY_LOCATION_COOKIE = "fs_discovery_location";

export function parseDiscoveryLocationCookie(
  value: string | undefined,
): DiscoveryLocation | null {
  if (!value) {
    return null;
  }

  try {
    const parsed = JSON.parse(value) as DiscoveryLocation;
    if (
      typeof parsed.label !== "string" ||
      typeof parsed.lat !== "number" ||
      typeof parsed.lng !== "number" ||
      typeof parsed.inBaltimore !== "boolean"
    ) {
      return null;
    }

    return parsed;
  } catch {
    return null;
  }
}

export async function readDiscoveryLocation(): Promise<DiscoveryLocation | null> {
  const store = await cookies();
  return parseDiscoveryLocationCookie(
    store.get(DISCOVERY_LOCATION_COOKIE)?.value,
  );
}

export async function resolveDiscoveryLocation(
  input: DiscoveryLocationInput,
): Promise<
  | { ok: true; location: DiscoveryLocation }
  | { ok: false; message: string }
> {
  if (input.kind === "gps") {
    if (!gpsIsBaltimore(input.lat, input.lng)) {
      return { ok: false, message: OUTSIDE_BALTIMORE_MESSAGE };
    }

    return {
      ok: true,
      location: {
        label: "Current location, Baltimore",
        lat: input.lat,
        lng: input.lng,
        inBaltimore: true,
      },
    };
  }

  if (input.kind === "zip") {
    if (!zipIsBaltimore(input.postalCode)) {
      return { ok: false, message: OUTSIDE_BALTIMORE_MESSAGE };
    }

    const point = await geocodeBaltimoreAddress({
      postalCode: input.postalCode,
    });
    if (!point) {
      return { ok: false, message: OUTSIDE_BALTIMORE_MESSAGE };
    }

    return {
      ok: true,
      location: {
        label: point.label,
        lat: point.lat,
        lng: point.lng,
        inBaltimore: true,
      },
    };
  }

  if (
    !typedAddressIsBaltimore({
      streetLine1: input.streetLine1,
      streetLine2: input.streetLine2,
      city: input.city,
      state: input.state,
      postalCode: input.postalCode,
    })
  ) {
    return { ok: false, message: OUTSIDE_BALTIMORE_MESSAGE };
  }

  const point = await geocodeBaltimoreAddress({
    streetLine1: input.streetLine1,
    city: input.city,
    state: input.state,
    postalCode: input.postalCode,
  });
  if (!point) {
    return { ok: false, message: OUTSIDE_BALTIMORE_MESSAGE };
  }

  return {
    ok: true,
    location: {
      label: point.label,
      lat: point.lat,
      lng: point.lng,
      inBaltimore: true,
    },
  };
}
