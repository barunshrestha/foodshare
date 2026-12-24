const PLACEHOLDER_KEYS = new Set(["", "sandbox-placeholder"]);

export type ProviderEnv = {
  url: string;
  key: string;
  mode: "stub" | "live";
};

function readEnv(name: string): string {
  return process.env[name]?.trim() ?? "";
}

export function isPlaceholderCredential(value: string): boolean {
  const trimmed = value.trim();
  return (
    PLACEHOLDER_KEYS.has(trimmed) ||
    trimmed.includes("stub.invalid") ||
    trimmed.includes("placeholder")
  );
}

export function readProviderEnv(
  urlName: string,
  keyName: string,
): ProviderEnv {
  const url = readEnv(urlName);
  const key = readEnv(keyName);
  const stub =
    isPlaceholderCredential(url) || isPlaceholderCredential(key) || !url || !key;

  return {
    url,
    key,
    mode: stub ? "stub" : "live",
  };
}

export function readDoordashEnv(): ProviderEnv {
  return readProviderEnv("DOORDASH_API_URL", "DOORDASH_API_KEY");
}

export function readUberDirectEnv(): ProviderEnv {
  return readProviderEnv("UBER_DIRECT_API_URL", "UBER_DIRECT_API_KEY");
}

export function stripeFallbackEnabled(): boolean {
  return process.env.STRIPE_FALLBACK_ENABLED === "true";
}
