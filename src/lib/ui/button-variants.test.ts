import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { buttonVariants } from "../../components/ui/button-variants.ts";

describe("button variants", () => {
  it("uses FoodShare pill, height, and primary color classes", () => {
    const primary = buttonVariants({ variant: "primary" });
    assert.match(primary, /rounded-pill/);
    assert.match(primary, /min-h-12/);
    assert.match(primary, /bg-primary/);
    assert.match(primary, /text-on-primary/);
  });

  it("covers secondary, tertiary, and destructive variants", () => {
    assert.match(buttonVariants({ variant: "secondary" }), /border-ink/);
    assert.match(buttonVariants({ variant: "tertiary" }), /bg-transparent/);
    assert.match(buttonVariants({ variant: "destructive" }), /bg-urgent/);
  });
});
