import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

export const AVATAR_MAX_BYTES = 5 * 1024 * 1024;
export const LICENSE_MAX_BYTES = 10 * 1024 * 1024;
export const PHOTO_MAX_BYTES = 5 * 1024 * 1024;
export const RECEIPT_MAX_BYTES = 10 * 1024 * 1024;

const AVATAR_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

const LICENSE_TYPES: Record<string, string> = {
  "application/pdf": "pdf",
  "image/jpeg": "jpg",
  "image/png": "png",
};

const PHOTO_TYPES = AVATAR_TYPES;
const RECEIPT_TYPES = LICENSE_TYPES;

export type UploadKind = "avatar" | "license" | "photo" | "receipt";

export type UploadFileInput = {
  name: string;
  type: string;
  size: number;
  bytes: Buffer;
};

export type UploadValidationResult =
  | {
      ok: true;
      contentType: string;
      extension: string;
      fileName: string;
      bytes: Buffer;
    }
  | { ok: false; error: string };

export function getUploadRoot(): string {
  return path.join(process.cwd(), ".data", "uploads");
}

export function resolveStoragePath(storageKey: string): string {
  const root = path.resolve(getUploadRoot());
  const resolved = path.resolve(root, storageKey);

  if (resolved !== root && !resolved.startsWith(`${root}${path.sep}`)) {
    throw new Error("Invalid storage key.");
  }

  return resolved;
}

function matchesMagicBytes(contentType: string, bytes: Buffer): boolean {
  if (contentType === "image/jpeg") {
    return bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  }

  if (contentType === "image/png") {
    return (
      bytes.length >= 8 &&
      bytes[0] === 0x89 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x4e &&
      bytes[3] === 0x47
    );
  }

  if (contentType === "image/webp") {
    return (
      bytes.length >= 12 &&
      bytes.subarray(0, 4).toString("ascii") === "RIFF" &&
      bytes.subarray(8, 12).toString("ascii") === "WEBP"
    );
  }

  if (contentType === "application/pdf") {
    return bytes.subarray(0, 4).toString("ascii") === "%PDF";
  }

  return false;
}

export function validateUploadFile(
  file: UploadFileInput | null,
  kind: UploadKind,
): UploadValidationResult {
  if (!file || file.size <= 0 || file.bytes.length === 0) {
    return {
      ok: false,
      error:
        kind === "avatar"
          ? "Choose an avatar image."
          : kind === "photo"
            ? "Add a photo."
            : kind === "receipt"
              ? "Choose a receipt file."
              : "Choose a license file.",
    };
  }

  const maxBytes =
    kind === "avatar" || kind === "photo"
      ? kind === "photo"
        ? PHOTO_MAX_BYTES
        : AVATAR_MAX_BYTES
      : kind === "receipt"
        ? RECEIPT_MAX_BYTES
        : LICENSE_MAX_BYTES;
  if (file.size > maxBytes || file.bytes.length > maxBytes) {
    return {
      ok: false,
      error:
        kind === "avatar"
          ? "Avatar must be 5 MB or smaller."
          : kind === "photo"
            ? "Photo must be 5 MB or smaller."
            : kind === "receipt"
              ? "Receipt must be 10 MB or smaller."
              : "License file must be 10 MB or smaller.",
    };
  }

  const allowed =
    kind === "avatar"
      ? AVATAR_TYPES
      : kind === "photo"
        ? PHOTO_TYPES
        : kind === "receipt"
          ? RECEIPT_TYPES
          : LICENSE_TYPES;
  const extension = allowed[file.type];
  if (!extension || !matchesMagicBytes(file.type, file.bytes)) {
    return {
      ok: false,
      error:
        kind === "avatar" || kind === "photo"
          ? kind === "photo"
            ? "Photo must be a JPEG, PNG, or WebP image."
            : "Avatar must be a JPEG, PNG, or WebP image."
          : kind === "receipt"
            ? "Receipt must be a PDF, JPEG, or PNG file."
            : "License must be a PDF, JPEG, or PNG file.",
    };
  }

  const fileName = file.name.trim() || `${kind}.${extension}`;

  return {
    ok: true,
    contentType: file.type,
    extension,
    fileName,
    bytes: file.bytes,
  };
}

export async function fileFromFormData(
  value: FormDataEntryValue | null,
): Promise<UploadFileInput | null> {
  if (!(value instanceof File)) {
    return null;
  }

  return {
    name: value.name,
    type: value.type,
    size: value.size,
    bytes: Buffer.from(await value.arrayBuffer()),
  };
}

export function buildAvatarStorageKey(kitchenId: string, extension: string): string {
  return path.posix.join("kitchens", kitchenId, `avatar.${extension}`);
}

export function buildBroadcastPhotoStorageKey(
  kitchenId: string,
  broadcastId: string,
  photoId: string,
  extension: string,
): string {
  return path.posix.join(
    "kitchens",
    kitchenId,
    "broadcasts",
    broadcastId,
    "photos",
    `${photoId}.${extension}`,
  );
}

export function buildBroadcastReceiptStorageKey(
  kitchenId: string,
  broadcastId: string,
  receiptId: string,
  extension: string,
): string {
  return path.posix.join(
    "kitchens",
    kitchenId,
    "broadcasts",
    broadcastId,
    "receipts",
    `${receiptId}.${extension}`,
  );
}

export function contentTypeForStorageKey(storageKey: string): string {
  if (storageKey.endsWith(".png")) {
    return "image/png";
  }
  if (storageKey.endsWith(".webp")) {
    return "image/webp";
  }
  if (storageKey.endsWith(".pdf")) {
    return "application/pdf";
  }
  return "image/jpeg";
}

export function buildLicenseStorageKey(
  kitchenId: string,
  uploadId: string,
  extension: string,
): string {
  return path.posix.join("kitchens", kitchenId, "licenses", `${uploadId}.${extension}`);
}

export async function writeStorageObject(
  storageKey: string,
  bytes: Buffer,
): Promise<void> {
  const filePath = resolveStoragePath(storageKey);
  await mkdir(path.dirname(filePath), { recursive: true });
  await writeFile(filePath, bytes);
}

export async function readStorageObject(
  storageKey: string,
): Promise<Buffer | null> {
  try {
    return await readFile(resolveStoragePath(storageKey));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      return null;
    }
    throw error;
  }
}
