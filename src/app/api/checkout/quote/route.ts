import { getSession } from "@/lib/auth/get-session";
import { isSignedIn } from "@/lib/auth/session";
import { quoteListingDelivery } from "@/lib/delivery/quote";

export async function POST(request: Request) {
  const session = await getSession();
  if (!isSignedIn(session)) {
    return Response.json({ ok: false, reason: "Sign in required." }, { status: 401 });
  }

  const body = (await request.json()) as {
    listingId?: string;
    dropoff?: {
      streetLine1: string;
      streetLine2?: string;
      city: string;
      state: string;
      postalCode: string;
    };
    pickup?: unknown;
  };

  if (!body.listingId || !body.dropoff) {
    return Response.json({ ok: false, reason: "Missing quote details." }, { status: 400 });
  }

  const result = await quoteListingDelivery({
    listingId: body.listingId,
    dropoff: body.dropoff,
    pickupOverride: body.pickup,
  });

  return Response.json(result);
}
