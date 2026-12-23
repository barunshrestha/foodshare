"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import {
  DISCOVERY_LOCATION_COOKIE,
  resolveDiscoveryLocation,
} from "@/lib/discovery/location";
import type { DiscoveryLocationInput } from "@/lib/discovery/baltimore-gate";

export type DiscoveryLocationState = {
  status: "idle" | "success" | "error";
  message: string;
};

async function persistLocation(input: DiscoveryLocationInput) {
  const resolved = await resolveDiscoveryLocation(input);
  if (!resolved.ok) {
    const store = await cookies();
    store.set(
      DISCOVERY_LOCATION_COOKIE,
      JSON.stringify({
        label: "Outside Baltimore",
        lat: 0,
        lng: 0,
        inBaltimore: false,
      }),
      { httpOnly: true, sameSite: "lax", path: "/" },
    );
    revalidatePath("/");
    revalidatePath("/search");
    return { status: "error" as const, message: resolved.message };
  }

  const store = await cookies();
  store.set(DISCOVERY_LOCATION_COOKIE, JSON.stringify(resolved.location), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
  });
  revalidatePath("/");
  revalidatePath("/search");
  return { status: "success" as const, message: "Location saved" };
}

export async function saveDiscoveryAddress(
  _previous: DiscoveryLocationState,
  formData: FormData,
): Promise<DiscoveryLocationState> {
  return persistLocation({
    kind: "address",
    streetLine1: String(formData.get("streetLine1") ?? ""),
    streetLine2: String(formData.get("streetLine2") ?? ""),
    city: String(formData.get("city") ?? ""),
    state: String(formData.get("state") ?? ""),
    postalCode: String(formData.get("postalCode") ?? ""),
  });
}

export async function saveDiscoveryZip(
  _previous: DiscoveryLocationState,
  formData: FormData,
): Promise<DiscoveryLocationState> {
  return persistLocation({
    kind: "zip",
    postalCode: String(formData.get("postalCode") ?? ""),
  });
}

export async function saveDiscoveryGps(input: {
  lat: number;
  lng: number;
}): Promise<DiscoveryLocationState> {
  return persistLocation({
    kind: "gps",
    lat: input.lat,
    lng: input.lng,
  });
}
