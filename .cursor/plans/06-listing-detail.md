# 06 Listing detail — implementation plan

Story: [GitHub #6](https://github.com/barunshrestha/foodshare/issues/6)
Branch: `feature/06-listing-detail`
Status: approved for implementation.

Depends on: **01 Foundation**, **02 Data model**, **04 1-hour broadcast**, **05 Discovery**.
Checkout payment stays in **issue 07**. Order holds, pickup-instruction reveal, and cooking after the window stay later.

Locked product rules override older free-sharing copy in `.cursor/skills/`. FoodShare is a Baltimore paid cook-to-order marketplace. Claimers see the kitchen brand, food price, and kitchen fee. Badge copy is exactly `License uploaded`.

## Goal

Replace the `/listings/[id]` placeholder with a public paid listing detail view for one 1-hour broadcast.

The page must show photo, countdown, kitchen brand, badges, full ingredients with store and purchase date, allergens, packaging, food price, kitchen fee, and portions. It must hide legal identity and the exact address. The sticky CTA leads toward checkout. This issue does not take payment.

## Non-goals

- Checkout payment UI beyond navigating to `/checkout/[listingId]`
- Order holds
- Pickup instructions reveal
- DoorDash delivery claims
- Showing the sharer's legal identity
- A full claimer profile product for saving allergen exclusions
- Reviews, ratings submission, or license-file viewing

## Current repo state

- `/listings/[id]` is a placeholder. Discovery cards already link there.
- `/checkout/[listingId]` is a placeholder. That is the CTA destination.
- Broadcasts already store photos, ingredients, receipts (`storeName`, `purchasedOn`), allergens, packaging checklist items, price, kitchen fee, portions, neighborhood, and private pickup instructions.
- Public discovery already hides legal identity, exact address, exact coordinates, and pickup notes.
- Public photos already exist at `/api/broadcast/public-photo/[photoId]`, gated on a currently discoverable broadcast.
- Kitchen `inspectionStatus` is `unknown` or `not_required`. Label helper already returns `Inspection: unknown` or `Inspection: not required`.
- Claimer allergen exclusions are **not stored anywhere** yet. Profile is still a placeholder.
- Discovery location lives in the httpOnly cookie `fs_discovery_location`. Distance on detail can reuse that.

## Product adaptations

| Skill item | Listing-detail adaptation |
| --- | --- |
| Sharer first name, rating, `ID verified` | Kitchen brand, avatar, `License uploaded` when a license row exists |
| Reserve / free claim CTA | Paid CTA toward checkout, for example `Continue to checkout` |
| Pickup slot selector | Out of scope. Issue 07 owns checkout. |
| Exact pickup instructions after claim | Stay hidden. Unlock only after a recorded paid order in issues 08 and 09. |
| Storage notes | Show packaging and utensils from the broadcast checklist. |

## Public detail payload

A listing is readable on this page only when it is a published paid broadcast. Expired or sold-out broadcasts may still open, but they are not orderable.

Public fields:

- id, title, meal period
- photo URLs, 16:9, gallery if more than one
- countdown / time remaining, tabular numerals, color plus text
- kitchen brand name, slug, avatar
- `License uploaded` or omitted
- inspection label: `Inspection: unknown`, or `Inspection: not required` if later confirmed
- freshness / window badge
- neighborhood, distance when a Baltimore location is set
- full ingredient names
- store and purchase date from the receipt
- allergen codes, always shown; if none, say none declared
- packaging and utensils checklist
- food price, kitchen fee
- remaining portions, max portions
- dietary tags if present

Never return:

- legal name, email, phone
- street, ZIP, exact lat/lng
- private pickup instructions
- license document
- receipt image, OCR text

Reuse `publicPayloadContainsPrivateIdentity` and add listing-specific private keys: `pickupInstructionsPrivate`, `storageKey` for receipts, license file fields.

## Query and eligibility

`loadPublicListingDetail(id)`:

1. Load the broadcast with photos, ingredients, receipt store/date, allergens, checklist, dietary tags, kitchen brand/avatar/license count/inspection.
2. If missing, or status is draft/hidden, return not found.
3. If `priceCents <= 0` or kitchen fee is missing, treat as not publicly orderable.
4. Expire on read when `windowEndsAt` has passed, same as discovery.
5. Compute remaining portions from active holds.
6. If expired, closed, or remaining portions are 0: return an expired/unavailable DTO with CTA disabled. Do not offer checkout.
7. Distance: if the discovery cookie has a Baltimore location and the broadcast has a private point, compute miles. If location is missing, omit distance rather than inventing one.
8. Map photos to `/api/broadcast/public-photo/[photoId]`. Extend the public photo gate so a detail page can still show photos for a just-expired listing if needed; default is keep the current discoverable-only gate and show a photo fallback on expired detail.

No schema migration is required for the core detail fields. They already exist.

## Allergen warning

Issue rule: if the claimer has saved allergen exclusions that intersect the listing, show a warning and require explicit acknowledgement before checkout.

Repo gap: there is no saved-exclusion store.

Default for this story:

- Add a pure helper `intersectAllergens(listingAllergens, claimerExclusions)`.
- Read exclusions from a narrow source. Proposed default: empty list until a later profile story stores them.
- If the intersection is empty, CTA goes to checkout.
- If it is non-empty, show a high-contrast warning and keep the CTA disabled until the claimer checks an acknowledgement box.
- Do not build a full profile allergen editor in this issue.

## UI

Follow:

- `.cursor/skills/doordash-design-system/SKILL.md`
- `.cursor/skills/foodshare-component-patterns/SKILL.md`
- `.cursor/skills/foodshare-marketplace-ux/SKILL.md`

Keep the existing route `/listings/[id]`, because discovery already opens it. Render it as a page that uses sheet/drawer layout: mobile stacked page with sticky bottom CTA; desktop content column with sticky CTA. A true overlay sheet over home can wait unless Barun wants intercepting routes now.

Page blocks, in order:

1. 16:9 hero. Swipe or thumbnails if more than one photo.
2. Title, meal period, neighborhood, distance.
3. Countdown with freshness color plus text.
4. Kitchen brand row with avatar. Link to `/kitchens/[brandSlug]`.
5. Badges: `License uploaded` when present; inspection label; window badge.
6. Full ingredients, store, purchase date.
7. Allergen block, always visible, high contrast.
8. Packaging and utensils.
9. Food price and kitchen fee.
10. Portions remaining and quantity stepper, min 1, max remaining.
11. Sticky CTA to `/checkout/[listingId]?quantity=N`. Disabled when expired, sold out, or allergen acknowledgement is required and unchecked.

Copy rules:

- Use `License uploaded`. Never Approved or Verified.
- No free claim language.
- No exact address or pickup instructions.

States:

- **Loading:** `src/app/listings/[id]/loading.tsx` with a 16:9 skeleton and text bars, `aria-busy="true"`.
- **Error:** `src/app/listings/[id]/error.tsx` with `Try again`.
- **Not found:** missing or non-public listing.
- **Expired / sold out:** show the public facts that are still safe, hide the order CTA, say the meal is no longer available.
- **Success:** full detail.

If a sheet is used later, trap focus and restore it on close. For the page route, keep a clear back link to `/` or `/search`.

## Files

New:

- `src/lib/listing/types.ts` — public detail DTO
- `src/lib/listing/query.ts` — load, eligibility, privacy mapping
- `src/lib/listing/allergens.ts` — intersection helper
- `src/lib/listing/listing.test.ts` — privacy, expiry, allergen intersection, CTA eligibility
- `src/lib/listing/listing.db.test.ts` — published listing loads; private fields absent; expired not orderable
- `src/components/listing/ListingDetail.tsx`
- `src/components/listing/listing.module.css`
- `src/app/listings/[id]/loading.tsx`
- `src/app/listings/[id]/error.tsx`

Changed:

- `src/app/listings/[id]/page.tsx` — replace placeholder; await async `params`
- `src/app/api/broadcast/public-photo/[photoId]/route.ts` — only if gallery/expired photo rules need a wider gate
- `README.md` — short listing-detail note
- `package.json` — add `src/lib/listing/*.test.ts` to the test script

Unchanged:

- Prisma schema, unless Barun wants claimer exclusions stored now
- Checkout page contents
- Discovery card links, which already point at `/listings/[id]`

## Build order

1. Public DTO, privacy mapping, eligibility, allergen intersection helper
2. Detail query and public photo reuse
3. Page, loading, error, expired, not-found
4. Gallery, countdown, brand, badges, ingredients, allergens, packaging, price, fee, portions
5. Quantity stepper, allergen acknowledgement, sticky checkout CTA
6. Tests, lint, build, README, browser check

## Tests

Unit:

- Public DTO omits legal identity, exact address, coordinates, pickup instructions, license file, receipt image
- Expired or zero-portion listing is not orderable
- Allergen block data is present even when no allergens are declared
- Intersection warning fires only when saved exclusions overlap
- Quantity clamps to remaining portions
- Badge copy is `License uploaded`

Integration:

- Published paid broadcast loads on `/listings/[id]`
- Draft or hidden broadcast is not found
- Expired broadcast cannot continue to checkout
- Public photo route still refuses a draft photo

UI / browser:

- Open a discovery card, see photo, countdown, brand, ingredients, store, date, allergens, packaging, price, fee, portions
- Confirm legal name and street address are absent
- Change quantity, tap CTA, land on `/checkout/[listingId]`
- Open an expired listing and confirm the CTA is blocked
- Check loading and error states
- Mobile and desktop layouts

## Defaults

- Route stays `/listings/[id]` as a page, not an overlay, unless Barun asks for a sheet over home
- CTA label: `Continue to checkout`
- Quantity query param: `quantity`
- Distance omitted when no Baltimore location is set
- Claimer exclusions default to none until a later profile story stores them
- Inspection stays `unknown` unless the kitchen row is already `not_required`

## Risks

- Discovery photos currently 404 once a window ends. Expired detail may need a photo fallback.
- Existing broadcasts may have a 1x1 placeholder photo; detail should still render the rest of the facts.
- Allergen acknowledgement cannot be fully exercised until exclusions can be saved.
- Countdown is request-time. A listing can expire while the page is open; CTA should disable on the next load, and the client can hide the CTA when the remaining time hits zero.
- Checkout is still a placeholder. This issue only navigates there.

## Open questions

1. Should detail be a page at `/listings/[id]`, or a sheet over home? Default: keep the page route discovery already uses.
2. Should this story add storage for claimer allergen exclusions? Default: implement the warning against an empty list, and leave saving exclusions for profile.
3. Should expired detail still show photos? Default: keep the current public-photo gate and show a fallback if the photo 404s.
