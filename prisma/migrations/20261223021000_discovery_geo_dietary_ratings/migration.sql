-- Discovery needs kitchen ratings, dietary tags, and saved coordinates.
ALTER TABLE "kitchens"
  ADD COLUMN "ratingAvg" DECIMAL(3, 2) NOT NULL DEFAULT 0,
  ADD COLUMN "ratingCount" INTEGER NOT NULL DEFAULT 0;

CREATE TABLE "broadcast_dietary_tags" (
    "id" TEXT NOT NULL,
    "broadcastId" TEXT NOT NULL,
    "dietaryCode" TEXT NOT NULL,

    CONSTRAINT "broadcast_dietary_tags_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "broadcast_dietary_tags_broadcastId_dietaryCode_key"
  ON "broadcast_dietary_tags"("broadcastId", "dietaryCode");

ALTER TABLE "broadcast_dietary_tags"
  ADD CONSTRAINT "broadcast_dietary_tags_broadcastId_fkey"
  FOREIGN KEY ("broadcastId") REFERENCES "broadcasts"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;
