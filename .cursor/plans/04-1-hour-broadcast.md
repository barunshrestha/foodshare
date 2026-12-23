# 04 1-hour broadcast — implementation plan

Story: [GitHub #4](https://github.com/barunshrestha/foodshare/issues/4)
Branch: `cursor/04-1-hour-broadcast`
Status: plan only. Wait for approval before writing application code or running migrations.

Depends on: **01 Foundation**, **02 Data model**, **03 Kitchen profile and license upload**.
Issue 05 discovery, issue 06 listing detail, issue 07 checkout, and issue 08 cooking after the window closes are later stories.

Locked product rules override older free-sharing copy in `.cursor/skills/`. FoodShare is a Baltimore paid cook-to-order marketplace. A licensed kitchen publishes a paid planned meal that stays open for one hour. Claimers pay later. The kitchen cooks the paid count after the window closes.

## Goal

Build the sharer 1-hour broadcast flow:

- A signed-in licensed kitchen creates a paid planned meal
- The kitchen publishes it
- The broadcast stays open for one hour
- The sharer can see remaining portions and time remaining

This issue publishes the broadcast. It does not implement cooking.

## Non-goals

- Discovery feed (issue 05)
- Listing detail for claimers (issue 06)
- Checkout (issue 07)
- Order holds, cooking after window close (issue 08)
- Pickup and DoorDash handoff
- Inventing DoorDash fees, tax rates, or commission
- Free food or free listings
- License review or approved/verified copy
- Public map pins or exact-address display
- A background expiry worker, unless a later story needs one

## Current repo state

- `main` is at `b5f3231`, **03 Kitchen profile and license upload (#16)**.
- This branch is `cursor/04-1-hour-broadcast`, created from that `main`.
- `/share` and `/share/[id]` are still Foundation placeholders. They do not read the Broadcast table.
- Story 2 already stored Broadcast, BroadcastPhoto, BroadcastAllergen, BroadcastChecklistItem, Ingredient, and Receipt.
- Story 2 already added `assertPublishReady`, `assertPaidPrice`, `assertKitchenFee`, and `assertPublishedWindow`.
- Story 3 already added `kitchenCanPublishPaidBroadcast(kitchenId)`.

## How this builds on stories 2 and 3

Do not redesign the schema unless a missing column blocks the story.

| Story 4 need | Existing field or helper |
| --- | --- |
| One kitchen per signed-in user | `Kitchen.userId` |
| License gate | `kitchenCanPublishPaidBroadcast` and `LicenseUpload` rows |
| Title, meal period, price, fee, portions | `Broadcast.title`, `mealPeriod`, `priceCents`, `kitchenFeeCents`, `portionsMax` |
| Draft vs live | `Broadcast.status`: `draft`, `published`, `closed`, `hidden`, `expired` |
| One-hour window | `windowStartsAt`, `windowEndsAt`, `BROADCAST_WINDOW_MS`, DB check `broadcasts_published_window_one_hour` |
| Public neighborhood | `neighborhoodPublic`, copied from the kitchen |
| Private pickup notes | `pickupInstructionsPrivate` |
| Private point | kitchen `latitude`, `longitude`, PostGIS `location` copied onto the broadcast at publish |
| Photos | `BroadcastPhoto.storageKey`, `sortOrder` |
| Allergens | `allergensDeclared`, `noMajorAllergens`, `BroadcastAllergen.allergenCode` |
| Checklist | `BroadcastChecklistItem`, `packagingChecklistComplete` |
| Ingredients | `Ingredient.name`, `storeName`, `purchasedOn`, optional `receiptId` |
| Receipts | `Receipt.entryMethod` `upload` or `manual`, private `storageKey` and `ocrText`, `storeName`, `purchasedOn` |
| Publish rules | `assertPublishReady` |
| Remaining portions later | `getBroadcastActivePortions`; at publish this is 0, so remaining equals `portionsMax` |

Reuse:

- `src/lib/kitchen/publish-gate.ts`
- `src/lib/kitchen/profile.ts` for the signed-in kitchen
- `src/lib/kitchen/storage.ts` private disk pattern
- `src/lib/domain/publish.ts`
- `src/lib/domain/money.ts`
- `src/lib/domain/windows.ts`
- `src/lib/baltimore-address.ts`
- `src/lib/identity.ts` private-field checks

No new Prisma models are required. Existing checks already reject `priceCents <= 0`, negative kitchen fees, `portionsMax < 1`, and a published window that is not exactly one hour.

Draft rows still have to satisfy the current DB checks: `priceCents > 0` and `portionsMax >= 1`. The first draft save therefore needs a valid paid price and max portions. `kitchenFeeCents` may stay null on a draft. Publish is blocked while it is null.

## Product rules

- Paid cook-to-order only. Food price must be greater than $0.
- No free food. No free listings.
- The sharer sets the food price and the kitchen fee at broadcast.
- Kitchen fee may be `0`. A missing kitchen fee blocks publish.
- DoorDash delivery later does not replace the kitchen fee. Do not invent a DoorDash fee.
- The window lasts one hour.
- Publish only after license upload.
- Required ingredients cannot be skipped.
- Receipts support cloud OCR and manual entry or correction.
- Packaging and utensils checklist is required.
- Cook happens later, after the window closes, from the paid count. This issue does not cook.
- Neighborhood is public. Exact address and pickup instructions stay private.
- Never display `Approved`, `Verified`, or a free-food path.
- Money is integer cents in storage. The form may accept dollar amounts and convert them.

## Required fields

Build the sharer broadcast flow with:

1. **Photo** — at least one food photo. 16:9 crop preview. Follow the component-pattern photo dropzone: first control, dashed border, `Add a photo`.
2. **Title** — short dish name, 3–60 characters.
3. **Meal period** — `breakfast`, `lunch`, `dinner`, or `late_night`.
4. **Food price** — kitchen-set, greater than $0.
5. **Kitchen fee** — kitchen-set, `>= 0`, required at publish.
6. **Max portions** — integer, at least 1.
7. **Required ingredients** — full ingredient rows. Publish blocked until present.
8. **Receipt scan or manual entry** — OCR plus manual correction. Capture store and purchase date.
9. **Packaging and utensils checklist** — sharer attestation. Packed photo can wait until pack time. This flow must collect the checklist.
10. **One-hour window** — on publish, `windowStartsAt` is the publish time and `windowEndsAt` is exactly 60 minutes later. After one hour the broadcast expires.

Allergens must be declared. Keep the explicit choice, including `No major allergens declared`.

Default allergen codes, matching the marketplace skill:

- peanuts
- tree nuts
- dairy
- eggs
- soy
- wheat
- fish
- shellfish
- sesame

Publish requires `allergensDeclared = true` and either `noMajorAllergens = true` or at least one allergen row. Those two choices are mutually exclusive.

Default packaging and utensils checklist lines:

- Food is packed for handoff
- Utensils are included or marked not needed
- Allergens on the listing match the meal
- Pickup instructions stay private until a later handoff story

Every line must be attested before `packagingChecklistComplete` becomes true.

## Publish gates

Publish is blocked when any of these fail:

- `kitchenCanPublishPaidBroadcast(kitchenId)` is false
- No photo
- Missing title
- Food price not greater than $0
- Kitchen fee missing
- Max portions less than 1
- Required ingredients missing
- Receipt provenance missing: each ingredient needs store and purchase date
- Packaging and utensils checklist incomplete
- Allergen declaration missing
- Kitchen address missing or outside Baltimore

Call `kitchenCanPublishPaidBroadcast` first, then `assertPublishReady`. Unlicensed kitchens cannot publish paid broadcasts. Show the story 3 copy: `Publishing a paid broadcast is blocked until a license is uploaded.`

Manual receipt entry is allowed. It still must supply store and purchase date. OCR may prefill those fields. The sharer can correct them before publish.

## Window and expiry

Default for this story: the window starts at publish.

- Set `publishedAt`, `windowStartsAt` to now
- Set `windowEndsAt` to now plus `BROADCAST_WINDOW_MS`
- Set `status` to `published`
- Copy kitchen neighborhood and private coordinates onto the broadcast
- Do not accept a free-form end time

Scheduled future open times are out of scope unless a later story asks for them. The issue allows that only if the existing window model uses it. Story 2 stores a 60-minute published window and does not define a schedule UI.

On `/share/[id]`, if a published broadcast is past `windowEndsAt`, mark it `expired` and show that it is no longer open. Do not add a separate cron job in this story.

## Receipts and OCR

Issue 4 asks for cloud OCR and manual entry. `.env.example` currently says OCR credentials belong to later tasks, and no OCR keys exist yet.

Default for this story:

- Store receipt images on local private disk under `.data/uploads/`, same pattern as story 3
- Persist only the storage key, OCR text, store, and purchase date in Postgres
- Always allow manual entry and correction of store, purchase date, and ingredient names
- If OCR credentials are present, send the uploaded receipt to that provider and prefill the form
- If OCR credentials are absent, keep the upload and require manual store and purchase date
- Do not block this story on cloud OCR access
- Never put a receipt image or OCR text on a public URL or public payload

Add blank optional OCR placeholders to `.env.example` only if the OCR adapter is added. Do not commit secrets.

Accepted receipt types: PDF, JPEG, PNG. Max size: 10 MB.
Accepted food photo types: JPEG, PNG, WebP. Max size: 5 MB.

## Routes and UI

Follow:

- `.cursor/skills/doordash-design-system/SKILL.md`
- `.cursor/skills/foodshare-component-patterns/SKILL.md`
- `.cursor/skills/foodshare-marketplace-ux/SKILL.md` for the fast share flow, adapted to paid cook-to-order

Do not copy DoorDash trademarks or logos.

### `/share` signed-in kitchen

Replace the placeholder with the broadcast form.

Signed out: ask the user to sign in.
No kitchen profile: send the user to `/kitchen`.
No license: show the publish block and keep the form unavailable for publish.
No Baltimore address on the kitchen: block publish and point the user to `/kitchen`.

Form order, mobile first:

1. Photo dropzone with 16:9 preview
2. Title
3. Meal period
4. Food price
5. Kitchen fee
6. Max portions
7. Ingredients
8. Receipt scan or manual entry
9. Allergen declaration, including `No major allergens declared`
10. Packaging and utensils checklist
11. Public neighborhood, read from the kitchen
12. Optional private pickup instructions

Sticky `Publish meal` CTA on mobile. One primary coral action.

States:

- Loading: `Loading broadcast form`
- Empty: no draft yet, blank form
- Validation error: inline field errors, not toast-only
- Save error / publish error
- Success: `Meal published` and a link to `/share/[id]`

The kitchen can save a draft before publish. Draft save does not open the one-hour window.

### `/share/[id]` sharer broadcast page

Load the broadcast only for the owning kitchen.

Show:

- Title, meal period, photo
- Food price and kitchen fee
- Remaining portions
- Time remaining while the window is open
- Status: draft, published, or expired

Do not show legal name, email, phone, street address, ZIP, coordinates, receipt image, OCR text, or license file.

If the id is missing or belongs to another kitchen, show an empty/not-found state.

## Server actions and reads

Add `src/app/share/actions.ts` with server actions:

- `saveBroadcastDraft(formData)`
- `uploadBroadcastPhoto(formData)`
- `uploadBroadcastReceipt(formData)`
- `publishBroadcast(formData)`

Each action:

1. Requires a signed-in session
2. Loads that user’s kitchen
3. Writes only that kitchen’s broadcast
4. Revalidates `/share` and `/share/[id]`

Add `src/lib/broadcast/`:

- `getKitchenBroadcasts(kitchenId)`
- `getOwnedBroadcast(kitchenId, broadcastId)`
- `saveBroadcastDraft`
- `publishBroadcast`, which calls `kitchenCanPublishPaidBroadcast` and `assertPublishReady`
- photo and receipt storage helpers, reusing the private disk root
- OCR helper that returns suggested store, date, and text, or a manual-entry fallback
- `remainingPortions` and `timeRemainingMs`
- `expireBroadcastIfWindowEnded`

`publishBroadcast` converts dollars to cents, writes ingredient provenance from the receipt, sets the one-hour window, and refuses publish when any gate fails.

## Schema and API changes

Expected schema change: none.

Add a migration only if implementation finds a missing column. Do not add free-price, approved, verified, DoorDash fee, or public receipt URL columns.

API surface is server actions plus private file routes if the form needs previews:

- `GET /api/broadcast/photo/[photoId]` returns a photo only to the owning kitchen in this story
- `GET /api/broadcast/receipt/[receiptId]` returns a receipt file only to the owning kitchen

Claimer photo URLs belong to issues 05 and 06.

Raise `experimental.serverActions.bodySizeLimit` if needed so a 10 MB receipt can upload. Story 3 already set 12 MB.

## File structure after approval

Create:

- `src/app/share/actions.ts`
- `src/app/share/BroadcastForm.tsx`
- `src/app/share/page.module.css`
- `src/app/share/loading.tsx`
- `src/app/share/[id]/loading.tsx`
- `src/app/api/broadcast/photo/[photoId]/route.ts`
- `src/app/api/broadcast/receipt/[receiptId]/route.ts`
- `src/lib/broadcast/draft.ts`
- `src/lib/broadcast/publish.ts`
- `src/lib/broadcast/receipts.ts`
- `src/lib/broadcast/ocr.ts`
- `src/lib/broadcast/window.ts`
- matching tests under `src/lib/broadcast/`

Change:

- `src/app/share/page.tsx`
- `src/app/share/[id]/page.tsx`
- `src/lib/kitchen/storage.ts` if photo and receipt keys need shared helpers
- `.env.example` with blank optional OCR placeholders only if the OCR adapter is added
- `README.md` broadcast notes
- `package.json` test script if broadcast tests live outside the current globs
- `next.config.ts` only if the upload body limit must change

Do not change discovery, listing detail, checkout, or order pages.

## Tests

Unit tests:

- `kitchenCanPublishPaidBroadcast` remains false with zero license rows
- Publish stays blocked when `kitchenCanPublishPaidBroadcast` is false
- Food price `0` is rejected
- Missing kitchen fee is rejected
- Kitchen fee `0` is accepted
- Max portions less than 1 is rejected
- Missing ingredients are rejected
- Ingredients without store or purchase date are rejected
- Incomplete packaging checklist is rejected
- Missing allergen declaration is rejected
- `No major allergens declared` is accepted when no allergen rows exist
- Published window is exactly 60 minutes
- Public broadcast payload omits legal name, email, phone, street, ZIP, coordinates, receipt storage key, and OCR text
- OCR fallback still requires manual store and purchase date
- Upload rejects empty, oversized, and disallowed photo or receipt files
- No helper or copy returns `Approved`, `Verified`, or a free listing

Page and action checks:

- Signed-out `/share` asks the user to sign in
- Saving a draft creates one broadcast for that kitchen
- Publishing without a license fails
- Publishing a complete licensed broadcast sets status `published` and a one-hour window
- `/share/[id]` shows remaining portions and time remaining
- `/share/[id]` hides private identity, exact address, receipt file, and OCR text
- After `windowEndsAt`, the owned broadcast reads as expired

Commands after implementation:

```bash
git checkout cursor/04-1-hour-broadcast
docker compose up -d
npx prisma migrate deploy
npm test
npm run lint
npm run build
```

`prisma migrate deploy` should be a no-op unless a missing column forced a migration.

## Verification

Browser verification after implementation:

- Sign in as a kitchen with a saved profile
- Confirm a kitchen with no license sees the publish block
- Upload a license if needed, then open `/share`
- Add photo, title, meal period, food price, kitchen fee, max portions, ingredients, receipt or manual store and date, allergens, and checklist
- Confirm a `$0` price cannot publish
- Confirm a missing kitchen fee cannot publish
- Confirm kitchen fee `0` can publish when the other gates pass
- Publish and confirm `/share/[id]` shows remaining portions and time remaining
- Confirm legal identity, exact address, receipt image, and OCR text are absent
- Confirm loading, empty, validation, error, and success states
- Confirm the mobile sticky publish CTA

## Verification checklist from the issue

- Sharer can create a broadcast with photo, title, meal period, food price, kitchen fee, max portions, required ingredients, receipt scan or manual entry, packaging and utensils checklist, and a one-hour window
- Food price must be greater than $0. Free listings cannot be published
- Kitchen fee is required. `0` is allowed. Missing fee blocks publish
- Publish is blocked until a license is uploaded
- Required ingredients, receipt store and purchase date, and packaging checklist are enforced
- Window lasts one hour
- Public broadcast does not expose legal identity or exact address
- Loading, validation, error, and success states exist

## Open choices and defaults

- Stay on `cursor/04-1-hour-broadcast`
- No schema migration unless a required column is missing
- Window starts at publish and lasts exactly 60 minutes
- Lazy-expire a published broadcast on read after `windowEndsAt`
- Local private disk storage until object-storage credentials exist
- Manual receipt entry always works; cloud OCR prefills only when credentials exist
- `/share/[id]` is the owning kitchen’s broadcast page. Claimer listing detail stays in issue 06
- Cooking after the window closes stays in issue 08
