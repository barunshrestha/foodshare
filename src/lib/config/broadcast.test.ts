import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  BROADCAST_WINDOW_MINUTES,
  BROADCAST_WINDOW_MS,
  formatBroadcastWindowDuration,
  parseBroadcastWindowMinutes,
} from "./broadcast.ts";

describe("broadcast window config", () => {
  it("defaults to a positive whole-minute duration", () => {
    assert.equal(Number.isInteger(BROADCAST_WINDOW_MINUTES), true);
    assert.equal(BROADCAST_WINDOW_MINUTES >= 1, true);
    assert.equal(BROADCAST_WINDOW_MS, BROADCAST_WINDOW_MINUTES * 60 * 1000);
  });

  it("formats the configured duration for kitchen copy", () => {
    assert.equal(formatBroadcastWindowDuration(1), "1 minute");
    assert.equal(formatBroadcastWindowDuration(45), "45 minutes");
    assert.equal(formatBroadcastWindowDuration(60), "1 hour");
    assert.equal(formatBroadcastWindowDuration(90), "1 hour 30 minutes");
    assert.equal(formatBroadcastWindowDuration(120), "2 hours");
    assert.equal(formatBroadcastWindowDuration(121), "2 hours 1 minute");
  });

  it("falls back to the configured duration and accepts a custom form value", () => {
    assert.deepEqual(parseBroadcastWindowMinutes(""), {
      ok: true,
      minutes: BROADCAST_WINDOW_MINUTES,
    });
    assert.deepEqual(parseBroadcastWindowMinutes("90"), {
      ok: true,
      minutes: 90,
    });
    assert.equal(parseBroadcastWindowMinutes("0").ok, false);
    assert.equal(parseBroadcastWindowMinutes("1.5").ok, false);
  });
});
