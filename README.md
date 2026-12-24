# FoodShare

FoodShare is a Baltimore paid cook-to-order marketplace. A kitchen broadcasts a planned meal, nearby claimers pay, then the kitchen cooks the paid count after the window closes.

Slogan: **Home made fresh food right out of the oven.**

This repository now includes the Foundation scaffold and the paid cook-to-order data model: Next.js App Router, FoodShare design tokens, route shells, Auth.js magic-link sign-in, Baltimore address fields, Postgres + PostGIS, and the public kitchen brand vs private legal identity split.

## Cursor skills

Project skills live in `.cursor/skills/`. Cursor agents should read the relevant skill before planning or building UI.

| Skill | Path | Use it for |
| --- | --- | --- |
| Design system | [`.cursor/skills/doordash-design-system/SKILL.md`](.cursor/skills/doordash-design-system/SKILL.md) | Color, type, spacing, radius, elevation, sticky chrome, touch targets, and WCAG AA contrast |
| Marketplace UX | [`.cursor/skills/foodshare-marketplace-ux/SKILL.md`](.cursor/skills/foodshare-marketplace-ux/SKILL.md) | Discovery home, listing cards, map/list browse, detail, claim/reserve, pickup stepper, and the 60-second share flow |
| Component patterns | [`.cursor/skills/foodshare-component-patterns/SKILL.md`](.cursor/skills/foodshare-component-patterns/SKILL.md) | Top bar, carousels, cards, skeletons, claim sheet, badges, chips, empty/error states, and breakpoints |
| Tailwind styling | [`.cursor/skills/foodshare-tailwind-styling/SKILL.md`](.cursor/skills/foodshare-tailwind-styling/SKILL.md) | Tailwind CSS v4 setup, `@theme` tokens, `cn()`, `cva`, static class maps, mobile-first layout, touch targets, and sticky chrome |
| Implementation plan | [`.cursor/skills/foodshare-implementation-plan/SKILL.md`](.cursor/skills/foodshare-implementation-plan/SKILL.md) | Phased plan covering journeys, stack, data model, geo/filtering, safety guardrails, MVP vs Phase 2, and tests |

Locked MVP rules override older free-sharing copy in the skills.

## Boot the scaffold

```bash
npm install
cp .env.example .env.local
```

Generate `AUTH_SECRET` and keep it in `.env.local` only:

```bash
openssl rand -base64 32
```

Set `AUTH_URL` to the origin printed by the dev server. Magic-link callbacks fail if this does not match, for example `http://localhost:3000` or another local port.

Start Postgres with PostGIS on host port 5433, apply migrations, then start the app:

```bash
docker compose up -d
npx prisma migrate dev
npm run dev
```

Prisma CLI reads `DATABASE_URL` from the environment or a root `.env` file. Next.js reads `.env.local`. Keep the same Postgres URL in `.env.local`, and export it before Prisma commands if needed:

```bash
export DATABASE_URL="postgresql://foodshare:foodshare@localhost:5433/foodshare?schema=public"
```

The app can boot without a live email provider, but Sign in stays blocked until `AUTH_SECRET`, `DATABASE_URL`, and the SMTP fields are filled in `.env.local`. Do not put real secrets in `.env.example`. `AUTH_EMAIL_FROM` must be an address that SMTP account is allowed to send as. Gmail SMTP usually needs the full Gmail address as `EMAIL_SERVER_USER` and a Google App Password.

Exact kitchen coordinates stay private. Public pages use neighborhood text.

Signed-in kitchens can save a brand, avatar, and Baltimore neighborhood at `/profile/kitchen`, then upload a private license file. `/kitchen` redirects there so existing links still work. Public `/kitchens/[brandSlug]` pages show the brand, avatar, neighborhood, and the badge `License uploaded`. Avatar and license bytes stay on local private disk under `.data/uploads/` until object-storage credentials exist. A kitchen without a license upload cannot publish a paid broadcast.

Discovery lives on `/` and `/search`. Set a Baltimore street, ZIP, or current location. The feed shows open 1-hour paid broadcasts with photo, price, kitchen fee, portions, kitchen brand, and `License uploaded` when a license was uploaded. Expired meals, sold-out meals, free listings, exact kitchen coordinates, and the cook's legal identity stay hidden. Locations outside Baltimore are blocked. Public map pins are jittered. Optional `GEOCODE_API_URL` and `GEOCODE_API_KEY` enable street-level geocoding; otherwise FoodShare uses Baltimore ZIP centroids.

Listing detail lives on `/listings/[id]`. The page shows the photo gallery, countdown, kitchen brand, `License uploaded` when a license was uploaded, full ingredients with store and purchase date, allergens, packaging, food price, kitchen fee, and remaining portions. Legal identity, exact address, pickup instructions, license files, and receipt images stay hidden. Expired or sold-out meals cannot continue to checkout.

Checkout lives on `/checkout/[listingId]`. It shows Food, Kitchen fee, Delivery, Tip, Tax, and Total. Pickup delivery is `$0`. Delivery quotes come from DoorDash and Uber Direct adapters. Placeholder `DOORDASH_API_URL`, `DOORDASH_API_KEY`, `UBER_DIRECT_API_URL`, and `UBER_DIRECT_API_KEY` values keep those adapters in stub mode. Real keys can replace the placeholders later without a code change. The kitchen pickup address is saved once on `/profile/kitchen` and read at checkout. The buyer drop-off stays hidden from other buyers. If delivery quotes fail, checkout falls back to pickup. Payment stays blocked with `Payment is not available yet.` After a recorded or non-production test payment, the kitchen can mark a delivery order ready on `/orders/[id]`. That slider sends a stub pickup-ready webhook to the selected provider and starts dispatch. Courier dispatch waits for that ready signal.

A licensed kitchen can publish a paid planned meal at `/share`. The form collects a food photo, title, meal period, dietary tags, food price, kitchen fee, max portions, required ingredients, receipt scan or manual store and purchase date, allergen declaration, and the packaging and utensils checklist. Food price must be greater than $0. Kitchen fee may be $0, but a missing fee blocks publish. On publish the kitchen can choose how many minutes the meal stays open. The form defaults to `BROADCAST_WINDOW_MINUTES` in `src/lib/config/broadcast.ts`. `/share/[id]` shows remaining portions and time remaining to the owning kitchen. Exact address, pickup instructions, receipt files, and OCR text stay private. Manual receipt entry always works. Cloud OCR prefills store and date only when `OCR_API_URL` and `OCR_API_KEY` are set in `.env.local`.

```bash
npm test
npm run lint
npm run build
```

## Design snapshot

- Primary coral `#FF3008`, hover `#D92605`, tint `#FFF0ED`
- Canvas `#FFFFFF`, surfaces `#F7F7F7` and `#EFEFEF`, borders `#E7E7E7`
- Ink `#191919`, secondary text `#606060`
- Fresh `#00872F`, expiring `#C86D00`, urgent `#D91400`
- Pill controls, 12–16px cards, sticky location/search, mobile-first layout
