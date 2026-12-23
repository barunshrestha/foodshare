import { validateBaltimoreAddress } from "../baltimore-address";
import { prisma } from "../db";
import { decimalCoordinate, geocodeBaltimoreAddress } from "../geo/geocode";
import {
  toPublicKitchen,
  type PrivateKitchenDomainRecord,
  type PublicKitchen,
} from "../domain/public-kitchen";
import { slugifyBrandName } from "../identity";
import type { PrivateKitchenProfile } from "./types";

export type { KitchenActionState, PrivateKitchenProfile } from "./types";
export { inspectionStatusLabel } from "./types";

export type KitchenProfileFields = {
  brandName: string;
  neighborhoodPublic: string;
  legalName: string;
  email: string;
  phone: string;
  streetLine1: string;
  streetLine2: string;
  city: string;
  state: string;
  postalCode: string;
};

const FORBIDDEN_VERIFICATION_COPY = [
  "Approved",
  "Verified",
  "License approved",
  "Inspected",
] as const;

export function containsForbiddenVerificationCopy(text: string): boolean {
  return FORBIDDEN_VERIFICATION_COPY.some((phrase) => text.includes(phrase));
}

export function readKitchenProfileFields(
  formData: FormData,
): KitchenProfileFields {
  return {
    brandName: String(formData.get("brandName") ?? ""),
    neighborhoodPublic: String(formData.get("neighborhoodPublic") ?? ""),
    legalName: String(formData.get("legalName") ?? ""),
    email: String(formData.get("email") ?? ""),
    phone: String(formData.get("phone") ?? ""),
    streetLine1: String(formData.get("streetLine1") ?? ""),
    streetLine2: String(formData.get("streetLine2") ?? ""),
    city: String(formData.get("city") ?? ""),
    state: String(formData.get("state") ?? ""),
    postalCode: String(formData.get("postalCode") ?? ""),
  };
}

function addressWasStarted(fields: KitchenProfileFields): boolean {
  return Boolean(
    fields.streetLine1.trim() ||
      fields.streetLine2.trim() ||
      fields.postalCode.trim(),
  );
}

export function validateKitchenProfileFields(fields: KitchenProfileFields): {
  ok: true;
  brandName: string;
  brandSlugBase: string;
  neighborhoodPublic: string;
  legalName: string | null;
  email: string | null;
  phone: string | null;
  address: {
    streetLine1: string;
    streetLine2: string | null;
    city: string;
    state: string;
    postalCode: string;
  } | null;
} | {
  ok: false;
  fieldErrors: Record<string, string>;
} {
  const fieldErrors: Record<string, string> = {};
  const brandName = fields.brandName.trim();
  const neighborhoodPublic = fields.neighborhoodPublic.trim();
  const brandSlugBase = slugifyBrandName(brandName);

  if (brandName.length < 2) {
    fieldErrors.brandName = "Enter a kitchen brand name.";
  }

  if (!brandSlugBase) {
    fieldErrors.brandName = "Enter a kitchen brand name that can be used in a public link.";
  }

  if (!neighborhoodPublic) {
    fieldErrors.neighborhoodPublic = "Enter a Baltimore neighborhood.";
  }

  let address: {
    streetLine1: string;
    streetLine2: string | null;
    city: string;
    state: string;
    postalCode: string;
  } | null = null;

  if (addressWasStarted(fields)) {
    const result = validateBaltimoreAddress({
      streetLine1: fields.streetLine1,
      streetLine2: fields.streetLine2,
      city: fields.city,
      state: fields.state,
      postalCode: fields.postalCode,
    });

    if (!result.ok) {
      Object.assign(fieldErrors, result.errors);
    } else {
      address = result.address;
    }
  }

  if (Object.keys(fieldErrors).length > 0) {
    return { ok: false, fieldErrors };
  }

  return {
    ok: true,
    brandName,
    brandSlugBase,
    neighborhoodPublic,
    legalName: fields.legalName.trim() || null,
    email: fields.email.trim() || null,
    phone: fields.phone.trim() || null,
    address,
  };
}

export function nextAvailableSlug(
  baseSlug: string,
  takenSlugs: Iterable<string>,
): string {
  const taken = new Set(takenSlugs);
  if (!taken.has(baseSlug)) {
    return baseSlug;
  }

  let suffix = 2;
  let candidate = `${baseSlug}-${suffix}`;
  while (taken.has(candidate)) {
    suffix += 1;
    candidate = `${baseSlug}-${suffix}`;
  }

  return candidate;
}

async function allocateBrandSlug(
  baseSlug: string,
  currentKitchenId?: string,
): Promise<string> {
  const matches = await prisma.kitchen.findMany({
    where: {
      OR: [
        { brandSlug: baseSlug },
        { brandSlug: { startsWith: `${baseSlug}-` } },
      ],
      ...(currentKitchenId ? { id: { not: currentKitchenId } } : {}),
    },
    select: { brandSlug: true },
  });

  return nextAvailableSlug(
    baseSlug,
    matches.map((kitchen) => kitchen.brandSlug),
  );
}

function toPrivateKitchenProfile(kitchen: {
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
  licenseUploads: { fileName: string }[];
}): PrivateKitchenProfile {
  return {
    id: kitchen.id,
    userId: kitchen.userId,
    brandName: kitchen.brandName,
    brandSlug: kitchen.brandSlug,
    avatarStorageKey: kitchen.avatarStorageKey,
    neighborhoodPublic: kitchen.neighborhoodPublic,
    legalName: kitchen.legalName,
    email: kitchen.email,
    phone: kitchen.phone,
    streetLine1: kitchen.streetLine1,
    streetLine2: kitchen.streetLine2,
    city: kitchen.city,
    state: kitchen.state,
    postalCode: kitchen.postalCode,
    inspectionStatus: kitchen.inspectionStatus,
    licenseUploadCount: kitchen.licenseUploads.length,
    latestLicenseFileName: kitchen.licenseUploads[0]?.fileName ?? null,
  };
}

const privateKitchenInclude = {
  licenseUploads: {
    orderBy: { uploadedAt: "desc" as const },
    select: { fileName: true, storageKey: true, contentType: true },
  },
};

export async function getKitchenForUser(
  userId: string,
): Promise<PrivateKitchenProfile | null> {
  const kitchen = await prisma.kitchen.findUnique({
    where: { userId },
    include: privateKitchenInclude,
  });

  return kitchen ? toPrivateKitchenProfile(kitchen) : null;
}

export async function getKitchenLicenseForUser(userId: string): Promise<{
  storageKey: string;
  fileName: string;
  contentType: string;
} | null> {
  const kitchen = await prisma.kitchen.findUnique({
    where: { userId },
    include: {
      licenseUploads: {
        orderBy: { uploadedAt: "desc" },
        take: 1,
        select: { storageKey: true, fileName: true, contentType: true },
      },
    },
  });

  return kitchen?.licenseUploads[0] ?? null;
}

export async function getPublicKitchenBySlug(
  brandSlug: string,
): Promise<PublicKitchen | null> {
  const kitchen = await prisma.kitchen.findUnique({
    where: { brandSlug },
    include: {
      licenseUploads: { select: { id: true } },
    },
  });

  if (!kitchen) {
    return null;
  }

  const record: PrivateKitchenDomainRecord = {
    brandName: kitchen.brandName,
    brandSlug: kitchen.brandSlug,
    avatarStorageKey: kitchen.avatarStorageKey,
    neighborhoodPublic: kitchen.neighborhoodPublic,
    licenseUploadCount: kitchen.licenseUploads.length,
    legalName: kitchen.legalName,
    email: kitchen.email,
    phone: kitchen.phone,
    streetLine1: kitchen.streetLine1,
    streetLine2: kitchen.streetLine2,
    city: kitchen.city,
    state: kitchen.state,
    postalCode: kitchen.postalCode,
    latitude: kitchen.latitude?.toString() ?? null,
    longitude: kitchen.longitude?.toString() ?? null,
    licenseStorageKey: null,
  };

  return toPublicKitchen(record);
}

export async function getPublicAvatarForSlug(brandSlug: string): Promise<{
  storageKey: string;
} | null> {
  const kitchen = await prisma.kitchen.findUnique({
    where: { brandSlug },
    select: { avatarStorageKey: true },
  });

  if (!kitchen?.avatarStorageKey) {
    return null;
  }

  return { storageKey: kitchen.avatarStorageKey };
}

export async function saveKitchenProfileForUser(input: {
  userId: string;
  sessionEmail: string;
  fields: KitchenProfileFields;
}): Promise<
  | { ok: true; kitchen: PrivateKitchenProfile }
  | { ok: false; fieldErrors: Record<string, string> }
> {
  const validated = validateKitchenProfileFields(input.fields);
  if (!validated.ok) {
    return validated;
  }

  const existing = await prisma.kitchen.findUnique({
    where: { userId: input.userId },
    select: { id: true, brandSlug: true, email: true },
  });

  const brandSlug = await allocateBrandSlug(
    validated.brandSlugBase,
    existing?.id,
  );

  const email =
    validated.email ?? existing?.email ?? input.sessionEmail.trim() ?? null;

  const data = {
    brandName: validated.brandName,
    brandSlug,
    neighborhoodPublic: validated.neighborhoodPublic,
    legalName: validated.legalName,
    email,
    phone: validated.phone,
    streetLine1: validated.address?.streetLine1 ?? null,
    streetLine2: validated.address?.streetLine2 ?? null,
    city: validated.address?.city ?? null,
    state: validated.address?.state ?? null,
    postalCode: validated.address?.postalCode ?? null,
  };

  const kitchen = existing
    ? await prisma.kitchen.update({
        where: { id: existing.id },
        data,
        include: privateKitchenInclude,
      })
    : await prisma.kitchen.create({
        data: {
          userId: input.userId,
          inspectionStatus: "unknown",
          ...data,
        },
        include: privateKitchenInclude,
      });

  if (validated.address) {
    await saveKitchenCoordinates(kitchen.id, validated.address);
  }

  return { ok: true, kitchen: toPrivateKitchenProfile(kitchen) };
}

export async function saveKitchenCoordinates(
  kitchenId: string,
  address: {
    streetLine1: string;
    city: string;
    state: string;
    postalCode: string;
  },
): Promise<{ lat: number; lng: number } | null> {
  const point = await geocodeBaltimoreAddress(address);
  if (!point) {
    return null;
  }

  await prisma.kitchen.update({
    where: { id: kitchenId },
    data: {
      latitude: decimalCoordinate(point.lat),
      longitude: decimalCoordinate(point.lng),
    },
  });

  return { lat: point.lat, lng: point.lng };
}
