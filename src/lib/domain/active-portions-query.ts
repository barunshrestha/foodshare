import { prisma } from "@/lib/db";

/**
 * Reads the Postgres invariant used by later checkout transactions.
 * Issue 08 will call this inside a row lock. This story only exposes the query.
 */
export async function getBroadcastActivePortions(
  broadcastId: string,
): Promise<number> {
  const rows = await prisma.$queryRaw<
    Array<{ broadcast_active_portions: number }>
  >`SELECT broadcast_active_portions(${broadcastId}) AS broadcast_active_portions`;

  return Number(rows[0]?.broadcast_active_portions ?? 0);
}
