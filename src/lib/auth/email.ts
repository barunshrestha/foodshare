const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export type EmailValidationResult =
  | { ok: true; email: string }
  | { ok: false; error: string };

/**
 * Normalize and validate a sign-in email before Auth.js sends a magic link.
 */
export function validateSignInEmail(value: unknown): EmailValidationResult {
  if (typeof value !== "string") {
    return { ok: false, error: "Enter an email address." };
  }

  const email = value.trim().toLowerCase();

  if (!email) {
    return { ok: false, error: "Enter an email address." };
  }

  if (!EMAIL_PATTERN.test(email)) {
    return { ok: false, error: "Enter a valid email address." };
  }

  return { ok: true, email };
}
