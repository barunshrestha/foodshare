import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";

const globals = readFileSync(
  new URL("../../app/globals.css", import.meta.url),
  "utf8",
);
const postcss = readFileSync(
  new URL("../../../postcss.config.mjs", import.meta.url),
  "utf8",
);

describe("Tailwind theme wiring", () => {
  it("starts globals with Tailwind and maps FoodShare tokens", () => {
    assert.equal(globals.startsWith('@import "tailwindcss";'), true);
    assert.match(globals, /@theme/);
    assert.match(globals, /--color-primary: #ff3008/);
    assert.match(globals, /--color-ink: #191919/);
    assert.match(globals, /--radius-card: 16px/);
    assert.match(globals, /--container-content: 1200px/);
    assert.match(globals, /@layer base/);
    assert.match(globals, /font-size: revert/);
    assert.equal(globals.includes("red-500"), false);
    assert.equal(globals.includes("gray-600"), false);
  });

  it("compiles CSS with the PostCSS Tailwind plugin", () => {
    assert.match(postcss, /@tailwindcss\/postcss/);
  });
});
