-- Kitchens can choose a per-meal publish duration. Drafts may store the choice.
ALTER TABLE "broadcasts"
  ADD COLUMN "windowDurationMinutes" INTEGER;
