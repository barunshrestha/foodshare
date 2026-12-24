"use server";

import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/auth/get-session";
import { isSignedIn } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import {
  getKitchenForUser,
  readKitchenProfileFields,
  saveKitchenProfileForUser,
  type KitchenActionState,
} from "@/lib/kitchen/profile";
import {
  buildAvatarStorageKey,
  buildLicenseStorageKey,
  fileFromFormData,
  validateUploadFile,
  writeStorageObject,
} from "@/lib/kitchen/storage";

function signedOutState(): KitchenActionState {
  return {
    status: "error",
    message: "Sign in to manage a kitchen.",
  };
}

function revalidateKitchenPages(brandSlug?: string | null) {
  revalidatePath("/profile");
  revalidatePath("/profile/kitchen");
  revalidatePath("/", "layout");
  if (brandSlug) {
    revalidatePath(`/kitchens/${brandSlug}`);
  }
}

export async function saveKitchenProfile(
  _previousState: KitchenActionState,
  formData: FormData,
): Promise<KitchenActionState> {
  const session = await getSession();
  if (!isSignedIn(session)) {
    return signedOutState();
  }

  const result = await saveKitchenProfileForUser({
    userId: session.userId,
    sessionEmail: session.email,
    fields: readKitchenProfileFields(formData),
  });

  if (!result.ok) {
    return {
      status: "error",
      message: "Fix the highlighted fields and try again.",
      fieldErrors: result.fieldErrors,
    };
  }

  revalidateKitchenPages(result.kitchen.brandSlug);

  return {
    status: "success",
    message: "Kitchen profile saved",
  };
}

export async function uploadKitchenAvatar(
  _previousState: KitchenActionState,
  formData: FormData,
): Promise<KitchenActionState> {
  const session = await getSession();
  if (!isSignedIn(session)) {
    return signedOutState();
  }

  const kitchen = await getKitchenForUser(session.userId);
  if (!kitchen) {
    return {
      status: "error",
      message: "Save your kitchen profile before uploading an avatar.",
    };
  }

  const validated = validateUploadFile(
    await fileFromFormData(formData.get("avatar")),
    "avatar",
  );
  if (!validated.ok) {
    return { status: "error", message: validated.error };
  }

  const storageKey = buildAvatarStorageKey(kitchen.id, validated.extension);
  await writeStorageObject(storageKey, validated.bytes);
  await prisma.kitchen.update({
    where: { id: kitchen.id },
    data: { avatarStorageKey: storageKey },
  });

  revalidateKitchenPages(kitchen.brandSlug);

  return {
    status: "success",
    message: "Avatar saved",
  };
}

export async function uploadKitchenLicense(
  _previousState: KitchenActionState,
  formData: FormData,
): Promise<KitchenActionState> {
  const session = await getSession();
  if (!isSignedIn(session)) {
    return signedOutState();
  }

  const kitchen = await getKitchenForUser(session.userId);
  if (!kitchen) {
    return {
      status: "error",
      message: "Save your kitchen profile before uploading a license.",
    };
  }

  const validated = validateUploadFile(
    await fileFromFormData(formData.get("license")),
    "license",
  );
  if (!validated.ok) {
    return { status: "error", message: validated.error };
  }

  const upload = await prisma.licenseUpload.create({
    data: {
      kitchenId: kitchen.id,
      storageKey: "pending",
      fileName: validated.fileName,
      contentType: validated.contentType,
    },
  });

  const storageKey = buildLicenseStorageKey(
    kitchen.id,
    upload.id,
    validated.extension,
  );

  try {
    await writeStorageObject(storageKey, validated.bytes);
    await prisma.licenseUpload.update({
      where: { id: upload.id },
      data: { storageKey },
    });
  } catch (error) {
    await prisma.licenseUpload.delete({ where: { id: upload.id } });
    throw error;
  }

  revalidateKitchenPages(kitchen.brandSlug);

  return {
    status: "success",
    message: "License uploaded",
  };
}
