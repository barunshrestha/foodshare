import { auth } from "@/auth";
import { mapAuthSession, type AuthSession } from "@/lib/auth/session";
import { prisma } from "@/lib/db";

/**
 * Read the current Auth.js session for server components and the app shell.
 * The saved kitchen brand is public. Legal identity stays off this object.
 */
export async function getSession(): Promise<AuthSession | null> {
  const session = mapAuthSession(await auth());
  if (!session) {
    return null;
  }

  const kitchen = await prisma.kitchen.findUnique({
    where: { userId: session.userId },
    select: { brandName: true, brandSlug: true },
  });

  return {
    ...session,
    publicKitchenBrand: kitchen
      ? { brandName: kitchen.brandName, brandSlug: kitchen.brandSlug }
      : null,
  };
}
