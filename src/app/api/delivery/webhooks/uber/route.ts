import { readUberDirectEnv } from "@/lib/delivery/env";

export async function POST() {
  if (readUberDirectEnv().mode === "stub") {
    return Response.json({ ok: false, reason: "Live webhooks are off in stub mode." }, { status: 503 });
  }

  return Response.json({ ok: true });
}
