import { getSession } from "@/lib/auth/get-session";
import { isSignedIn } from "@/lib/auth/session";
import { canRecordFakePaid } from "@/lib/checkout/payment";
import { prisma } from "@/lib/db";
import { recordFakePaid } from "@/lib/delivery/ready";

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  if (!canRecordFakePaid()) {
    return Response.json({ ok: false }, { status: 404 });
  }

  const session = await getSession();
  if (!isSignedIn(session)) {
    return Response.json({ ok: false }, { status: 401 });
  }

  const { id } = await context.params;
  const order = await prisma.order.findUnique({
    where: { id },
    include: { broadcast: { include: { kitchen: true } } },
  });

  if (
    !order ||
    (order.claimerUserId !== session.userId &&
      order.broadcast.kitchen.userId !== session.userId)
  ) {
    return Response.json({ ok: false }, { status: 404 });
  }

  await recordFakePaid(id);
  return Response.json({ ok: true });
}
