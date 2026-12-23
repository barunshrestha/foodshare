import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { DomainRuleError } from "./errors.ts";
import { activePortionCount, assertNoOversell } from "./portions.ts";

const now = new Date("2026-12-22T18:00:00.000Z");

describe("portion holds", () => {
  it("counts active checkout holds and paid portions", () => {
    const count = activePortionCount(
      [
        {
          portions: 2,
          status: "checkout_hold",
          expiresAt: new Date("2026-12-22T18:05:00.000Z"),
        },
        { portions: 1, status: "paid", expiresAt: null },
        { portions: 4, status: "released", expiresAt: null },
        { portions: 3, status: "failed", expiresAt: null },
      ],
      now,
    );

    assert.equal(count, 3);
  });

  it("does not count expired checkout holds", () => {
    const count = activePortionCount(
      [
        {
          portions: 2,
          status: "checkout_hold",
          expiresAt: new Date("2026-12-22T17:59:00.000Z"),
        },
      ],
      now,
    );

    assert.equal(count, 0);
  });

  it("rejects a request that would pass max portions", () => {
    assert.throws(
      () =>
        assertNoOversell(
          3,
          [
            {
              portions: 2,
              status: "checkout_hold",
              expiresAt: new Date("2026-12-22T18:05:00.000Z"),
            },
            { portions: 1, status: "paid", expiresAt: null },
          ],
          1,
          now,
        ),
      DomainRuleError,
    );
  });
});
