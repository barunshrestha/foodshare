"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/get-session";
import { isSignedIn } from "@/lib/auth/session";
import {
  readBroadcastDraftFields,
  saveBroadcastDraftForKitchen,
} from "@/lib/broadcast/draft";
import { publishBroadcastForKitchen } from "@/lib/broadcast/publish";
import {
  uploadBroadcastPhotoForKitchen,
  uploadBroadcastReceiptForKitchen,
} from "@/lib/broadcast/receipts";
import type { BroadcastActionState } from "@/lib/broadcast/types";
import { getKitchenForUser } from "@/lib/kitchen/profile";

async function requireKitchen() {
  const session = await getSession();
  if (!isSignedIn(session)) {
    return { error: "Sign in to publish a meal." as const, kitchen: null };
  }

  const kitchen = await getKitchenForUser(session.userId);
  if (!kitchen) {
    return { error: "Save a kitchen profile before publishing." as const, kitchen: null };
  }

  return { error: null, kitchen };
}

function revalidateShare(broadcastId?: string) {
  revalidatePath("/share");
  if (broadcastId) {
    revalidatePath(`/share/${broadcastId}`);
  }
}

export async function saveBroadcastDraft(
  _previousState: BroadcastActionState,
  formData: FormData,
): Promise<BroadcastActionState> {
  const auth = await requireKitchen();
  if (!auth.kitchen) {
    return { status: "error", message: auth.error ?? "Sign in to publish a meal." };
  }

  const saved = await saveBroadcastDraftForKitchen({
    kitchenId: auth.kitchen.id,
    fields: readBroadcastDraftFields(formData),
  });

  if (!saved.ok) {
    return {
      status: "error",
      message: "Fix the highlighted fields and try again.",
      fieldErrors: saved.fieldErrors,
    };
  }

  revalidateShare(saved.broadcastId);
  return {
    status: "success",
    message: "Draft saved",
    broadcastId: saved.broadcastId,
  };
}

export async function uploadBroadcastPhoto(
  _previousState: BroadcastActionState,
  formData: FormData,
): Promise<BroadcastActionState> {
  const auth = await requireKitchen();
  if (!auth.kitchen) {
    return { status: "error", message: auth.error ?? "Sign in to publish a meal." };
  }

  const broadcastId = String(formData.get("broadcastId") ?? "");
  const uploaded = await uploadBroadcastPhotoForKitchen({
    kitchenId: auth.kitchen.id,
    broadcastId,
    file: formData.get("photo"),
    fields: readBroadcastDraftFields(formData),
  });

  if (!uploaded.ok) {
    return { status: "error", message: uploaded.error };
  }

  revalidateShare(uploaded.broadcastId);
  return {
    status: "success",
    message: "Photo added",
    broadcastId: uploaded.broadcastId,
  };
}

export async function uploadBroadcastReceipt(
  _previousState: BroadcastActionState,
  formData: FormData,
): Promise<BroadcastActionState> {
  const auth = await requireKitchen();
  if (!auth.kitchen) {
    return { status: "error", message: auth.error ?? "Sign in to publish a meal." };
  }

  const broadcastId = String(formData.get("broadcastId") ?? "");
  const uploaded = await uploadBroadcastReceiptForKitchen({
    kitchenId: auth.kitchen.id,
    broadcastId,
    file: formData.get("receipt"),
    storeName: String(formData.get("storeName") ?? ""),
    purchasedOn: String(formData.get("purchasedOn") ?? ""),
    fields: readBroadcastDraftFields(formData),
  });

  if (!uploaded.ok) {
    return { status: "error", message: uploaded.error };
  }

  revalidateShare(uploaded.broadcastId);
  return {
    status: "success",
    message: uploaded.needsManualEntry
      ? "Receipt uploaded. Check the store and purchase date."
      : "Receipt uploaded",
    broadcastId: uploaded.broadcastId,
  };
}

export async function publishBroadcast(
  _previousState: BroadcastActionState,
  formData: FormData,
): Promise<BroadcastActionState> {
  const auth = await requireKitchen();
  if (!auth.kitchen) {
    return { status: "error", message: auth.error ?? "Sign in to publish a meal." };
  }

  const published = await publishBroadcastForKitchen({
    kitchenId: auth.kitchen.id,
    fields: readBroadcastDraftFields(formData),
  });

  if (!published.ok) {
    return {
      status: "error",
      message: published.message,
      fieldErrors: published.fieldErrors,
    };
  }

  revalidateShare(published.broadcastId);
  redirect(`/share/${published.broadcastId}`);
}
