import { getSession } from "@/lib/auth/get-session";
import { isSignedIn } from "@/lib/auth/session";
import { lookupTax } from "@/lib/checkout/tax";

export async function POST(request: Request) {
  const session = await getSession();
  if (!isSignedIn(session)) {
    return Response.json({ ok: false }, { status: 401 });
  }

  const body = (await request.json()) as {
    streetLine1?: string;
    city?: string;
    state?: string;
    postalCode?: string;
    taxableCents?: number;
  };

  if (
    !body.streetLine1 ||
    !body.city ||
    !body.state ||
    !body.postalCode ||
    typeof body.taxableCents !== "number"
  ) {
    return Response.json({ ok: false }, { status: 400 });
  }

  const tax = await lookupTax({
    streetLine1: body.streetLine1,
    city: body.city,
    state: body.state,
    postalCode: body.postalCode,
    taxableCents: body.taxableCents,
  });

  return Response.json(tax);
}
