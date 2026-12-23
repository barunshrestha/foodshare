import { getPublicAvatarForSlug } from "@/lib/kitchen/profile";
import { readStorageObject } from "@/lib/kitchen/storage";

function contentTypeForKey(storageKey: string): string {
  if (storageKey.endsWith(".png")) {
    return "image/png";
  }
  if (storageKey.endsWith(".webp")) {
    return "image/webp";
  }
  return "image/jpeg";
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ brandSlug: string }> },
) {
  const { brandSlug } = await context.params;
  const avatar = await getPublicAvatarForSlug(brandSlug);

  if (!avatar) {
    return new Response("Avatar not found.", { status: 404 });
  }

  const bytes = await readStorageObject(avatar.storageKey);
  if (!bytes) {
    return new Response("Avatar not found.", { status: 404 });
  }

  return new Response(new Uint8Array(bytes), {
    headers: {
      "Content-Type": contentTypeForKey(avatar.storageKey),
      "Cache-Control": "public, max-age=60",
    },
  });
}
