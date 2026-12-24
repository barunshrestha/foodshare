-- Publish duration is enforced in application config, not a fixed 1-hour check.
ALTER TABLE "broadcasts"
  DROP CONSTRAINT "broadcasts_published_window_one_hour";

ALTER TABLE "broadcasts"
  ADD CONSTRAINT "broadcasts_published_window_positive" CHECK (
    "status" = 'draft'
    OR (
      "windowStartsAt" IS NOT NULL
      AND "windowEndsAt" IS NOT NULL
      AND "windowEndsAt" > "windowStartsAt"
    )
  );
