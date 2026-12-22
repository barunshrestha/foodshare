---
name: foodshare-implementation-plan
description: Write a complete phased FoodShare implementation plan from the design-system, marketplace UX, and component-pattern skills. Use when asked to plan the app, define MVP vs Phase 2, model data, or produce a verification checklist before building.
---

# FoodShare implementation plan

Use this skill when the user asks for a plan, architecture, MVP cut, or build sequence for FoodShare. Do not start building the full app from this skill unless the user explicitly asks to implement. The default output is a written plan the user can approve.

Before writing the plan, read:

1. `.cursor/skills/doordash-design-system/SKILL.md`
2. `.cursor/skills/foodshare-marketplace-ux/SKILL.md`
3. `.cursor/skills/foodshare-component-patterns/SKILL.md`

The plan must be specific enough that another agent can implement MVP without inventing product rules.

## Plan output

Write the plan as a single document with these sections, in order:

1. Goal and non-goals
2. Core user journeys
3. Recommended tech stack
4. Information architecture and routes
5. Data model
6. Geolocation and filtering
7. Trust and food-safety guardrails
8. UX and component inventory
9. MVP vs Phase 2
10. Phased delivery sequence
11. Verification and testing checklist
12. Open questions

If the project already has a stack, keep it and note any gaps. If the repo is still only skills and a README, recommend the stack below.

## Goal and non-goals

**Goal:** neighbors list surplus food and nearby people reserve a pickup window, with allergen disclosure and a clear handoff.

**MVP non-goals:** payments, delivery courier network, restaurant POS, social feed, in-app chat media, native apps, multi-city ops tooling.

FoodShare is sharing, not a paid delivery marketplace. Do not add cart, fees, tips, or courier dispatch in MVP.

## Core user journeys

Cover both roles end to end.

### Claimer

1. Set neighborhood or ZIP
2. Browse list or map, filter by diet, allergen, distance, and time
3. Open listing detail, review allergens and storage notes
4. Reserve portions and a pickup slot
5. Follow `Reserved → Ready for Pickup → Picked Up`
6. Confirm pickup and optionally rate the sharer

### Sharer

1. Start `Share food`
2. Add photo, title, portions, pickup window, allergen declaration, neighborhood and private instructions
3. Publish in under 60 seconds
4. See incoming reservations
5. Mark ready, confirm pickup
6. Listing auto-hides when expired or fully picked up

Include edge journeys: no location permission, no results, slot conflict, claimer cancellation, window expiry, report listing.

## Recommended tech stack

Use this default unless the repo already chose otherwise:

| Layer | Choice | Why |
| --- | --- | --- |
| App | Next.js App Router, React, TypeScript | Matches a mobile-first marketplace with server data |
| Styling | CSS variables from the design-system tokens, plus CSS modules or Tailwind mapped to those tokens | Keeps DoorDash-like polish consistent |
| Data | Postgres | Relational claims, windows, and reports |
| ORM | Prisma or Drizzle | Typed schema and migrations |
| Auth | Email magic link or OAuth; session cookies | Enough for neighborhood trust in MVP |
| Maps / geo | Browser geolocation + ZIP/address geocoding; PostGIS or earthdistance for nearby queries | Location-first discovery |
| Images | Object storage with signed upload; 16:9 derivatives | Listing photography |
| Hosting | Any Node host that supports the chosen Next.js version | Keep env secrets out of the repo |

API keys and geocoding secrets live in environment variables, never in client bundles or committed files.

## Information architecture

MVP routes:

- `/` discovery home
- `/search`
- `/listings/[id]` or sheet over home
- `/reservations` and `/reservations/[id]`
- `/share` create listing
- `/share/[id]` sharer listing management
- `/profile`
- `/login`

Keep claim and share reachable from the home chrome.

## Data model

Specify fields, relationships, and invariants. Minimum entities:

### User

- `id`, `displayName`, `avatarUrl`, `neighborhood`, `homeZip`
- `ratingAvg`, `ratingCount`, `completedShareCount`, `completedClaimCount`
- `trustFlags` (email verified, phone verified later)
- `allergenExclusions[]`
- `createdAt`

### Listing

- `id`, `sharerId`, `title`, `description`, `category`
- `photoUrls[]`, `portionsTotal`, `portionsRemaining`
- `dietaryTags[]`, `allergens[]`, `allergensDeclared` boolean
- `ingredients`, `storageNotes`
- `neighborhoodPublic`, `pickupInstructionsPrivate`
- `pickupWindowStart`, `pickupWindowEnd`
- `status`: `draft | available | reserved_partial | claimed | expired | unpublished`
- `lat`, `lng` stored, never shown as exact public coordinates
- `createdAt`, `publishedAt`, `expiresAt`

Invariant: public APIs return neighborhood and distance, not exact instructions or precise coordinates, until the viewer has an active reservation.

### PickupWindow / PickupSlot

- Listing has one window. MVP may derive 15- or 30-minute slots from the window.
- Slot: `id`, `listingId`, `start`, `end`, `capacity`, `reservedCount`

### Claim / Reservation

- `id`, `listingId`, `claimerId`, `slotId`, `portions`
- `status`: `reserved | ready_for_pickup | picked_up | cancelled | expired | no_show`
- `allergenAcknowledgedAt`
- `readyAt`, `pickedUpAt`, `cancelledAt`
- `confirmedByUserId`

Invariant: sum of active reserved portions cannot exceed `portionsTotal`. Creating a claim decrements `portionsRemaining` in the same transaction.

### Review

- `id`, `reservationId`, `fromUserId`, `toUserId`, `rating` 1–5, `comment`, `createdAt`
- Allowed only after `picked_up`
- One review per direction per reservation

### SafetyReport

- `id`, `reporterId`, `listingId` optional, `reportedUserId` optional, `reservationId` optional
- `reason`, `details`, `status`: `open | reviewing | resolved`
- `createdAt`

## Geolocation and filtering

Plan must specify:

- How location is chosen: device geolocation, saved neighborhood, typed ZIP/address
- How nearby listings are queried and sorted
- Distance display in miles with one decimal under 10 miles
- Filters: category, dietary tags, allergen exclusions, distance, pickup time, search text
- Map clustering behavior
- Fallback when permission is denied
- Privacy: public map pins are jittered or neighborhood-level; exact pin after reservation only if needed

Default rank: open/soon window, distance, time remaining, trust, recency.

## Trust and food-safety guardrails

MVP must include:

- **Allergen disclosures:** publish blocked until the sharer selects allergens or explicitly declares none. Detail and claim review always show the allergen block. Saved claimer exclusions trigger a warning.
- **Pickup confirmation:** status cannot jump to `picked_up` without a confirmation action. Record actor and timestamp.
- **Expiration auto-hide:** a job or query filter hides listings when `pickupWindowEnd` is past or `expiresAt` is past. Discovery never returns expired food.
- **Private instructions:** door codes and exact meeting notes stay off public listing payloads.
- **Reporting:** claimer and sharer can file a safety report from listing or reservation.
- **Photo required:** no publish without at least one food photo.
- **Portion integrity:** no oversell under concurrent claims.

Phase 2 may add phone verification, community guidelines quiz, temperature notes, and moderation queues.

## UX and component inventory

List the screens and the components from `foodshare-component-patterns` each screen needs. At minimum:

- Sticky location + search top bar
- Category carousel and filter chips
- Listing card + skeleton
- Map/list toggle
- Detail sheet / claim drawer
- Slot selector
- Status badges and pickup stepper
- Share form
- Empty, error, loading, success states

Call out mobile sticky CTA and desktop drawer behavior.

## MVP vs Phase 2

### MVP

- Auth, profile basics, allergen exclusions
- Location-first discovery, search, filters, list + simple map
- Listing create, detail, reserve, cancel
- Pickup stepper and confirmation
- Expiration hide
- Reviews after pickup
- Safety reports stored for later review
- Responsive web app

### Phase 2

- Push or email reminders before pickup
- Phone verification and stronger trust badges
- In-app messaging
- Recurring shares
- Moderation console
- Native wrappers
- Richer reputation and no-show handling
- Accessibility audit fixes beyond MVP AA pass

Do not sneak Phase 2 work into MVP tasks.

## Phased delivery sequence

Write implementation phases with exit criteria:

1. **Foundation** — repo app scaffold, tokens, layout shell, auth stub
2. **Discovery** — location, feed, cards, filters, empty/error/loading
3. **Listing detail and claim** — sheet, allergens, slots, reservation transaction
4. **Share flow** — 60-second publish, photo upload, validation
5. **Pickup lifecycle** — stepper, ready, confirm, expire, cancel
6. **Trust** — reviews, reports, private instructions, auto-hide job
7. **Hardening** — tests, accessibility, seed data, README run instructions

Each phase lists files or modules, API endpoints, and a demo script.

## Verification and testing checklist

The plan must include tests, not only features.

### Unit

- Portion decrement and oversell protection
- Slot capacity
- Expiration hide logic
- Distance formatting and filter predicates
- Allergen intersection warning
- Status transition rules (`reserved` cannot skip to `picked_up` without `ready_for_pickup` unless the plan explicitly allows a combined confirm; default is no skip)

### Integration

- Create listing → appears in nearby feed
- Reserve → portions drop → second claimer sees updated count
- Concurrent reserve of last portion → one success, one conflict
- Window end → listing disappears from discovery
- Public listing payload omits private instructions

### UI / end to end

- Set ZIP, filter vegan, open card, reserve slot, see stepper
- Publish a listing in the short share flow
- Empty, error, and loading states on home
- Mobile 320px and desktop 1280px layouts
- Keyboard open/close of the claim sheet

### Manual polish

- 16:9 photos, tabular numerals, sticky bars, 44px targets, WCAG AA contrast
- Allergen block visible before reserve

## Open questions

End with unresolved product choices, such as exact pickup-instruction reveal rules, no-show policy, and geocoding provider. Do not block the rest of the plan on them; propose a default.

## Quality bar for the plan

- Uses FoodShare token names and UX rules from the other skills
- Separates MVP from Phase 2
- Names data invariants
- Includes concurrent claim and expiration behavior
- Includes a test checklist
- Does not start coding unless asked

## Related skills

- `doordash-design-system`
- `foodshare-marketplace-ux`
- `foodshare-component-patterns`
