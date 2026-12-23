# 05 Discovery — implementation plan

Story: [GitHub #5](https://github.com/barunshrestha/foodshare/issues/5)
Branch: `cursor/05-discovery`
Status: approved for implementation.

Depends on: **01 Foundation**, **02 Data model**, **03 Kitchen profile and license upload**, **04 1-hour broadcast**.
Issue 06 listing detail, issue 07 checkout, and issue 08 cooking after the window closes are later stories.

Locked product rules override older free-sharing copy in `.cursor/skills/`. FoodShare is a Baltimore paid cook-to-order marketplace. Discovery shows open 1-hour paid broadcasts. Claimers see the kitchen brand, food price, and kitchen fee. Badge copy is exactly `License uploaded`.

## Goal

Build Baltimore discovery for open 1-hour paid broadcasts:

- Sticky Baltimore location and local search
- Meal-period category strip and filters
- Broadcast cards with photo, price/fee, portions, brand, and license badge
- List/map toggle with jittered public pins
- Loading, empty, error, and outside-Baltimore states
- Hide expired broadcasts and zero-portion broadcasts
- Block locations outside Baltimore

Home still shows the slogan `Home made fresh food right out of the oven.`

Routes: `/` and `/search`. Card tap opens `/listings/[id]`. Detail contents stay in issue 06.

## Non-goals

- Listing detail sheet contents beyond opening the route (issue 06)
- Checkout
- Order holds
- Invented DoorDash ETAs, fees, or driver claims
- Launch outside Baltimore
- Neighborhood boundary polygons
- License review or approved/verified copy
- A full reviews product (issue later). This story stores `ratingAvg` / `ratingCount` so rank key 5 has data, defaulting to 0 until reviews exist.

## Current repo state

- `main` includes Foundation, data model, kitchen profile, and the 1-hour broadcast flow.
- `/` is a slogan and Baltimore address form. `/search` is a placeholder.
- Broadcast photos are owner-only at `/api/broadcast/photo/[photoId]`.
- Kitchen save stores a Baltimore address and does not write `latitude` / `longitude`.
- Broadcasts have allergens and `mealPeriod`. They have no dietary tags.
- Kitchens have no rating fields.
- PostGIS `location` columns and GIST indexes already exist. Triggers sync geography from lat/lng.

## Product adaptations

| Skill item | Discovery adaptation |
| --- | --- |
| Categories: Produce, Bakery, Pantry | All, Breakfast, Lunch, Dinner, Late night from `Broadcast.mealPeriod` |
| Sharer first name, rating, `ID verified` | Kitchen brand, avatar, `License uploaded` when a license row exists |
| Time filters: Pickup now, Today, Tonight | Open now and Ending soon (window ends within 15 minutes) |
| Dietary chips | Vegetarian, Vegan, Gluten-free, Dairy-free, Nut-free, Halal, Kosher |
| Allergen exclusion | Existing `BroadcastAllergen` codes |
| Distance | Under 0.5 / 1 / 2 / 5 mi, single-select |
| Card meta | Distance and time remaining, tabular numerals. No invented walk ETA. |
| Card tap | Opens `/listings/[id]`. No checkout from the card. |

Default rank:

1. Open window
2. Distance
3. Time remaining
4. License uploaded
5. Rating
6. Recency

Filters apply after rank. Search matches title, meal period, and dietary tags. Do not search private pickup instructions.

Distance display: miles with one decimal under 10 miles.

## Blockers this story resolves

1. **Kitchen coordinates.** Geocode a saved Baltimore kitchen address and write private lat/lng. Publish already copies those values onto the broadcast. If a kitchen still has a ZIP and no point, discovery backfills from the Baltimore ZIP centroid table.
2. **Dietary tags.** Add `BroadcastDietaryTag` and dietary chips on `/share` so dietary filters and search have data.
3. **Ratings.** Add `Kitchen.ratingAvg` and `Kitchen.ratingCount`, default 0. Rank uses `ratingAvg`. Review submission stays a later story.

## Query and privacy

A broadcast is discoverable only when:

- `status = published`
- `windowEndsAt > now`
- `priceCents > 0`
- remaining portions `> 0`
- the selected claimer location is in Baltimore

Public DTO fields: id, title, meal period, photo URL, price, kitchen fee, remaining portions, time remaining, distance, neighborhood, kitchen brand/slug/avatar, `License uploaded` or null, freshness badge, dietary tags, allergen codes, jittered public pin.

Never return legal name, email, phone, street, ZIP, exact lat/lng, pickup instructions, receipt, OCR, or license file.

Public photos: `/api/broadcast/public-photo/[photoId]` serves a photo only when the parent broadcast is currently discoverable.

## Baltimore location

- Claimer sets location by GPS, typed Baltimore street address, or ZIP.
- UI label is a street or ZIP, never raw coordinates. Do not invent a neighborhood name from GPS.
- Existing Baltimore ZIP/city validator stays the typed-address gate.
- GPS uses a Baltimore City bounding box.
- Outside Baltimore blocks discovery and says so. Do not search another city.
- Persist the selected location in an httpOnly cookie shared by `/` and `/search`.
- Geocode on the server. Optional `GEOCODE_API_URL` / `GEOCODE_API_KEY`. Local fallback is a Baltimore ZIP centroid table. Secrets stay in `.env.local`.

## UI

Follow:

- `.cursor/skills/doordash-design-system/SKILL.md`
- `.cursor/skills/foodshare-component-patterns/SKILL.md`
- `.cursor/skills/foodshare-marketplace-ux/SKILL.md`

FoodShare is not DoorDash. Do not copy DoorDash trademarks, logos, or proprietary assets.

Sticky top bar: location pill, search, List/Map toggle.
Category strip: selected meal period uses primary coral.
Filters: active chips visible, `Clear` when filters are on.
Cards: 16:9 photo, title, distance and time remaining, portions, brand, avatar, license badge, food price, kitchen fee, freshness badge with color plus text.
List is the default. Remember list/map per device.
Map pins are jittered from broadcast id. Exact kitchen coordinates stay private.

States:

- Loading: skeleton cards, sticky bar stays, `aria-busy="true"`
- Empty: nothing matches; offer widen distance, clear filters, or share food
- Error: `Try again`; do not wipe filters
- Location empty / permission denied / outside Baltimore

## Files

New:

- `src/lib/discovery/*` query, rank, filters, distance, jitter, location, Baltimore gate
- `src/lib/geo/*` ZIP centroids, bounding box, geocode
- `src/app/api/broadcast/public-photo/[photoId]/route.ts`
- `src/components/discovery/*`
- Discovery tests

Changed:

- `prisma/schema.prisma` and a new migration
- `src/lib/kitchen/profile.ts` geocode on address save
- `src/lib/broadcast/draft.ts`, types, share form for dietary tags
- `src/app/page.tsx`, `src/app/search/page.tsx`, loading/error
- `src/components/AppShell.tsx`
- `.env.example`, `README.md`, `package.json` test script

## Build order

1. Geocode kitchens, add dietary tags and rating fields
2. Discovery query and public DTO
3. Public photo route
4. Rank, search, and filters as pure functions
5. Baltimore location cookie and gate
6. Discovery chrome, cards, list feed
7. Loading, empty, error, location, outside-Baltimore states
8. List/map toggle and jittered pins
9. Tests, lint, build, README, browser check

## Tests

Unit: distance format, Baltimore gate, eligibility, rank, filters, search, jitter, public DTO privacy.

Integration: published meal appears; expired and sold-out meals disappear; outside-Baltimore location blocks the feed; public photo 404s for draft or expired broadcasts.

UI: slogan plus discovery on `/`; sticky location and search; category, filters, Clear; list/map memory; card tap opens `/listings/[id]`.

## Defaults

- Geocoder: optional server provider; ZIP centroids locally
- Map: OpenStreetMap tiles, no DoorDash map assets
- Rating: stored, default 0, until reviews exist
- Time chips: Open now and Ending soon (15 minutes)
