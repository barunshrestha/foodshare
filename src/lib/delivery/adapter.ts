import { doordashDriveAdapter } from "./doordash-drive";
import type { DeliveryAdapter, DeliveryProviderId } from "./types";
import { uberDirectAdapter } from "./uber-direct";

export function getDeliveryAdapter(
  provider: DeliveryProviderId,
): DeliveryAdapter {
  return provider === "uber_eats" ? uberDirectAdapter : doordashDriveAdapter;
}

export function allDeliveryAdapters(): DeliveryAdapter[] {
  return [doordashDriveAdapter, uberDirectAdapter];
}
