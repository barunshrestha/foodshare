# 07 Checkout — implementation plan

Story: [GitHub #7](https://github.com/barunshrestha/foodshare/issues/7)
Branch: `feature/07-checkout`
Status: approved for implementation.

Depends on: **01 Foundation**, **02 Data model**, **06 Listing detail**.
Issue 08 still owns paid holds and cook-after-window. Issue 09 owns claimer self-pickup status. Issue 10 still owns the later live DoorDash handoff contract.

Locked product rules override older free-sharing copy in the skills. FoodShare is a Baltimore paid cook-to-order marketplace. Checkout shows food price, kitchen fee, delivery, tip, tax, and total. Badge copy stays `License uploaded`.

The updated issue keeps the original checkout rules and appends a delivery fulfillment model: DoorDash Drive and Uber Direct quotes, buyer choice of DoorDash or Uber Eats, kitchen pickup address, delivery to the buyer’s hidden address, status tracking, and pickup fallback.

**Decisions from Barun:**

1. The first implementation does **not** require real DoorDash Drive or Uber Direct API keys. Both providers are stubbed behind environment variables. `.env.example` documents sandbox/placeholder values. Real keys can be swapped in later **without code changes**.
2. The kitchen pickup address is stored **once on the kitchen profile**, not entered fresh per listing. Checkout reads that profile address when requesting a DoorDash or Uber Direct delivery.
3. The kitchen order screen gets a **ready for pickup** slider. Toggling it sends a pickup-ready signal through the selected provider’s stub webhook and starts courier dispatch for that delivery order.

## 1. Goal and non-goals

**Goal:** Replace the `/checkout/[listingId]` placeholder with a paid checkout that shows every money line, lets the buyer choose pickup or delivery, quotes DoorDash and Uber Eats before payment, and lets the kitchen mark a delivery order ready so the selected stub provider can start dispatch.

**Non-goals:**

- Live DoorDash payment capture
- Requiring real DoorDash Drive or Uber Direct credentials for the first build
- A per-listing pickup-address form
- Invented partner fees presented as live partner prices
- Stripe fallback on by default
- Claimer self-pickup confirmation, which stays in issue 09
- Cook-after-window, payouts
- Showing kitchen street, buyer drop-off, or pickup notes on public listing pages
- Copying DoorDash or Uber logos or trademarks

Payment stays blocked in production unless the labeled Stripe fallback is explicitly enabled. Copy: `Payment is not available yet.`

## 2. Core user journeys

**Buyer, pickup**

1. Open listing detail, set quantity, tap `Continue to checkout`.
2. Sign in if needed.
3. Choose pickup, enter a Baltimore address for tax, enter a tip greater than $0, acknowledge allergens if needed.
4. See Food, Kitchen fee, Delivery `$0.00`, Tip, Tax, Total.
5. Pay stays blocked with `Payment is not available yet.` unless fallback is on.

**Buyer, delivery**

1. Same start as pickup.
2. Enter a Baltimore drop-off address. That address is stored on the order and never shown to other buyers or on the public listing.
3. Checkout loads the listing’s kitchen profile and reads the stored pickup address. The buyer does not type the kitchen address. The listing form does not collect it.
4. Checkout asks the DoorDash and Uber Direct adapters for quotes from that kitchen profile pickup address to the buyer address. With placeholder env values, those adapters return stub quotes.
5. Buyer picks DoorDash or Uber Eats. The selected quote fills Delivery.
6. If one provider fails, the other can still be chosen. If both fail, or the kitchen profile has no complete pickup address, delivery is blocked and the buyer can switch to pickup: `Delivery is not available yet. You can still choose pickup.`
7. Totals update. Pay stays blocked under the same payment rule.
8. After the order is paid or fake-paid in non-production, the buyer can watch delivery status on `/orders/[id]`. Courier dispatch starts only after the kitchen marks the order ready.

**Kitchen**

1. Save the private Baltimore street address once on `/kitchen`. That profile address is the driver pickup point for every listing from that kitchen.
2. Publishing a listing does not ask for the pickup address again.
3. Public kitchen and listing pages still show neighborhood only.
4. On `/orders/[id]`, a delivery order shows a **Ready for pickup** slider.
5. When the kitchen turns the slider on, FoodShare records ready time and sends a pickup-ready webhook to the selected stub provider. That signal starts courier dispatch in stub mode.
6. If the kitchen has not toggled ready by the scheduled pickup window, FoodShare prompts the kitchen and does not auto-dispatch.

**Edge cases:** signed-out buyer, expired or sold-out listing, tip `$0`, address outside Baltimore, kitchen profile missing a pickup address, missing tax lookup, stub or live quote failure, payment blocked, Stripe fallback labeled temporary, ready slider used on a pickup order, ready slider used before payment, missed ready window.

## 3. Recommended tech stack

Keep the current stack: Next.js 16.5.3 App Router, React 19, Prisma 6, Postgres/PostGIS, Auth.js.

Add server-only adapters. No partner SDKs in the client bundle.

| Concern | Approach |
| --- | --- |
| Checkout math | Reuse `checkoutTotals` in `src/lib/domain/money.ts` |
| Tax | New lookup adapter. No hardcoded Maryland rate |
| Pickup address | Read `Kitchen.streetLine1` and related profile fields. Do not store a second copy on `Broadcast` |
| Delivery quotes | One adapter interface. DoorDash and Uber Direct each read URL + key from env |
| Ready signal | Same adapters expose `notifyPickupReady`. Stub mode records the webhook locally |
| Stub vs live | Placeholder or sandbox env values use stub responses. Real values use the same adapter code and call the configured URL |
| Payment | Existing `doordash` default. Fake success/fail adapters for tests only |
| Secrets | `.env.local` only. `.env.example` holds documented placeholders, never real keys |

## 4. Information architecture and routes

| Route | Role |
| --- | --- |
| `/listings/[id]` | Already sends `?quantity=N`. Does not collect a kitchen pickup address |
| `/checkout/[listingId]` | Replace placeholder. Read `quantity`. Load kitchen profile pickup address on the server |
| `/checkout/[listingId]/loading.tsx` | Skeleton |
| `/checkout/[listingId]/error.tsx` | `Try again` with Next.js `retry()` |
| `/kitchen` | Existing private street fields are the one-time pickup address |
| `/share` | Unchanged for address. Listing publish does not add a handoff-address step |
| `/orders` | Kitchen and buyer order lists |
| `/orders/[id]` | Buyer and owning kitchen see fulfillment status. Kitchen sees the ready slider on delivery orders |
| `POST /api/checkout/quote` | Server quote for both providers. Pickup address comes from the kitchen profile, not from the client |
| `POST /api/orders/[id]/ready` | Kitchen toggles ready for pickup. Server sends the provider webhook |
| `POST /api/delivery/webhooks/doordash` | Inbound status updates after real keys exist |
| `POST /api/delivery/webhooks/uber` | Inbound status updates after real keys exist |

Public listing and discovery payloads stay unchanged: no street, no buyer address, no pickup notes.

## 5. Data model

Reuse what already exists:

- `Kitchen.streetLine1`, `streetLine2`, `city`, `state`, `postalCode`, and private coordinates as the single pickup address
- `Order.fulfillment`, buyer fulfillment street fields, `paymentProcessor`, `paymentStatus`
- `CheckoutSnapshot` money lines
- `checkoutTotals()` already forces pickup delivery to `0` and blocks delivery when the amount is null

Do **not** add pickup-address fields to `Broadcast`. Listings inherit the kitchen profile address.

Add a migration for delivery fields the current schema does not have:

- `Order.deliveryProvider`: `doordash` \| `uber_eats` \| null
- `Order.deliveryQuoteId`, `Order.deliveryExternalId`
- `Order.deliveryStatus`: `quoted` \| `requested` \| `ready_for_pickup` \| `picked_up` \| `delivered` \| `cancelled` \| `unavailable` \| `ready_overdue`
- `Order.readyForPickupAt`
- `Order.readyPromptedAt`
- `Order.scheduledPickupAt`, copied from the quote ETA or the listing window end
- `Order.kitchenHandoffStreetLine1` snapshot, plus city/state/ZIP, copied from the kitchen profile at order time so a later profile edit does not rewrite an existing order
- `CheckoutSnapshot.deliveryProvider`, quote ids, both quoted amounts, and whether the quote came from stub or live
- Optional `Kitchen.handoffInstructionsPrivate` on the profile if the driver needs a door note. Still private, still not per listing

Invariants:

- One kitchen has one pickup address on the profile
- Delivery quotes use that profile address as pickup
- Pickup: `deliveryCents = 0`, `deliveryProvider = null`
- Delivery: selected provider quote required; otherwise checkout cannot keep Delivery selected
- Buyer drop-off required for delivery and for tax lookup
- Kitchen profile pickup address required for delivery quotes
- Tip `> 0`
- `paymentProcessor` stays `doordash` unless Stripe fallback is explicitly enabled
- Public listing queries never select fulfillment or kitchen street fields
- Snapshot stores every checkout line before payment is attempted
- Stub quotes are labeled as estimates in data, not as a live partner charge
- Ready slider is allowed only for the owning kitchen, only on a delivery order, and only after a recorded paid or fake-paid state
- Dispatch starts only after `readyForPickupAt` is set
- The ready toggle is one-way for the first build. Turning it off does not cancel a started dispatch

Issue 08 still records the paid hold. This plan creates a draft order and snapshot at checkout review. Because `Order.holdId` is required, checkout also creates a short `checkout_hold` so the draft order can be stored. Paid hold conversion stays in issue 08.

## 6. Geolocation and filtering

- Buyer drop-off and the kitchen profile pickup address must pass the existing Baltimore address gate.
- Reuse `src/lib/baltimore-address.ts` and `src/lib/geo/geocode.ts`.
- Locations outside Baltimore stay blocked.
- Quote requests send the profile pickup address and the buyer drop-off to the adapters. Public pages still show neighborhood and distance only.
- If geocoding is unavailable, ZIP-centroid fallback is not enough for courier quotes. Delivery then falls back to pickup.

## 7. Trust and food-safety guardrails

- Allergen block stays visible. Saved exclusions still default to none until a profile story stores them. If a warning exists, require acknowledgement.
- Kitchen legal identity stays private.
- Kitchen pickup address is visible only to the owning kitchen, the server adapters, and, after a real delivery request, the selected provider.
- Buyer drop-off is visible only to that buyer, the owning kitchen after the order exists, and the selected provider.
- Other buyers never see either address on `/listings/[id]`.
- The checkout client never receives the kitchen street address. Quote construction stays on the server.
- Only the owning kitchen can toggle ready. Buyers cannot start dispatch.
- Do not log full street addresses or API keys.
- Stub mode must not send kitchen or buyer street addresses to a real partner endpoint.
- Payment blocked copy and tip copy stay exact: `Payment is not available yet.` and `Add a tip to place this order.`

## 8. UX and component inventory

Follow FoodShare tokens: coral primary CTA, `--fs-color-ink` totals, tabular numerals, 44px targets, sticky mobile CTA.

**Kitchen profile (`/kitchen`)**

- Keep the existing private street fields.
- Add helper copy that this address is the courier pickup point for every listing.
- No new address fields on `/share` or listing edit.

**Checkout page blocks, in order:**

1. Listing summary: title, quantity, kitchen brand
2. Pickup or delivery
3. Address: buyer tax address or delivery drop-off. Not the kitchen pickup address
4. If delivery: DoorDash and Uber Eats quote cards
5. Tip
6. Allergen acknowledgement when needed
7. Lines: Food, Kitchen fee, Delivery, Tip, Tax, Total
8. Primary CTA. Disabled or blocked states stay visible

**Kitchen order screen (`/orders/[id]`)**

- Delivery status text plus color
- **Ready for pickup** slider, 44px target, labeled on and off
- Disabled until the order is a paid delivery order
- After toggle: show `Courier dispatch started` in stub or live wording that matches the adapter source
- If overdue: banner `Mark this order ready so the courier can start pickup.`

When quotes come from stubs, the UI can say the delivery price is an estimate. It must not claim a live DoorDash or Uber dispatch.

States: loading skeleton, error with retry, signed-out, listing unavailable, tip blocked, tax unavailable, kitchen pickup address missing, delivery unavailable with pickup fallback, payment blocked, Stripe fallback labeled `Temporary checkout. DoorDash payment is the planned processor.`, ready overdue prompt.

Do not use DoorDash or Uber logos. Provider names as text are enough for the choice.

## 9. MVP vs later

**This issue**

- Checkout UI and money lines
- Pickup and delivery choice
- Provider selection and dual quotes
- Env-stubbed DoorDash and Uber Direct adapters
- Pickup address read from the kitchen profile
- Buyer drop-off stored privately
- Pickup fallback
- Draft order plus checkout snapshot
- Payment adapter interface, fake adapters, production payment blocked
- Delivery status model and tracking UI fed by stub adapters
- Kitchen ready-for-pickup slider and stub pickup-ready webhook
- Live partner HTTP only after real env values replace the placeholders

**Later**

- Swap in real DoorDash and Uber Direct keys with no code change
- Live DoorDash payment
- Paid hold and cook-after-window (08)
- Claimer self-pickup stepper and confirmation (09)
- Full live dispatch contract if Barun keeps that in issue 10
- Payouts (11)

## 10. Phased delivery sequence

Build in this order.

### Phase 1 — Checkout math, tax, payment adapters

Files:

- `src/lib/checkout/totals.ts` wrapping `checkoutTotals`
- `src/lib/checkout/tax.ts` lookup adapter
- `src/lib/checkout/payment.ts` DoorDash adapter interface and fake success/fail
- `src/lib/checkout/checkout.test.ts`

Exit: unit tests cover tip `$0`, pickup delivery `$0`, missing delivery amount, formula, Stripe fallback off, blocked payment copy.

### Phase 2 — Kitchen profile pickup address

Files:

- `src/app/kitchen/KitchenProfileForm.tsx`
- `src/lib/kitchen/profile.ts`
- `src/lib/checkout/handoff.ts`

Approach:

- Treat the existing private kitchen street address as the one-time driver pickup address
- Require a complete Baltimore street address on the profile before delivery quotes
- Keep it off public kitchen and listing payloads
- Do not add pickup-address inputs to the listing publish form
- `handoff.ts` loads the address by kitchen id from the listing’s `kitchenId`

Exit: kitchen can save the address once; later listings reuse it; public pages still omit it.

### Phase 3 — Env-stubbed delivery adapters and quote request construction

Files:

- `src/lib/delivery/types.ts`
- `src/lib/delivery/adapter.ts`
- `src/lib/delivery/env.ts`
- `src/lib/delivery/doordash-drive.ts`
- `src/lib/delivery/uber-direct.ts`
- `src/lib/delivery/stub.ts`
- `src/lib/delivery/quote.ts`
- `src/app/api/checkout/quote/route.ts`
- `.env.example`
- `README.md` setup notes

Approach:

- One interface: `quote({ pickup, dropoff }) => { provider, amountCents, etaMinutes, quoteId, source: "stub" | "live" } | unavailable`
- Quote route input from the client: `listingId`, buyer drop-off. Not the kitchen street
- Server loads the listing, then the kitchen profile, then builds `pickup` from `Kitchen.streetLine1`, `streetLine2`, `city`, `state`, `postalCode`
- If the profile address is incomplete, return delivery unavailable
- Each provider reads its URL and key from env. The adapter code does not hardcode secrets
- If the values are missing or match the documented placeholders, return stub quotes and stub status. Do not call a partner network
- If real values are later written into `.env.local`, the same adapters call the configured URL with the configured key. No code change
- Request both providers in parallel
- Use only amounts returned by the adapter
- Map UI `Uber Eats` to the Uber Direct adapter
- Live endpoint paths and auth headers come from partner docs when real access exists. Until then, stub mode is the implementation

`.env.example` placeholders, documented as non-production stubs:

```bash
# Delivery provider stubs. Replace with real sandbox or production values later.
# Placeholder values keep FoodShare on stub quotes. No code change is required to swap keys.
DOORDASH_API_URL=https://doordash.stub.invalid
DOORDASH_API_KEY=sandbox-placeholder
UBER_DIRECT_API_URL=https://uber-direct.stub.invalid
UBER_DIRECT_API_KEY=sandbox-placeholder
```

Also document, still blank or false by default:

- `TAX_API_URL`, `TAX_API_KEY`
- `STRIPE_FALLBACK_ENABLED=false`

Setup steps for the first build:

1. Copy `.env.example` to `.env.local` if that is not already done.
2. Leave the DoorDash and Uber Direct placeholder values in place.
3. Save a complete kitchen profile pickup address.
4. Start the app. Delivery checkout uses stub quotes from that profile address.
5. Later, replace those four values with real sandbox or production URL and key pairs. Restart the server. No code change.

Exit: quote route ignores any client-supplied kitchen street, reads pickup from the profile, and returns two provider results from stubs with placeholder env.

### Phase 4 — Checkout page and flow

Files:

- `src/app/checkout/[listingId]/page.tsx`
- `src/app/checkout/[listingId]/loading.tsx`
- `src/app/checkout/[listingId]/error.tsx`
- `src/components/checkout/CheckoutForm.tsx`
- `src/components/checkout/checkout.module.css`
- `src/lib/checkout/query.ts`
- `src/lib/checkout/privacy.ts`

Approach:

- Load the public listing. Reject missing, expired, or sold-out meals
- Honor `quantity`, clamped to remaining portions
- Require sign-in
- Pickup path: tax address, tip, totals, payment blocked
- Delivery path: buyer drop-off only. Server reads kitchen pickup from the profile, requests quotes, buyer chooses provider, totals update
- If the profile address is missing or quotes fail, force pickup and show `Delivery is not available yet. You can still choose pickup.`
- Persist draft `Order` plus `CheckoutSnapshot`, including the profile pickup snapshot on the order
- Store buyer address only on the order
- Checkout UI never displays the kitchen street to the buyer

Exit: listing detail CTA lands on a real checkout page with all six money lines.

### Phase 5 — Status tracking

Files:

- `src/lib/delivery/status.ts`
- `src/app/orders/[id]/page.tsx`
- webhook routes above
- `src/lib/delivery/delivery.db.test.ts`

Approach:

- Normalize provider statuses into FoodShare’s `deliveryStatus`
- Buyer and owning kitchen can read status on `/orders/[id]`
- Other users get not found
- Stub adapter advances status in local and test use
- Live inbound webhooks stay off while env values are placeholders
- Creating a live courier job waits until payment can be recorded and real keys exist. Until then, store the selected stub quote and leave dispatch unsent
- A later live create-delivery request uses the order’s snapshotted kitchen pickup address and the buyer drop-off

Exit: a delivery draft order can show quoted or unavailable status without exposing addresses publicly.

### Phase 6 — Ready for pickup slider and provider webhook

This comes **after** checkout, quotes, order snapshot, and status tracking, and **after** a recorded paid or fake-paid state. It comes **before** final test/README work. Claimer self-pickup confirmation stays in issue 09. This phase is only the delivery-order ready signal that starts courier dispatch.

Files:

- `src/components/orders/ReadyForPickupSlider.tsx`
- `src/components/orders/orders.module.css`
- `src/app/orders/[id]/page.tsx`
- `src/app/api/orders/[id]/ready/route.ts`
- `src/lib/delivery/ready.ts`
- `src/lib/delivery/adapter.ts` add `notifyPickupReady`
- `src/lib/delivery/doordash-drive.ts`
- `src/lib/delivery/uber-direct.ts`
- `src/lib/delivery/stub.ts`
- `src/lib/delivery/overdue.ts`
- `src/lib/delivery/ready.test.ts`

**UI component**

- Slider/toggle labeled `Ready for pickup` on the kitchen’s `/orders/[id]` screen
- Visible only to the owning kitchen, only for delivery orders
- Off by default
- Disabled for pickup orders, unpaid orders, and orders already marked ready
- 44px target, color plus text, keyboard accessible

**Backend endpoint**

- `POST /api/orders/[id]/ready`
- Auth required. Caller must own the kitchen on that order
- Reject pickup orders, unpaid orders, missing provider, and a second toggle
- Set `readyForPickupAt`, set `deliveryStatus` to `ready_for_pickup`
- Call the selected provider adapter’s `notifyPickupReady`
- Return the updated order status. Do not return kitchen or buyer street to anyone except the owning kitchen view that already needs fulfillment context

**Provider webhook call**

- DoorDash selected: DoorDash adapter sends the pickup-ready signal
- Uber Eats selected: Uber Direct adapter sends the pickup-ready signal
- Stub mode: no outbound partner HTTP. The stub records the webhook payload locally, marks dispatch started, and advances stub status
- Live mode, after real keys are swapped in: same method posts to the configured provider URL with the configured key. No code change
- Payload uses the order’s snapshotted kitchen pickup address, buyer drop-off, provider quote/external id, and ready timestamp
- Stub mode still must not send those addresses off-box

**If the kitchen has not toggled by the scheduled pickup window**

Default behavior:

1. Do **not** auto-dispatch. The courier starts only after the kitchen toggle.
2. When `scheduledPickupAt` passes and `readyForPickupAt` is still null, set `deliveryStatus` to `ready_overdue` and set `readyPromptedAt`.
3. Show the kitchen an on-screen prompt on `/orders` and `/orders/[id]`: `Mark this order ready so the courier can start pickup.`
4. Show the buyer `The kitchen has not marked this order ready yet.`
5. Keep the slider available so a late toggle can still start dispatch.
6. Do not silently convert the order to buyer self-pickup. Pickup fallback stays a checkout-time choice, not a missed-ready conversion.

A later job or request-time check can evaluate overdue orders. No separate worker is required for the first build if `/orders/[id]` and the ready endpoint recompute overdue state on read.

Exit: kitchen can toggle ready on a paid delivery order; the selected stub provider records the pickup-ready webhook; dispatch does not start before that toggle; overdue orders prompt instead of auto-dispatching.

### Phase 7 — Tests, lint, build, browser, README

- Add `src/lib/checkout/*.test.ts` and `src/lib/delivery/*.test.ts` to `package.json`
- README: checkout route, blocked payment, stubbed delivery env vars, later key swap, kitchen profile pickup address, ready slider, privacy
- Browser check on `/checkout/[listingId]` and kitchen `/orders/[id]` with placeholder env values

## 11. Verification and testing checklist

**Unit**

- Tip `$0` blocked
- Pickup delivery `$0`
- Delivery blocked when quote is missing
- Total fee = kitchen fee + delivery + tip
- Total = food + total fee + tax
- Tax comes from lookup, not a constant
- Stripe fallback rejected when disabled
- Public checkout DTO omits kitchen street, buyer street, legal name, pickup notes
- Quote picker uses the selected provider amount only
- Both quotes failing switches fulfillment to pickup
- Placeholder env values select stub adapters
- Non-placeholder env values select the live HTTP path without a code change
- Stub mode does not make outbound partner requests
- Quote construction uses kitchen profile pickup, not a listing field or client-supplied street
- Ready toggle rejected for buyers, pickup orders, and unpaid orders
- Ready toggle calls only the selected provider adapter
- Overdue unpaid-ready order becomes `ready_overdue` and does not dispatch

**Integration**

- Published listing opens checkout with quantity
- Expired listing cannot check out
- Kitchen profile without street address cannot quote delivery
- Two listings from the same kitchen use the same profile pickup address
- Buyer address outside Baltimore is rejected
- Draft order snapshot stores all lines, provider, stub/live source, and the profile pickup snapshot
- Other buyer cannot read another buyer’s order address
- Client quote request that tries to override the kitchen street is ignored
- Kitchen ready toggle starts stub dispatch for DoorDash and for Uber Eats
- Missed ready window prompts the kitchen and leaves dispatch unstarted

**UI / browser**

- `/kitchen` shows the one-time pickup address fields
- `/share` does not ask for a pickup address
- Pickup checkout shows all lines and blocked payment
- Delivery checkout shows both provider quotes from stubs
- Choosing Uber Eats updates Delivery and Total
- Failed quotes or missing profile address fall back to pickup
- Buyer never sees the kitchen street on checkout
- Kitchen order screen shows the ready slider on a delivery order
- Toggling ready updates status to dispatch started
- Overdue order shows the ready prompt
- Mobile and desktop layouts
- Loading and error states

**Manual**

- `.env.example` documents the four delivery placeholders
- App boots and quotes delivery with those placeholders
- No partner logos
- Addresses absent from listing HTML
- Keys absent from client bundles

## 12. Open questions

Defaults if Barun does not change them:

1. **Issue 07 vs issue 10.** Default: issue 07 builds quotes, provider choice, address capture, snapshot, status display, and the stub ready webhook. Live courier create stays blocked until payment access and real keys exist. Issue 10 can still own the final live dispatch contract.
2. **Holds.** Default: draft order and snapshot in 07. Because the schema requires `holdId`, checkout creates a short `checkout_hold`. Paid hold conversion stays in 08.
3. **Tax provider.** Default: require `TAX_API_URL` / `TAX_API_KEY`. If unset or placeholder, use a stub tax lookup so checkout can still show a looked-up tax line. No hardcoded Maryland rate in the totals formula.
4. **Stub quote amounts.** Default: deterministic stub cents for local/dev, clearly marked as stub estimates, never presented as a live partner fee.
5. **Payment vs delivery credentials.** Default: DoorDash payment and DoorDash delivery stay separate. Delivery stubs do not imply payment access.
6. **Uber Eats naming.** Default: buyer-facing label `Uber Eats`, adapter name Uber Direct, no logos.
7. **Env names.** Default: use Barun’s names `DOORDASH_API_KEY`, `DOORDASH_API_URL`, `UBER_DIRECT_API_KEY`, `UBER_DIRECT_API_URL`.
8. **Missed ready window.** Default: prompt the kitchen, notify the buyer, do not auto-dispatch, do not auto-convert to self-pickup.
9. **Ready before cook-after-window.** Default: slider stays disabled until the order is paid and, if issue 08 is already in place, until cooking can start. If 08 is not built yet, fake-paid non-production orders can enable the slider for testing.

The pickup-address location is no longer open: it lives once on the kitchen profile.

## Dependencies

- Existing checkout math, Baltimore address gate, kitchen private street fields, listing detail CTA, and order/snapshot tables
- Kitchen profile must be able to store a complete Baltimore street address
- `.env.local` for runtime values
- `.env.example` for documented DoorDash and Uber Direct placeholders
- Real DoorDash Drive or Uber Direct keys are **not** a dependency for the first implementation
- Ready slider depends on a delivery order with a selected provider and a recorded paid or fake-paid state
- Tax lookup credentials remain a separate dependency if live tax is required
- Partner docs are needed only when real keys are swapped in

## Risks

- Existing kitchens may have neighborhood saved and street left blank. Delivery stays unavailable until the profile address is complete
- A later profile address edit must not rewrite pickup snapshots on existing orders
- Placeholder URLs must stay obviously fake so nobody treats stub mode as a live partnership
- Stub amounts must not be copied into production as if they were partner fees
- Swapping in real keys later must not require adapter rewrites; env detection has to be the only switch
- `.env.example` currently says not to add DoorDash credentials until partnership access exists. The update should add documented placeholders and keep live calls off until real values replace them
- Original issue 7 still says not to invent DoorDash API names, and issue 10 still says live dispatch is blocked. This plan follows the appended section for quotes and tracking, uses stubs first, and keeps live payment and live dispatch blocked
- Issue 09 owns claimer self-pickup. The ready slider in this plan is the delivery-order signal that starts courier dispatch, not the self-pickup confirmation path
- Auto-dispatch without a kitchen toggle could send a courier before food is ready. The default is prompt, not auto-dispatch
- Courier APIs need full street addresses. Those addresses must stay off public listing payloads, and stub mode must not send them off-box
- Quote expiry: if the buyer waits, re-quote before snapshot
- Tax and delivery lookups add latency. Show a loading state on the Delivery and Tax lines

## Setup

1. Copy `.env.example` to `.env.local` if needed.
2. Keep the DoorDash and Uber Direct placeholder URL and key values.
3. Save a complete private pickup address on `/kitchen`.
4. Run the app. Delivery checkout uses stub quotes from that profile address.
5. After a fake-paid delivery order exists, open the kitchen order screen and toggle `Ready for pickup` to start stub dispatch.
6. Later, replace the four delivery env values with real sandbox or production credentials and restart. No code change.
