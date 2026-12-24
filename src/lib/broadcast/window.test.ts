import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  BROADCAST_WINDOW_MINUTES,
  BROADCAST_WINDOW_MS,
  formatBroadcastWindowDuration,
} from "../config/broadcast.ts";
import {
  formatTimeRemaining,
  publishedWindowFrom,
  remainingPortions,
  timeRemainingMs,
  windowHasEnded,
} from "./window.ts";

describe("broadcast window", () => {
  it("sets a published window from the configured duration", () => {
    const now = new Date("2026-12-22T18:00:00.000Z");
    const window = publishedWindowFrom(now);

    assert.equal(window.windowStartsAt.toISOString(), now.toISOString());
    assert.equal(
      window.windowEndsAt.getTime() - window.windowStartsAt.getTime(),
      BROADCAST_WINDOW_MS,
    );
    assert.equal(BROADCAST_WINDOW_MS, BROADCAST_WINDOW_MINUTES * 60 * 1000);
    assert.equal(formatBroadcastWindowDuration(60), "1 hour");
    assert.equal(formatBroadcastWindowDuration(90), "1 hour 30 minutes");
    assert.equal(formatBroadcastWindowDuration(120), "2 hours");
  });

  it("sets a published window from a custom duration chosen on the form", () => {
    const now = new Date("2026-12-22T18:00:00.000Z");
    const window = publishedWindowFrom(now, 90);

    assert.equal(window.windowStartsAt.toISOString(), now.toISOString());
    assert.equal(
      window.windowEndsAt.getTime() - window.windowStartsAt.getTime(),
      90 * 60 * 1000,
    );
  });

  it("computes remaining portions and time remaining", () => {
    assert.equal(remainingPortions(4, 1), 3);
    assert.equal(remainingPortions(2, 5), 0);

    const endsAt = new Date("2026-12-22T19:00:00.000Z");
    assert.equal(
      timeRemainingMs(endsAt, new Date("2026-12-22T18:15:00.000Z")),
      45 * 60 * 1000,
    );
    assert.equal(formatTimeRemaining(45 * 60 * 1000), "45 min left");
    assert.equal(
      windowHasEnded(endsAt, new Date("2026-12-22T19:00:00.000Z")),
      true,
    );
  });
});
