---
name: foodshare-marketplace-ux
description: Design and implement FoodShare discovery, claiming, and sharing flows with DoorDash-style marketplace UX. Use when building the home feed, listing cards, map/list browse, item detail, claim/reserve, pickup status, or the fast sharer listing flow.
---

# FoodShare marketplace UX

Use this skill when designing or building any FoodShare user journey. The product is a neighborhood food-sharing marketplace: people list surplus food, nearby neighbors claim a pickup window, and both sides confirm the handoff. Borrow DoorDash's location-first discovery, scannable cards, and short checkout-like claim path. Replace restaurant commerce with sharing, freshness, allergens, and trust.

Apply tokens from `doordash-design-system` and component anatomy from `foodshare-component-patterns`. Do not invent a second visual language.

## Roles

- **Claimer**: finds nearby shares, checks allergens and pickup details, reserves portions, picks up.
- **Sharer**: lists food in under 60 seconds, manages pickup windows, marks food ready, confirms pickup.
- A person may be both. Navigation should make the current task obvious: find food, or share food.

## Core journeys

### 1. Location-first discovery home

The home screen answers "what can I pick up near me, soon?" before anything else.

Required order, top to bottom:

1. **Sticky location + search bar**
   - Location control shows neighborhood or street label, not raw coordinates. Example: `Mission, SF` or `94110`.
   - Tapping location opens an address / ZIP selector with recent places, current location, and manual entry.
   - Search placeholder: `Search dishes, bakeries, produce`.
   - Search is local to the selected area. Changing location refreshes the feed.
2. **Horizontal category icon strip**
   - Categories: All, Produce, Bakery, Prepared meals, Pantry, Drinks, Baby & kids, Pet.
   - Each item is an icon plus short label. Selected category uses primary coral.
   - Strip scrolls horizontally; the first item is fully visible, the next item peeks.
3. **Scrollable filter pills**
   - Dietary: Vegetarian, Vegan, Gluten-free, Dairy-free, Nut-free, Halal, Kosher.
   - Allergen exclusion: No peanuts, No tree nuts, No dairy, No eggs, No soy, No wheat, No fish, No shellfish, No sesame.
   - Distance: Under 0.5 mi, Under 1 mi, Under 2 mi, Under 5 mi.
   - Time: Pickup now, Today, Tonight.
   - Pills are multi-select except distance, which is single-select.
   - Active pills use coral fill or coral outline plus a check. Inactive pills are white with `--fs-color-border`.
4. **Feed sections**
   - `Pickup now` — windows open in the next 60 minutes.
   - `Nearby now` — default ranked list.
   - `Closing soon` — windows ending within 2 hours.
   - Optional later: `From neighbors you trust`.
5. **Map + list toggle**
   - Persistent control near the feed header: `List` | `Map`.
   - List is the default on first visit. Remember the last choice per device.
   - Map shows clustered pins with remaining portions. Selecting a pin opens a compact card, then the detail sheet.

Empty discovery is a real state, not a blank page: explain that nothing matches, offer to widen distance, clear allergen filters, or share food.

### 2. High-scannability listing cards

A claimer should decide in one glance whether to open a listing.

Card content, in this order:

1. **16:9 food photography** with a freshness / pickup-window badge overlaid at the top-left.
2. **Title** — one or two lines, e.g. `Sourdough loaf + 4 rolls`.
3. **Meta row** — distance and ETA/walk time, tabular numerals: `0.4 mi · 8 min`.
4. **Portions** — `3 portions left`.
5. **Sharer row** — avatar, first name, rating `4.9`, trust badge (`ID verified` or `Neighborhood regular`).
6. **Dietary chips** — at most three, then `+2`.

Badge rules:

| Condition | Badge | Color |
| --- | --- | --- |
| Window open, food marked fresh | `Fresh · Pickup 5:30–6:30` | Fresh green |
| Window ends within 2 hours | `2h left` | Expiring amber |
| Window ends within 30 minutes | `Pickup soon` | Urgent red |
| Fully claimed | `Claimed` | Neutral surface |
| Expired or hidden | Do not show in feed | — |

Never show a listing in the feed if the pickup window has ended, portions are zero, or the sharer unpublished it.

Card tap opens the item detail sheet. Do not claim from the card itself; claiming needs allergen review and a time slot.

### 3. Item detail sheet

Open as a mobile bottom sheet or desktop side drawer. The sheet is the decision surface.

Required blocks:

- Hero photo gallery, 16:9, swipeable if more than one photo.
- Title, portions remaining, freshness badge, distance.
- Sharer identity, rating, completed shares, trust badge.
- Pickup window and neighborhood. Exact pickup instructions appear only after a successful claim.
- **Ingredients**
- **Allergens** — always visible, even if "none declared". Use a high-contrast allergen block.
- **Storage notes** — e.g. `Keep refrigerated. Best within 24 hours.`
- Dietary tags.
- Claim CTA: `Reserve 1 portion` with a quantity stepper when more than one portion remains.

If the claimer has saved allergen exclusions that intersect the listing, show a blocking warning before the CTA. The claimer may continue only after an explicit acknowledgement.

### 4. One-tap claim / reserve flow

The claim path should feel like DoorDash checkout: short, reversible until confirm, then unmistakable.

Steps:

1. From detail, tap **Reserve**.
2. Choose quantity if more than one portion is available.
3. Choose a **pickup time slot** inside the sharer's window. Slots are 15 or 30 minutes. Show remaining capacity per slot when the sharer set a limit.
4. Review: dish, portions, slot, neighborhood, allergen acknowledgement.
5. Confirm. Create the reservation. Show success with the pickup stepper.

Rules:

- A reservation holds portions immediately.
- If the slot fills while the claimer is reviewing, return them to slot selection with a clear error.
- Exact address / door instructions unlock only after reservation.
- Claimer can cancel until the sharer marks `Ready for Pickup`, unless the window has already started and the product later adds a stricter policy. MVP: cancel allowed until `Ready for Pickup`.
- One active reservation per listing per claimer.

### 5. Live pickup status stepper

Show the same stepper to claimer and sharer, with role-specific actions.

```
Reserved → Ready for Pickup → Picked Up
```

| Status | Claimer sees | Sharer sees |
| --- | --- | --- |
| Reserved | Slot, neighborhood, cancel | Claimer first name, portions, slot, `Mark ready` |
| Ready for Pickup | Exact pickup instructions, `I'm here` optional, `Confirm pickup` | Waiting for claimer, `Confirm pickup` |
| Picked Up | Receipt-like summary, prompt to rate | Prompt to rate, listing closed if no portions remain |

Do not skip states. `Picked Up` requires confirmation. MVP: either party can confirm pickup; record who confirmed and when. If the window ends and pickup is unconfirmed, move to `Expired` / `No-show` and release or close portions according to the implementation plan.

### 6. Fast sharer listing flow ("under 60 seconds")

Sharing must be shorter than ordering. One screen on mobile if possible; two screens maximum.

Required fields, in order:

1. **Photo** — camera or library, at least one image. Show a 16:9 crop preview.
2. **Title** — short dish name.
3. **Portions** — integer stepper, default 1.
4. **Pickup window** — start and end today or tomorrow. Default: next 2 hours.
5. **Dietary / allergen tags** — dietary chips plus allergen multi-select. Allergen step cannot be skipped; `No major allergens declared` is an explicit choice.
6. **Neighborhood / pickup instructions** — neighborhood is public; door code, apartment, or exact instructions stay private until claim.

Optional, collapsed under `More details`: ingredients, storage notes, extra photos.

Publish CTA: `Share food`. After publish, show the live listing with a share-status chip `Available` and remaining portions.

Validation before publish:

- Photo, title, portions ≥ 1, valid window, allergen declaration, neighborhood.
- Window end must be after start and after now.
- Title 3–60 characters.

If publish fails, keep the draft on device and show the error inline.

## Ranking and filters

Default rank, in order:

1. Pickup window currently open or opening soon
2. Distance
3. Freshness / time remaining
4. Sharer trust and rating
5. Recency of listing

Filters apply after rank. Search matches title, category, and dietary tags. Do not search private pickup instructions.

## Trust and food-safety UX

These are product requirements, not polish:

- Allergen disclosures are mandatory on detail and in the claim review.
- Exact pickup location is hidden until reservation.
- Expired listings auto-hide from discovery.
- Claimers see storage notes before reserving.
- Report listing / report user is available from detail and from the reservation screen.
- Ratings happen after `Picked Up`, never before.

## Copy examples

- Location empty: `Set your neighborhood to see food nearby.`
- No results: `No shares match these filters. Try a wider distance or clear allergens.`
- Claim success: `Reserved. Pick up today, 5:30–6:00 PM.`
- Allergen warning: `This share lists peanuts. You asked to avoid peanuts.`
- Sharer publish: `Your food is live for neighbors nearby.`

## Screen checklist

A marketplace screen is done only when it includes:

1. Location context
2. Loading, empty, error, and success states
3. Freshness or pickup-window status
4. Distance in tabular numerals
5. Allergen visibility before claim
6. A single primary next action
7. A path back to discovery or to the active reservation

## Related skills

- `doordash-design-system` for tokens and contrast
- `foodshare-component-patterns` for the controls that implement these flows
- `foodshare-implementation-plan` for data, scope, and verification
