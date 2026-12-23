import {
  isBaltimoreCityZip,
  validateBaltimoreAddress,
  type BaltimoreAddressInput,
} from "../baltimore-address";
import { isInsideBaltimoreBounds } from "../geo/baltimore-bounds";

export const OUTSIDE_BALTIMORE_MESSAGE =
  "FoodShare currently serves Baltimore, MD only.";

export type DiscoveryLocationInput =
  | {
      kind: "address";
      streetLine1: string;
      streetLine2?: string;
      city: string;
      state: string;
      postalCode: string;
    }
  | {
      kind: "zip";
      postalCode: string;
    }
  | {
      kind: "gps";
      lat: number;
      lng: number;
    };

export function typedAddressIsBaltimore(
  input: BaltimoreAddressInput,
): boolean {
  return validateBaltimoreAddress(input).ok;
}

export function zipIsBaltimore(postalCode: string): boolean {
  return isBaltimoreCityZip(postalCode);
}

export function gpsIsBaltimore(lat: number, lng: number): boolean {
  return isInsideBaltimoreBounds(lat, lng);
}
