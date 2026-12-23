# 02 Data model — implementation plan

Story: [GitHub #2](https://github.com/barunshrestha/foodshare/issues/2)
Branch: `2-02-data-model`
Status: plan only. Do not build kitchen UI, broadcast forms, discovery, checkout, holds at runtime, or DoorDash calls in this story.

Locked product rules override the older free-sharing copy in `.cursor/skills/`. FoodShare is a Baltimore paid cook-to-order marketplace. A kitchen broadcasts a planned meal for one hour. Claimers pay. The kitchen cooks the paid count after the window closes.

## Goal

Replace the Auth.js SQLite database with Postgres and PostGIS, and add the schema for:

- Kitchens and the public brand vs private legal identity split
- License uploads
- 1-hour paid broadcasts
- Required ingredients
- Receipts
- Portion holds
- Orders and checkout snapshots
- Amounts owed

Include the Auth.js user, account, session, and verification-token tables on the same Postgres database.

## Non-goals

- Kitchen profile UI and license upload UI (issue 03)
- Broadcast form (issue 04)
- Discovery, map, and listing detail (issues 05–06)
- Checkout UI and payment adapters (issue 07)
- Hold runtime, row locks in request handlers, and cook-after-window jobs (issue 08)
- Pickup, DoorDash handoff, reviews, payout execution (issues 09–11)
- Seed data and a full end-to-end suite
- Hardcoded Maryland tax rates, invented DoorDash fees, or a FoodShare commission

## Stack

| Layer | Choice |
| --- | --- |
| Database | Postgres 16 with PostGIS 3 |
| Local runtime | Docker service `postgis/postgis:16-3.4` |
| ORM | Prisma 6.19.3, already in the app |
| Auth tables | Existing Auth.js models, moved from SQLite to Postgres |
| Money | Integer cents |
| Location | `latitude` / `longitude` decimals plus a PostGIS `geography(Point, 4326)` column |
| Secrets | `DATABASE_URL` in `.env.local` only |

`DATABASE_URL` becomes:

```bash
DATABASE_URL="postgresql://foodshare:foodshare@localhost:5433/foodshare?schema=public"
```

The SQLite file `prisma/dev.db` is no longer the app database. `.gitignore` can keep ignoring `*.db`.

## Local Postgres

Add `docker-compose.yml` at the repo root:

- Image: `postgis/postgis:16-3.4`
- Database, user, and password: `foodshare`
- Host port: `5433` (container port `5432`)
- Named volume for data

The first Prisma migration runs:

```sql
CREATE EXTENSION IF NOT EXISTS postgis;
```

Document `docker compose up -d` and `npx prisma migrate dev` in the README. Do not commit a live database or credentials beyond the local development URL in `.env.example`.

## Entity map

```mermaid
flowchart TD
  User --> Kitchen
  Kitchen --> LicenseUpload
  Kitchen --> Broadcast
  Broadcast --> BroadcastPhoto
  Broadcast --> BroadcastAllergen
  Broadcast --> BroadcastChecklistItem
  Broadcast --> Ingredient
  Ingredient --> Receipt
  Broadcast --> PortionHold
  PortionHold --> Order
  Order --> CheckoutSnapshot
  Order --> AmountOwed
```

One user has one kitchen in this story.

## Tables

### Auth.js, unchanged in meaning

Keep `User`, `Account`, `Session`, and `VerificationToken` so magic-link sign-in continues. `User` gains a one-to-one `Kitchen`.

### Kitchen

Public:

- `brandName`
- `brandSlug` unique
- `avatarStorageKey` nullable
- `neighborhoodPublic` free text. No neighborhood boundary table.

Private:

- `legalName`
- `email`
- `phone` nullable
- `streetLine1`, `streetLine2`, `city`, `state`, `postalCode`
- exact `latitude`, `longitude`
- PostGIS `location`

`inspectionStatus`: `unknown` or `not_required`. `not_required` is stored only after local confirmation. There is no approved or verified license state.

### LicenseUpload

- `kitchenId`
- private `storageKey`, file name, content type
- `uploadedAt`

A public badge is derived: a kitchen with at least one upload row is `License uploaded`. The file key never appears on a public payload.

### Broadcast

- `kitchenId`
- `title`
- `mealPeriod`: `breakfast`, `lunch`, `dinner`, `late_night`
- `priceCents` integer, must be greater than 0
- `kitchenFeeCents` integer, nullable until set. `0` is allowed. Null blocks publish.
- `portionsMax` integer, at least 1
- `status`: `draft`, `published`, `closed`, `hidden`, `expired`
- `windowStartsAt`, `windowEndsAt`
- `neighborhoodPublic`
- `pickupInstructionsPrivate`
- `allergensDeclared` and `noMajorAllergens`
- `packagingChecklistComplete`
- private coordinates and PostGIS point
- `publishedAt`, `createdAt`, `updatedAt`

Related rows:

- `BroadcastPhoto`: private storage key, sort order. At least one photo is required to publish.
- `BroadcastAllergen`: allergen code. Publish requires either one or more rows or `noMajorAllergens = true`.
- `BroadcastChecklistItem`: packaging and utensils attestation lines.

A published window is exactly 60 minutes. Discovery later hides `expired`, `closed`, and `hidden` broadcasts. This story stores the status; it does not run the expiry job.

### Ingredient and Receipt

`Ingredient` belongs to a broadcast:

- name
- sort order
- `storeName`
- `purchasedOn`
- optional `receiptId`

Publish is blocked when a broadcast has zero ingredient rows, or when an ingredient is missing store and purchase date.

`Receipt`:

- `kitchenId`
- optional `broadcastId`
- `entryMethod`: `upload` or `manual`
- private `storageKey` nullable for manual entry
- private `ocrText` nullable
- `storeName`, `purchasedOn`

Public claimer data later is store and purchase date. Receipt images and OCR text stay off public listing payloads.

### PortionHold

- `broadcastId`
- `claimerUserId`
- `portions`
- `status`: `checkout_hold`, `paid`, `released`, `failed`
- `expiresAt` for checkout holds. Checkout holds last 10 minutes.
- optional `orderId`

Active portions are checkout holds that have not expired, plus paid holds. Their sum cannot exceed `portionsMax`. Failed payment uses `failed` or `released` and drops out of the active sum. Cook count later uses `paid` portions only, after the window closes.

### Order and CheckoutSnapshot

`Order`:

- `broadcastId`, `claimerUserId`, unique `holdId`
- `portions`
- `fulfillment`: `pickup` or `delivery`
- private fulfillment address snapshot for tax and handoff
- `allergenAcknowledgedAt`
- `paymentProcessor`: `doordash` or `stripe_fallback`, default `doordash`
- `stripeFallbackEnabled` stored on the order. `stripe_fallback` is valid only when that flag is true.
- `paymentStatus`: `blocked`, `pending`, `recorded_paid`, `failed`, `refunded`
- `status`: `draft`, `payment_pending`, `paid`, `failed`, `refunded`

`CheckoutSnapshot`, one per order:

- `foodSubtotalCents`
- `kitchenFeeCents`
- `deliveryCents` nullable
- `tipCents`
- `taxCents`
- `taxLocality` such as `Baltimore, MD`
- `totalFeeCents`
- `totalCents`

```
foodSubtotal = priceCents * portions
kitchenFee   = broadcast.kitchenFeeCents
delivery     = pickup ? 0 : deliveryCents
tip          > 0
tax          = stored lookup amount
totalFee     = kitchenFee + delivery + tip
total        = foodSubtotal + totalFee + tax
```

Pickup stores delivery as `0`. Delivery checkout is blocked while `deliveryCents` is null. Tax is its own line and part of the total. No tax-rate constant and no commission column.

### AmountOwed

- `orderId`
- `kitchenId`
- `kind`: `food_price`, `kitchen_fee`, `tip`
- `amountCents`
- `status`: `owed` or `partner_confirmed`
- `partnerReference` nullable
- `confirmedAt` nullable

New rows start as `owed`. This story does not mark them paid by DoorDash.

## PostGIS

Store both human-readable coordinates and a geography point.

Prisma fields on `Kitchen` and `Broadcast`:

- `latitude Decimal? @db.Decimal(9, 6)`
- `longitude Decimal? @db.Decimal(9, 6)`
- `location Unsupported("geography(Point, 4326)")?`

The migration adds a GiST index on each `location` column and a trigger:

- When latitude and longitude are both present, set `location` to `ST_SetSRID(ST_MakePoint(longitude, latitude), 4326)::geography`.
- When either coordinate is null, set `location` to null.

Application code writes latitude and longitude. Postgres maintains the geography point. Later discovery can query `ST_DWithin` without this story exposing exact coordinates. Public pages continue to show neighborhood text. Exact points stay on private records until a paid pickup or partner handoff.

Do not draw neighborhood polygons and do not jitter coordinates in this story.

## Constraints

Put these in the Postgres migration, not only in TypeScript:

- `price_cents > 0`
- `kitchen_fee_cents IS NULL OR kitchen_fee_cents >= 0`
- `portions_max >= 1`
- published windows satisfy `window_ends_at = window_starts_at + interval '1 hour'`
- `tip_cents > 0`
- pickup orders have `delivery_cents = 0`
- `payment_processor = 'stripe_fallback'` only when `stripe_fallback_enabled` is true
- `total_fee_cents = kitchen_fee_cents + COALESCE(delivery_cents, 0) + tip_cents`
- `total_cents = food_subtotal_cents + total_fee_cents + tax_cents`

Portion oversell cannot be a single-row check. Add a SQL function, `broadcast_active_portions(broadcast_id)`, and call it from the domain rules. Issue 08 will wrap checkout in a transaction and row lock. This story's function is the invariant those transactions must use.

## Domain rules module

Add `src/lib/domain/` with pure functions and unit tests:

- `assertPaidPrice`
- `assertKitchenFee`
- `assertPublishReady` for license, photo, price, fee, portions, ingredients, receipt provenance, checklist, allergens, Baltimore address, and a 60-minute window
- `checkoutTotals` for the formula above
- `activePortionCount` and `assertNoOversell`
- `toPublicKitchen` returning brand, slug, avatar key, neighborhood, and `License uploaded` or no badge
- `publicPayloadContainsPrivateIdentity` extended so exact address, legal name, license file, receipt file, and coordinates fail the public check

Reuse `validateBaltimoreAddress` from `src/lib/baltimore-address.ts` for private kitchen and fulfillment addresses.

## Files to change when implementation is approved

- `docker-compose.yml`
- `prisma/schema.prisma`
- `prisma/migrations/<timestamp>_postgres_postgis_domain/migration.sql`
- `src/lib/domain/*.ts` and matching tests
- `.env.example` `DATABASE_URL`
- `README.md` local Postgres instructions
- `package.json` script `db:migrate` if a short command is useful

Do not change login, kitchen, share, or checkout page behavior in this story.

## Verification

Unit tests:

- Food price of 0 is rejected
- Missing kitchen fee is rejected and `0` is accepted
- Tip of 0 is rejected
- Pickup forces delivery to 0 and a null delivery blocks delivery checkout
- Totals match the formula, with tax as its own input
- Active holds plus paid portions cannot pass max portions
- Expired checkout holds do not count
- Public kitchen payload omits legal name, street address, phone, license key, and coordinates
- License badge text is `License uploaded`
- Published window must be 60 minutes

Commands:

```bash
docker compose up -d
npx prisma migrate dev
npm test
npm run lint
npm run build
```

Schema inspection: `\dx postgis` shows the extension, and `\d broadcasts` shows the geography column and GiST index.

## Open choices already decided here

- Postgres and PostGIS now, not SQLite
- One kitchen per user
- Neighborhood is free text
- Meal periods are `breakfast`, `lunch`, `dinner`, `late_night`
- Coordinates are private; neighborhood is the public location
- Stripe fallback stays a stored flag, default off
