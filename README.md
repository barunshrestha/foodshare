# FoodShare

FoodShare is a Baltimore paid cook-to-order marketplace. A kitchen broadcasts a planned meal, nearby claimers pay, then the kitchen cooks the paid count after the window closes.

Slogan: **Home made fresh food right out of the oven.**

This repository now includes the Foundation scaffold: Next.js App Router, FoodShare design tokens, route shells, auth stub, Baltimore address fields, and the public kitchen brand vs private legal identity split.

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
npm run dev
```

The app boots at [http://localhost:3000](http://localhost:3000) without a live email provider. Auth.js magic link is planned; required secrets are listed in `.env.example` only.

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
