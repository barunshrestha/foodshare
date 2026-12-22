import type { PublicKitchenBrand } from "@/lib/identity";

export type AuthSession = {
  userId: string;
  /** Private account email. Never render this on a public kitchen surface. */
  email: string;
  publicKitchenBrand: PublicKitchenBrand | null;
};

/**
 * Session-aware shell helper.
 * Auth.js magic link is planned; until secrets and mail are configured the app stays signed out.
 */
export async function getSession(): Promise<AuthSession | null> {
  return null;
}

export function isSignedIn(session: AuthSession | null): session is AuthSession {
  return session !== null;
}
