-- Checkout delivery quotes, provider choice, and kitchen ready-for-pickup.

CREATE TYPE "DeliveryProvider" AS ENUM ('doordash', 'uber_eats');
CREATE TYPE "DeliveryStatus" AS ENUM (
  'quoted',
  'requested',
  'ready_for_pickup',
  'picked_up',
  'delivered',
  'cancelled',
  'unavailable',
  'ready_overdue'
);
CREATE TYPE "QuoteSource" AS ENUM ('stub', 'live');

ALTER TABLE "orders"
  ADD COLUMN "deliveryProvider" "DeliveryProvider",
  ADD COLUMN "deliveryQuoteId" TEXT,
  ADD COLUMN "deliveryExternalId" TEXT,
  ADD COLUMN "deliveryStatus" "DeliveryStatus",
  ADD COLUMN "quoteSource" "QuoteSource",
  ADD COLUMN "readyForPickupAt" TIMESTAMP(3),
  ADD COLUMN "readyPromptedAt" TIMESTAMP(3),
  ADD COLUMN "scheduledPickupAt" TIMESTAMP(3),
  ADD COLUMN "kitchenHandoffStreetLine1" TEXT,
  ADD COLUMN "kitchenHandoffStreetLine2" TEXT,
  ADD COLUMN "kitchenHandoffCity" TEXT,
  ADD COLUMN "kitchenHandoffState" TEXT,
  ADD COLUMN "kitchenHandoffPostalCode" TEXT;

ALTER TABLE "checkout_snapshots"
  ADD COLUMN "deliveryProvider" "DeliveryProvider",
  ADD COLUMN "deliveryQuoteId" TEXT,
  ADD COLUMN "doordashQuoteCents" INTEGER,
  ADD COLUMN "uberQuoteCents" INTEGER,
  ADD COLUMN "quoteSource" "QuoteSource";
