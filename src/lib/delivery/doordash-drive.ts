import { readDoordashEnv } from "./env";
import { liveNotifyPickupReady, liveQuote } from "./live";
import { stubNotifyPickupReady, stubQuote } from "./stub";
import type { DeliveryAdapter } from "./types";

export const doordashDriveAdapter: DeliveryAdapter = {
  provider: "doordash",
  async quote(request) {
    const env = readDoordashEnv();
    if (env.mode === "stub") {
      return stubQuote("doordash", request);
    }

    return liveQuote("doordash", env, request);
  },
  async notifyPickupReady(request) {
    const env = readDoordashEnv();
    if (env.mode === "stub") {
      return stubNotifyPickupReady("doordash", request);
    }

    return liveNotifyPickupReady("doordash", env, request);
  },
};
