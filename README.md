# FoodShare

FoodShare is a Baltimore paid cook-to-order marketplace. A kitchen broadcasts a planned meal, nearby claimers pay, then the kitchen cooks the paid count after the window closes.

Slogan: **Home made fresh food right out of the oven.**

This repository now includes the Foundation scaffold: Next.js App Router, FoodShare design tokens, route shells, Auth.js magic-link sign-in, Baltimore address fields, and the public kitchen brand vs private legal identity split.

## Cursor skills

Project skills live in `.cursor/skills/`. Cursor agents should read the relevant skill before planning or building UI.

| Skill | Path | Use it for |
| --- | --- | --- |
| Design system | [`.cursor/skills/doordash-design-system/SKILL.md`](.cursor/skills/doordash-design-system/SKILL.md) | Color, type, spacing, radius, elevation, sticky chrome, touch targets, and WCAG AA contrast |
| Marketplace UX | [`.cursor/skills/foodshare-marketplace-ux/SKILL.md`](.cursor/skills/foodshare-marketplace-ux/SKILL.md) | Discovery home, listing cards, map/list browse, detail, claim/reserve, pickup stepper, and the 60-second share flow |
| Component patterns | [`.cursor/skills/foodshare-component-patterns/SKILL.md`](.cursor/skills/foodshare-component-patterns/SKILL.md) | Top bar, carousels, cards, skeletons, claim sheet, badges, chips, empty/error states, and breakpoints |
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

Create the local SQLite database, then start the app:

```bash
npx prisma db push
npm run dev
```

The app can boot without a live email provider, but Sign in stays blocked until `AUTH_SECRET`, `DATABASE_URL`, and the SMTP fields are filled in `.env.local`. Do not put real secrets in `.env.example`. `AUTH_EMAIL_FROM` must be an address that SMTP account is allowed to send as. Gmail SMTP usually needs the full Gmail address as `EMAIL_SERVER_USER` and a Google App Password.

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
