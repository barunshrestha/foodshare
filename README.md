# FoodShare

FoodShare is a neighborhood food-sharing app. Neighbors list surplus food, and people nearby reserve a pickup window. The product borrows DoorDash's marketplace polish: location-first discovery, scannable photo cards, short claim flows, and clear status. It is built for sharing, freshness, allergens, and trust.

This repository currently holds the project skills used to plan and build the app. The application itself is not implemented yet.

## Cursor skills

Project skills live in `.cursor/skills/`. Cursor agents should read the relevant skill before planning or building UI.

| Skill | Path | Use it for |
| --- | --- | --- |
| Design system | [`.cursor/skills/doordash-design-system/SKILL.md`](.cursor/skills/doordash-design-system/SKILL.md) | Color, type, spacing, radius, elevation, sticky chrome, touch targets, and WCAG AA contrast |
| Marketplace UX | [`.cursor/skills/foodshare-marketplace-ux/SKILL.md`](.cursor/skills/foodshare-marketplace-ux/SKILL.md) | Discovery home, listing cards, map/list browse, detail, claim/reserve, pickup stepper, and the 60-second share flow |
| Component patterns | [`.cursor/skills/foodshare-component-patterns/SKILL.md`](.cursor/skills/foodshare-component-patterns/SKILL.md) | Top bar, carousels, cards, skeletons, claim sheet, badges, chips, empty/error states, and breakpoints |
| Implementation plan | [`.cursor/skills/foodshare-implementation-plan/SKILL.md`](.cursor/skills/foodshare-implementation-plan/SKILL.md) | Phased plan covering journeys, stack, data model, geo/filtering, safety guardrails, MVP vs Phase 2, and tests |

## How to use these skills next

1. Ask Cursor to draft the FoodShare implementation plan. The agent should follow `foodshare-implementation-plan` and read the other three skills first.
2. Review MVP scope, data invariants, allergen rules, and the testing checklist before any app code is written.
3. Build in the plan's phase order. UI work should apply `doordash-design-system` and `foodshare-component-patterns`. Flows should follow `foodshare-marketplace-ux`.
4. Keep secrets such as geocoding keys in environment variables, never in source.

A useful first prompt:

> Read the FoodShare skills in `.cursor/skills/` and write a phased implementation plan for the MVP. Do not build the app yet.

## Design snapshot

- Primary coral `#FF3008`, hover `#D92605`, tint `#FFF0ED`
- Canvas `#FFFFFF`, surfaces `#F7F7F7` and `#EFEFEF`, borders `#E7E7E7`
- Ink `#191919`, secondary text `#606060`
- Fresh `#00872F`, expiring `#C86D00`, urgent `#D91400`
- Pill controls, 12–16px cards, sticky location/search, mobile-first layout
