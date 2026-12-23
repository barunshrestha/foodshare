import { getSession } from "@/lib/auth/get-session";
import { isSignedIn } from "@/lib/auth/session";
import { getOwnedBroadcastPhoto } from "@/lib/broadcast/receipts";
import { getKitchenForUser } from "@/lib/kitchen/profile";
import {
  contentTypeForStorageKey,
  readStorageObject,
} from "@/lib/kitchen/storage";

export async function GET(
  _request: Request,
  context: { params: Promise<{ photoId: string }> },
) {
  const session = await getSession();
  if (!isSignedIn(session)) {
    return new Response("Sign in to view this photo.", { status: 401 });
  }

  const kitchen = await getKitchenForUser(session.userId);
  if (!kitchen) {
    return new Response("Photo not found.", { status: 404 });
  }

  const { photoId } = await context.params;
  const photo = await getOwnedBroadcastPhoto(kitchen.id, photoId);
  if (!photo) {
    return new Response("Photo not found.", { status: 404 });
  }

  const bytes = await readStorageObject(photo.storageKey);
  if (!bytes) {
    return new Response("Photo not found.", { status: 404 });
  }

  return new Response(new Uint8Array(bytes), {
    headers: {
      "Content-Type": contentTypeForStorageKey(photo.storageKey),
      "Cache-Control": "private, no-store",
    },
  });
}
