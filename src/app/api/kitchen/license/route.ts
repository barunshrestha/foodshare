import { getSession } from "@/lib/auth/get-session";
import { isSignedIn } from "@/lib/auth/session";
import { getKitchenLicenseForUser } from "@/lib/kitchen/profile";
import { readStorageObject } from "@/lib/kitchen/storage";

export async function GET() {
  const session = await getSession();
  if (!isSignedIn(session)) {
    return new Response("Sign in to view this license file.", { status: 401 });
  }

  const license = await getKitchenLicenseForUser(session.userId);
  if (!license) {
    return new Response("License file not found.", { status: 404 });
  }

  const bytes = await readStorageObject(license.storageKey);
  if (!bytes) {
    return new Response("License file not found.", { status: 404 });
  }

  return new Response(new Uint8Array(bytes), {
    headers: {
      "Content-Type": license.contentType,
      "Content-Disposition": `inline; filename="${license.fileName.replace(/"/g, "")}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
