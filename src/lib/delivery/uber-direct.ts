import { readUberDirectEnv } from "./env";
import { liveNotifyPickupReady, liveQuote } from "./live";
import { stubNotifyPickupReady, stubQuote } from "./stub";
import type { DeliveryAdapter } from "./types";

export const uberDirectAdapter: DeliveryAdapter = {
  provider: "uber_eats",
  async quote(request) {
    const env = readUberDirectEnv();
    if (env.mode === "stub") {
      return stubQuote("uber_eats", request);
    }

    return liveQuote("uber_eats", env, request);
  },
  async notifyPickupReady(request) {
    const env = readUberDirectEnv();
    if (env.mode === "stub") {
      return stubNotifyPickupReady("uber_eats", request);
    }

    return liveNotifyPickupReady("uber_eats", env, request);
  },
};
