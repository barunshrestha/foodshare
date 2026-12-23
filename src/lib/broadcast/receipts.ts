import { prisma } from "../db";
import {
  buildBroadcastPhotoStorageKey,
  buildBroadcastReceiptStorageKey,
  fileFromFormData,
  validateUploadFile,
  writeStorageObject,
} from "../kitchen/storage";
import { extractReceiptText } from "./ocr";
import {
  requireOwnedDraft,
  saveBroadcastDraftForKitchen,
  type BroadcastDraftFields,
} from "./draft";

async function ensureOwnedDraft(input: {
  kitchenId: string;
  broadcastId: string;
  fields?: BroadcastDraftFields;
}): Promise<{ ok: true; broadcastId: string } | { ok: false; error: string }> {
  if (input.broadcastId) {
    const draft = await requireOwnedDraft(input.kitchenId, input.broadcastId);
    if (!draft) {
      return { ok: false, error: "Save a draft before adding files." };
    }
    return { ok: true, broadcastId: draft.id };
  }

  if (!input.fields) {
    return { ok: false, error: "Save a draft before adding files." };
  }

  const saved = await saveBroadcastDraftForKitchen({
    kitchenId: input.kitchenId,
    fields: input.fields,
  });
  if (!saved.ok) {
    return {
      ok: false,
      error: "Add a title, food price, and max portions before uploading.",
    };
  }

  return { ok: true, broadcastId: saved.broadcastId };
}

export async function uploadBroadcastPhotoForKitchen(input: {
  kitchenId: string;
  broadcastId: string;
  file: FormDataEntryValue | null;
  fields?: BroadcastDraftFields;
}): Promise<
  { ok: true; broadcastId: string } | { ok: false; error: string }
> {
  const validated = validateUploadFile(await fileFromFormData(input.file), "photo");
  if (!validated.ok) {
    return { ok: false, error: validated.error };
  }

  const draft = await ensureOwnedDraft(input);
  if (!draft.ok) {
    return draft;
  }

  const photo = await prisma.broadcastPhoto.create({
    data: {
      broadcastId: draft.broadcastId,
      storageKey: "pending",
      sortOrder: await prisma.broadcastPhoto.count({
        where: { broadcastId: draft.broadcastId },
      }),
    },
  });

  const storageKey = buildBroadcastPhotoStorageKey(
    input.kitchenId,
    draft.broadcastId,
    photo.id,
    validated.extension,
  );
  await writeStorageObject(storageKey, validated.bytes);
  await prisma.broadcastPhoto.update({
    where: { id: photo.id },
    data: { storageKey },
  });

  return { ok: true, broadcastId: draft.broadcastId };
}

export async function uploadBroadcastReceiptForKitchen(input: {
  kitchenId: string;
  broadcastId: string;
  file: FormDataEntryValue | null;
  storeName: string;
  purchasedOn: string;
  fields?: BroadcastDraftFields;
}): Promise<
  | {
      ok: true;
      broadcastId: string;
      storeName: string;
      purchasedOn: string;
      needsManualEntry: boolean;
    }
  | { ok: false; error: string }
> {
  const validated = validateUploadFile(
    await fileFromFormData(input.file),
    "receipt",
  );
  if (!validated.ok) {
    return { ok: false, error: validated.error };
  }

  const draft = await ensureOwnedDraft(input);
  if (!draft.ok) {
    return draft;
  }

  const ocr = await extractReceiptText({
    bytes: validated.bytes,
    contentType: validated.contentType,
  });

  const storeName = input.storeName.trim() || ocr.storeName || "";
  const purchasedOnValue = input.purchasedOn.trim() || ocr.purchasedOn || "";
  if (!storeName || !purchasedOnValue) {
    return {
      ok: false,
      error:
        "Enter the store and purchase date, or correct them after OCR. Manual entry is required when OCR cannot read them.",
    };
  }

  const purchasedOn = new Date(`${purchasedOnValue}T00:00:00.000Z`);

  const receipt = await prisma.receipt.create({
    data: {
      kitchenId: input.kitchenId,
      broadcastId: draft.broadcastId,
      entryMethod: "upload",
      storageKey: "pending",
      ocrText: ocr.text || null,
      storeName,
      purchasedOn,
    },
  });

  const storageKey = buildBroadcastReceiptStorageKey(
    input.kitchenId,
    draft.broadcastId,
    receipt.id,
    validated.extension,
  );
  await writeStorageObject(storageKey, validated.bytes);
  await prisma.receipt.update({
    where: { id: receipt.id },
    data: { storageKey },
  });
  await prisma.ingredient.updateMany({
    where: { broadcastId: draft.broadcastId },
    data: {
      receiptId: receipt.id,
      storeName,
      purchasedOn,
    },
  });

  return {
    ok: true,
    broadcastId: draft.broadcastId,
    storeName,
    purchasedOn: purchasedOnValue,
    needsManualEntry: ocr.needsManualEntry,
  };
}

export async function getOwnedBroadcastPhoto(
  kitchenId: string,
  photoId: string,
) {
  return prisma.broadcastPhoto.findFirst({
    where: { id: photoId, broadcast: { kitchenId } },
    select: { storageKey: true },
  });
}

export async function getOwnedBroadcastReceipt(
  kitchenId: string,
  receiptId: string,
) {
  return prisma.receipt.findFirst({
    where: { id: receiptId, kitchenId },
    select: { storageKey: true, storeName: true },
  });
}
