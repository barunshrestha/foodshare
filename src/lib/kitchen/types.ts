export type KitchenActionState = {
  status: "idle" | "success" | "error";
  message: string;
  fieldErrors?: Record<string, string>;
};

export type PrivateKitchenProfile = {
  id: string;
  userId: string;
  brandName: string;
  brandSlug: string;
  avatarStorageKey: string | null;
  neighborhoodPublic: string | null;
  legalName: string | null;
  email: string | null;
  phone: string | null;
  streetLine1: string | null;
  streetLine2: string | null;
  city: string | null;
  state: string | null;
  postalCode: string | null;
  inspectionStatus: "unknown" | "not_required";
  licenseUploadCount: number;
  latestLicenseFileName: string | null;
};

export const PUBLISH_BLOCKED_WITHOUT_LICENSE =
  "Publishing a paid broadcast is blocked until a license is uploaded.";

export function inspectionStatusLabel(
  status: "unknown" | "not_required",
): string {
  return status === "not_required"
    ? "Inspection: not required"
    : "Inspection: unknown";
}
