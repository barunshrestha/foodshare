/**
 * Auth.js magic link is the planned sign-in method.
 * Secrets stay in environment variables. The app boots without a live email provider.
 */

export type MagicLinkEnvStatus = {
  authSecretConfigured: boolean;
  emailProviderConfigured: boolean;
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

  return {
    authSecretConfigured,
    emailProviderConfigured,
    readyForMagicLink: authSecretConfigured && emailProviderConfigured,
  };
}
