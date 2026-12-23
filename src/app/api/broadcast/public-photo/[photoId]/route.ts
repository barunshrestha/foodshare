import { getDiscoverableBroadcastPhoto } from "@/lib/discovery/query";
import {
  contentTypeForStorageKey,
  readStorageObject,
} from "@/lib/kitchen/storage";

export async function GET(
  _request: Request,
  context: { params: Promise<{ photoId: string }> },
) {
  const { photoId } = await context.params;
  const photo = await getDiscoverableBroadcastPhoto(photoId);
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
      "Cache-Control": "public, max-age=30",
    },
  });
}
