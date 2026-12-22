/**
 * Auth.js server signIn with redirect:false returns a URL string.
 * A failed magic-link send includes an error query param.
 */
export function magicLinkSendFailed(result: unknown): boolean {
  if (typeof result !== "string" || !result) {
    return false;
  }

  try {
    const url = new URL(result, "http://localhost");
    return Boolean(url.searchParams.get("error"));
  } catch {
    return result.includes("error=");
  }
}
