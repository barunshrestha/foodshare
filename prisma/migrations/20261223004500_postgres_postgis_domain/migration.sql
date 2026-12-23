-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- PostGIS stores private kitchen and broadcast points.
CREATE EXTENSION IF NOT EXISTS postgis;

-- CreateEnum
CREATE TYPE "InspectionStatus" AS ENUM ('unknown', 'not_required');

-- CreateEnum
CREATE TYPE "MealPeriod" AS ENUM ('breakfast', 'lunch', 'dinner', 'late_night');

-- CreateEnum
CREATE TYPE "BroadcastStatus" AS ENUM ('draft', 'published', 'closed', 'hidden', 'expired');

-- CreateEnum
CREATE TYPE "ReceiptEntryMethod" AS ENUM ('upload', 'manual');

-- CreateEnum
CREATE TYPE "PortionHoldStatus" AS ENUM ('checkout_hold', 'paid', 'released', 'failed');

-- CreateEnum
CREATE TYPE "FulfillmentMethod" AS ENUM ('pickup', 'delivery');

-- CreateEnum
CREATE TYPE "PaymentProcessor" AS ENUM ('doordash', 'stripe_fallback');

-- CreateEnum
CREATE TYPE "PaymentStatus" AS ENUM ('blocked', 'pending', 'recorded_paid', 'failed', 'refunded');

-- CreateEnum
CREATE TYPE "OrderStatus" AS ENUM ('draft', 'payment_pending', 'paid', 'failed', 'refunded');

-- CreateEnum
CREATE TYPE "AmountOwedKind" AS ENUM ('food_price', 'kitchen_fee', 'tip');

-- CreateEnum
CREATE TYPE "AmountOwedStatus" AS ENUM ('owed', 'partner_confirmed');

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "name" TEXT,
    "email" TEXT,
    "emailVerified" TIMESTAMP(3),
    "image" TEXT,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Account" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "providerAccountId" TEXT NOT NULL,
    "refresh_token" TEXT,
    "access_token" TEXT,
    "expires_at" INTEGER,
    "token_type" TEXT,
    "scope" TEXT,
    "id_token" TEXT,
    "session_state" TEXT,

    CONSTRAINT "Account_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Session" (
    "id" TEXT NOT NULL,
    "sessionToken" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "expires" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Session_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VerificationToken" (
    "identifier" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "expires" TIMESTAMP(3) NOT NULL
);

-- CreateTable
CREATE TABLE "kitchens" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "brandName" TEXT NOT NULL,
    "brandSlug" TEXT NOT NULL,
    "avatarStorageKey" TEXT,
    "neighborhoodPublic" TEXT,
    "legalName" TEXT,
    "email" TEXT,
    "phone" TEXT,
    "streetLine1" TEXT,
    "streetLine2" TEXT,
    "city" TEXT,
    "state" TEXT,
    "postalCode" TEXT,
    "latitude" DECIMAL(9,6),
    "longitude" DECIMAL(9,6),
    "location" geography(Point, 4326),
    "inspectionStatus" "InspectionStatus" NOT NULL DEFAULT 'unknown',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "kitchens_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "license_uploads" (
    "id" TEXT NOT NULL,
    "kitchenId" TEXT NOT NULL,
    "storageKey" TEXT NOT NULL,
    "fileName" TEXT NOT NULL,
    "contentType" TEXT NOT NULL,
    "uploadedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "license_uploads_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "broadcasts" (
    "id" TEXT NOT NULL,
    "kitchenId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "mealPeriod" "MealPeriod" NOT NULL,
    "priceCents" INTEGER NOT NULL,
    "kitchenFeeCents" INTEGER,
    "portionsMax" INTEGER NOT NULL,
    "status" "BroadcastStatus" NOT NULL DEFAULT 'draft',
    "windowStartsAt" TIMESTAMP(3),
    "windowEndsAt" TIMESTAMP(3),
    "neighborhoodPublic" TEXT,
    "pickupInstructionsPrivate" TEXT,
    "allergensDeclared" BOOLEAN NOT NULL DEFAULT false,
    "noMajorAllergens" BOOLEAN NOT NULL DEFAULT false,
    "packagingChecklistComplete" BOOLEAN NOT NULL DEFAULT false,
    "latitude" DECIMAL(9,6),
    "longitude" DECIMAL(9,6),
    "location" geography(Point, 4326),
    "publishedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "broadcasts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "broadcast_photos" (
    "id" TEXT NOT NULL,
    "broadcastId" TEXT NOT NULL,
    "storageKey" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "broadcast_photos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "broadcast_allergens" (
    "id" TEXT NOT NULL,
    "broadcastId" TEXT NOT NULL,
    "allergenCode" TEXT NOT NULL,

    CONSTRAINT "broadcast_allergens_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "broadcast_checklist_items" (
    "id" TEXT NOT NULL,
    "broadcastId" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "attested" BOOLEAN NOT NULL DEFAULT false,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "broadcast_checklist_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "receipts" (
    "id" TEXT NOT NULL,
    "kitchenId" TEXT NOT NULL,
    "broadcastId" TEXT,
    "entryMethod" "ReceiptEntryMethod" NOT NULL,
    "storageKey" TEXT,
    "ocrText" TEXT,
    "storeName" TEXT NOT NULL,
    "purchasedOn" DATE NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "receipts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ingredients" (
    "id" TEXT NOT NULL,
    "broadcastId" TEXT NOT NULL,
    "receiptId" TEXT,
    "name" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "storeName" TEXT,
    "purchasedOn" DATE,

    CONSTRAINT "ingredients_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "portion_holds" (
    "id" TEXT NOT NULL,
    "broadcastId" TEXT NOT NULL,
    "claimerUserId" TEXT NOT NULL,
    "portions" INTEGER NOT NULL,
    "status" "PortionHoldStatus" NOT NULL,
    "expiresAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "portion_holds_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "orders" (
    "id" TEXT NOT NULL,
    "broadcastId" TEXT NOT NULL,
    "claimerUserId" TEXT NOT NULL,
    "holdId" TEXT NOT NULL,
    "portions" INTEGER NOT NULL,
    "fulfillment" "FulfillmentMethod" NOT NULL,
    "fulfillmentStreetLine1" TEXT,
    "fulfillmentStreetLine2" TEXT,
    "fulfillmentCity" TEXT,
    "fulfillmentState" TEXT,
    "fulfillmentPostalCode" TEXT,
    "allergenAcknowledgedAt" TIMESTAMP(3),
    "paymentProcessor" "PaymentProcessor" NOT NULL DEFAULT 'doordash',
    "stripeFallbackEnabled" BOOLEAN NOT NULL DEFAULT false,
    "paymentStatus" "PaymentStatus" NOT NULL DEFAULT 'blocked',
    "status" "OrderStatus" NOT NULL DEFAULT 'draft',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "orders_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "checkout_snapshots" (
    "id" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "foodSubtotalCents" INTEGER NOT NULL,
    "kitchenFeeCents" INTEGER NOT NULL,
    "deliveryCents" INTEGER,
    "tipCents" INTEGER NOT NULL,
    "taxCents" INTEGER NOT NULL,
    "taxLocality" TEXT NOT NULL,
    "totalFeeCents" INTEGER NOT NULL,
    "totalCents" INTEGER NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "checkout_snapshots_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "amounts_owed" (
    "id" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "kitchenId" TEXT NOT NULL,
    "kind" "AmountOwedKind" NOT NULL,
    "amountCents" INTEGER NOT NULL,
    "status" "AmountOwedStatus" NOT NULL DEFAULT 'owed',
    "partnerReference" TEXT,
    "confirmedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "amounts_owed_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE UNIQUE INDEX "Account_provider_providerAccountId_key" ON "Account"("provider", "providerAccountId");

-- CreateIndex
CREATE UNIQUE INDEX "Session_sessionToken_key" ON "Session"("sessionToken");

-- CreateIndex
CREATE UNIQUE INDEX "VerificationToken_identifier_token_key" ON "VerificationToken"("identifier", "token");

-- CreateIndex
CREATE UNIQUE INDEX "kitchens_userId_key" ON "kitchens"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "kitchens_brandSlug_key" ON "kitchens"("brandSlug");

-- CreateIndex
CREATE INDEX "license_uploads_kitchenId_idx" ON "license_uploads"("kitchenId");

-- CreateIndex
CREATE INDEX "broadcasts_kitchenId_idx" ON "broadcasts"("kitchenId");

-- CreateIndex
CREATE INDEX "broadcasts_status_idx" ON "broadcasts"("status");

-- CreateIndex
CREATE INDEX "broadcast_photos_broadcastId_idx" ON "broadcast_photos"("broadcastId");

-- CreateIndex
CREATE UNIQUE INDEX "broadcast_allergens_broadcastId_allergenCode_key" ON "broadcast_allergens"("broadcastId", "allergenCode");

-- CreateIndex
CREATE INDEX "broadcast_checklist_items_broadcastId_idx" ON "broadcast_checklist_items"("broadcastId");

-- CreateIndex
CREATE INDEX "receipts_kitchenId_idx" ON "receipts"("kitchenId");

-- CreateIndex
CREATE INDEX "receipts_broadcastId_idx" ON "receipts"("broadcastId");

-- CreateIndex
CREATE INDEX "ingredients_broadcastId_idx" ON "ingredients"("broadcastId");

-- CreateIndex
CREATE INDEX "portion_holds_broadcastId_status_idx" ON "portion_holds"("broadcastId", "status");

-- CreateIndex
CREATE INDEX "portion_holds_claimerUserId_idx" ON "portion_holds"("claimerUserId");

-- CreateIndex
CREATE UNIQUE INDEX "orders_holdId_key" ON "orders"("holdId");

-- CreateIndex
CREATE INDEX "orders_broadcastId_idx" ON "orders"("broadcastId");

-- CreateIndex
CREATE INDEX "orders_claimerUserId_idx" ON "orders"("claimerUserId");

-- CreateIndex
CREATE UNIQUE INDEX "checkout_snapshots_orderId_key" ON "checkout_snapshots"("orderId");

-- CreateIndex
CREATE INDEX "amounts_owed_kitchenId_status_idx" ON "amounts_owed"("kitchenId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "amounts_owed_orderId_kind_key" ON "amounts_owed"("orderId", "kind");

-- AddForeignKey
ALTER TABLE "Account" ADD CONSTRAINT "Account_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Session" ADD CONSTRAINT "Session_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "kitchens" ADD CONSTRAINT "kitchens_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "license_uploads" ADD CONSTRAINT "license_uploads_kitchenId_fkey" FOREIGN KEY ("kitchenId") REFERENCES "kitchens"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "broadcasts" ADD CONSTRAINT "broadcasts_kitchenId_fkey" FOREIGN KEY ("kitchenId") REFERENCES "kitchens"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "broadcast_photos" ADD CONSTRAINT "broadcast_photos_broadcastId_fkey" FOREIGN KEY ("broadcastId") REFERENCES "broadcasts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "broadcast_allergens" ADD CONSTRAINT "broadcast_allergens_broadcastId_fkey" FOREIGN KEY ("broadcastId") REFERENCES "broadcasts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "broadcast_checklist_items" ADD CONSTRAINT "broadcast_checklist_items_broadcastId_fkey" FOREIGN KEY ("broadcastId") REFERENCES "broadcasts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "receipts" ADD CONSTRAINT "receipts_kitchenId_fkey" FOREIGN KEY ("kitchenId") REFERENCES "kitchens"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "receipts" ADD CONSTRAINT "receipts_broadcastId_fkey" FOREIGN KEY ("broadcastId") REFERENCES "broadcasts"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ingredients" ADD CONSTRAINT "ingredients_broadcastId_fkey" FOREIGN KEY ("broadcastId") REFERENCES "broadcasts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ingredients" ADD CONSTRAINT "ingredients_receiptId_fkey" FOREIGN KEY ("receiptId") REFERENCES "receipts"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "portion_holds" ADD CONSTRAINT "portion_holds_broadcastId_fkey" FOREIGN KEY ("broadcastId") REFERENCES "broadcasts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "portion_holds" ADD CONSTRAINT "portion_holds_claimerUserId_fkey" FOREIGN KEY ("claimerUserId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "orders" ADD CONSTRAINT "orders_broadcastId_fkey" FOREIGN KEY ("broadcastId") REFERENCES "broadcasts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "orders" ADD CONSTRAINT "orders_claimerUserId_fkey" FOREIGN KEY ("claimerUserId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "orders" ADD CONSTRAINT "orders_holdId_fkey" FOREIGN KEY ("holdId") REFERENCES "portion_holds"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "checkout_snapshots" ADD CONSTRAINT "checkout_snapshots_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "orders"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "amounts_owed" ADD CONSTRAINT "amounts_owed_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "orders"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "amounts_owed" ADD CONSTRAINT "amounts_owed_kitchenId_fkey" FOREIGN KEY ("kitchenId") REFERENCES "kitchens"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Domain checks. Money stays in integer cents. No tax-rate or commission columns.
ALTER TABLE "broadcasts"
  ADD CONSTRAINT "broadcasts_price_cents_positive" CHECK ("priceCents" > 0),
  ADD CONSTRAINT "broadcasts_kitchen_fee_cents_nonnegative" CHECK ("kitchenFeeCents" IS NULL OR "kitchenFeeCents" >= 0),
  ADD CONSTRAINT "broadcasts_portions_max_positive" CHECK ("portionsMax" >= 1),
  ADD CONSTRAINT "broadcasts_published_window_one_hour" CHECK (
    "status" = 'draft'
    OR (
      "windowStartsAt" IS NOT NULL
      AND "windowEndsAt" IS NOT NULL
      AND "windowEndsAt" = "windowStartsAt" + INTERVAL '1 hour'
    )
  );

ALTER TABLE "portion_holds"
  ADD CONSTRAINT "portion_holds_portions_positive" CHECK ("portions" >= 1);

ALTER TABLE "orders"
  ADD CONSTRAINT "orders_portions_positive" CHECK ("portions" >= 1),
  ADD CONSTRAINT "orders_stripe_fallback_requires_flag" CHECK (
    "paymentProcessor" <> 'stripe_fallback' OR "stripeFallbackEnabled" = true
  );

ALTER TABLE "checkout_snapshots"
  ADD CONSTRAINT "checkout_snapshots_tip_positive" CHECK ("tipCents" > 0),
  ADD CONSTRAINT "checkout_snapshots_tax_nonnegative" CHECK ("taxCents" >= 0),
  ADD CONSTRAINT "checkout_snapshots_kitchen_fee_nonnegative" CHECK ("kitchenFeeCents" >= 0),
  ADD CONSTRAINT "checkout_snapshots_delivery_nonnegative" CHECK ("deliveryCents" IS NULL OR "deliveryCents" >= 0),
  ADD CONSTRAINT "checkout_snapshots_total_fee_formula" CHECK (
    "totalFeeCents" = "kitchenFeeCents" + COALESCE("deliveryCents", 0) + "tipCents"
  ),
  ADD CONSTRAINT "checkout_snapshots_total_formula" CHECK (
    "totalCents" = "foodSubtotalCents" + "totalFeeCents" + "taxCents"
  );

ALTER TABLE "amounts_owed"
  ADD CONSTRAINT "amounts_owed_amount_nonnegative" CHECK ("amountCents" >= 0);

-- Pickup stores delivery as 0. Delivery may stay null until a real amount exists.
CREATE OR REPLACE FUNCTION enforce_pickup_delivery_cents()
RETURNS trigger AS $$
DECLARE
  fulfillment_method "FulfillmentMethod";
BEGIN
  SELECT "fulfillment" INTO fulfillment_method
  FROM "orders"
  WHERE "id" = NEW."orderId";

  IF fulfillment_method = 'pickup' AND NEW."deliveryCents" IS DISTINCT FROM 0 THEN
    RAISE EXCEPTION 'Pickup orders must store deliveryCents as 0';
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER checkout_snapshots_pickup_delivery
BEFORE INSERT OR UPDATE ON "checkout_snapshots"
FOR EACH ROW
EXECUTE FUNCTION enforce_pickup_delivery_cents();

-- Keep geography points in sync with private latitude/longitude.
CREATE OR REPLACE FUNCTION sync_geography_from_coordinates()
RETURNS trigger AS $$
BEGIN
  IF NEW."latitude" IS NOT NULL AND NEW."longitude" IS NOT NULL THEN
    NEW."location" := ST_SetSRID(
      ST_MakePoint(NEW."longitude"::double precision, NEW."latitude"::double precision),
      4326
    )::geography;
  ELSE
    NEW."location" := NULL;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER kitchens_sync_location
BEFORE INSERT OR UPDATE OF "latitude", "longitude" ON "kitchens"
FOR EACH ROW
EXECUTE FUNCTION sync_geography_from_coordinates();

CREATE TRIGGER broadcasts_sync_location
BEFORE INSERT OR UPDATE OF "latitude", "longitude" ON "broadcasts"
FOR EACH ROW
EXECUTE FUNCTION sync_geography_from_coordinates();

CREATE INDEX "kitchens_location_gix" ON "kitchens" USING GIST ("location");
CREATE INDEX "broadcasts_location_gix" ON "broadcasts" USING GIST ("location");

-- Active portions are unexpired checkout holds plus paid holds.
CREATE OR REPLACE FUNCTION broadcast_active_portions(p_broadcast_id TEXT)
RETURNS INTEGER AS $$
  SELECT COALESCE(SUM("portions"), 0)::INTEGER
  FROM "portion_holds"
  WHERE "broadcastId" = p_broadcast_id
    AND (
      "status" = 'paid'
      OR (
        "status" = 'checkout_hold'
        AND "expiresAt" IS NOT NULL
        AND "expiresAt" > NOW()
      )
    );
$$ LANGUAGE sql STABLE;

