import { getSession } from "@/lib/auth/get-session";
import { isSignedIn } from "@/lib/auth/session";
import { getOwnedBroadcastReceipt } from "@/lib/broadcast/receipts";
import { getKitchenForUser } from "@/lib/kitchen/profile";
import {
  contentTypeForStorageKey,
  readStorageObject,
} from "@/lib/kitchen/storage";

export async function GET(
  _request: Request,
  context: { params: Promise<{ receiptId: string }> },
) {
  const session = await getSession();
  if (!isSignedIn(session)) {
    return new Response("Sign in to view this receipt.", { status: 401 });
  }

  const kitchen = await getKitchenForUser(session.userId);
  if (!kitchen) {
    return new Response("Receipt not found.", { status: 404 });
  }

  const { receiptId } = await context.params;
  const receipt = await getOwnedBroadcastReceipt(kitchen.id, receiptId);
  if (!receipt?.storageKey) {
    return new Response("Receipt not found.", { status: 404 });
  }

  const bytes = await readStorageObject(receipt.storageKey);
  if (!bytes) {
    return new Response("Receipt not found.", { status: 404 });
  }

  return new Response(new Uint8Array(bytes), {
    headers: {
      "Content-Type": contentTypeForStorageKey(receipt.storageKey),
      "Cache-Control": "private, no-store",
    },
  });
}
