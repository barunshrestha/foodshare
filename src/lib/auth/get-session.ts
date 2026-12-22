import { auth } from "@/auth";
import { mapAuthSession, type AuthSession } from "@/lib/auth/session";

/**
 * Read the current Auth.js session for server components and the app shell.
 */
export async function getSession(): Promise<AuthSession | null> {
  const session = await auth();
  return mapAuthSession(session);
}
