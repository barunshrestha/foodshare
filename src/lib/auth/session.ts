import type { PublicKitchenBrand } from "@/lib/identity";

export type AuthSession = {
  userId: string;
  /** Private account email. Never render this on a public kitchen surface. */
  email: string;
  publicKitchenBrand: PublicKitchenBrand | null;
};

export type AuthJsSessionLike = {
  user?: {
    id?: string | null;
    email?: string | null;
  } | null;
} | null;

/**
 * Map an Auth.js session into the app session shape.
 * Email stays on the private session object and must not be copied onto public kitchen payloads.
 */
export function mapAuthSession(
  session: AuthJsSessionLike,
): AuthSession | null {
  const userId = session?.user?.id?.trim();
  const email = session?.user?.email?.trim();

  if (!userId || !email) {
    return null;
  }

  return {
    userId,
    email,
    publicKitchenBrand: null,
  };
}

export function isSignedIn(session: AuthSession | null): session is AuthSession {
  return session !== null;
}
