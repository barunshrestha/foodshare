/**
 * Auth.js magic link is the sign-in method.
 * Secrets stay in environment variables. The login form stays blocked until
 * AUTH_SECRET, mail settings, and DATABASE_URL are present.
 */

export type MagicLinkEnvStatus = {
  authSecretConfigured: boolean;
  emailProviderConfigured: boolean;
  databaseConfigured: boolean;
  readyForMagicLink: boolean;
};

export function getMagicLinkEnvStatus(): MagicLinkEnvStatus {
  const authSecretConfigured = Boolean(process.env.AUTH_SECRET);
  const emailProviderConfigured = Boolean(
    process.env.AUTH_EMAIL_FROM &&
      process.env.EMAIL_SERVER_HOST &&
      process.env.EMAIL_SERVER_USER &&
      process.env.EMAIL_SERVER_PASSWORD,
  );
  const databaseConfigured = Boolean(process.env.DATABASE_URL);

  return {
    authSecretConfigured,
    emailProviderConfigured,
    databaseConfigured,
    readyForMagicLink:
      authSecretConfigured && emailProviderConfigured && databaseConfigured,
  };
}
