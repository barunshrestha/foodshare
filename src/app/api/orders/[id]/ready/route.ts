import { getSession } from "@/lib/auth/get-session";
import { isSignedIn } from "@/lib/auth/session";
import { markOrderReadyForPickup } from "@/lib/delivery/ready";

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const session = await getSession();
  if (!isSignedIn(session)) {
    return Response.json({ ok: false, message: "Sign in required." }, { status: 401 });
  }

  const { id } = await context.params;
  const result = await markOrderReadyForPickup({
    orderId: id,
    kitchenUserId: session.userId,
  });

  return Response.json(result, { status: result.ok ? 200 : 400 });
}
