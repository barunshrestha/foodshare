import { getSession } from "@/lib/auth/get-session";
import { isSignedIn } from "@/lib/auth/session";
import { placeCheckoutOrder } from "@/lib/checkout/place-order";

export async function POST(request: Request) {
  const session = await getSession();
  if (!isSignedIn(session)) {
    return Response.json({ ok: false, message: "Sign in required." }, { status: 401 });
  }

  const body = (await request.json()) as {
    listingId?: string;
    quantity?: number;
    fulfillment?: "pickup" | "delivery";
    deliveryProvider?: "doordash" | "uber_eats" | null;
    streetLine1?: string;
    streetLine2?: string;
    city?: string;
    state?: string;
    postalCode?: string;
    tipDollars?: string;
    allergenAcknowledged?: boolean;
  };

  if (!body.listingId || !body.fulfillment) {
    return Response.json({ ok: false, message: "Missing checkout details." }, { status: 400 });
  }

  const result = await placeCheckoutOrder({
    listingId: body.listingId,
    claimerUserId: session.userId,
    quantity: body.quantity ?? 1,
    fulfillment: body.fulfillment,
    deliveryProvider: body.deliveryProvider ?? null,
    streetLine1: body.streetLine1 ?? "",
    streetLine2: body.streetLine2 ?? "",
    city: body.city ?? "",
    state: body.state ?? "",
    postalCode: body.postalCode ?? "",
    tipDollars: body.tipDollars ?? "",
    allergenAcknowledged: Boolean(body.allergenAcknowledged),
  });

  return Response.json(result, { status: result.ok ? 200 : 400 });
}
