---
name: doordash-design-system
description: Apply FoodShare's DoorDash-inspired visual design language and tokens. Use when choosing colors, type, spacing, radii, elevation, sticky chrome, touch targets, or WCAG AA contrast for any FoodShare UI.
---

# FoodShare design system

Use this skill whenever you design, implement, or review FoodShare UI. FoodShare borrows DoorDash's marketplace polish: high-contrast coral actions, a bright white canvas, dense but scannable cards, pill controls, and sticky location/search chrome. Adapt those patterns to neighborhood food sharing. Do not copy DoorDash trademarks, logos, or proprietary assets.

Read this skill together with `foodshare-marketplace-ux` and `foodshare-component-patterns` when building screens. Tokens live here; flows and component anatomy live in those skills.

## Product tone

FoodShare should feel fast, local, and trustworthy.

- Primary actions are obvious, coral, and few.
- Photography carries the listing; chrome stays quiet.
- Freshness, allergens, pickup windows, and distance are always visible before a claim.
- Safety and trust cues sit next to the food, never buried in a footer.

## Color tokens

Define these as CSS custom properties (or the equivalent theme object) and reference the token names in components. Do not hardcode one-off hex values in feature code.

```css
:root {
  /* Brand */
  --fs-color-primary: #FF3008;
  --fs-color-primary-hover: #D92605;
  --fs-color-primary-pressed: #B81F04;
  --fs-color-primary-tint: #FFF0ED;
  --fs-color-on-primary: #FFFFFF;

  /* Canvas and surfaces */
  --fs-color-canvas: #FFFFFF;
  --fs-color-surface: #F7F7F7;
  --fs-color-surface-strong: #EFEFEF;
  --fs-color-border: #E7E7E7;
  --fs-color-border-strong: #D6D6D6;

  /* Ink */
  --fs-color-ink: #191919;
  --fs-color-ink-secondary: #606060;
  --fs-color-ink-tertiary: #767676;
  --fs-color-ink-inverse: #FFFFFF;

  /* Semantic status */
  --fs-color-fresh: #00872F;
  --fs-color-fresh-tint: #E8F6ED;
  --fs-color-expiring: #C86D00;
  --fs-color-expiring-tint: #FFF4E5;
  --fs-color-urgent: #D91400;
  --fs-color-urgent-tint: #FDECEA;
  --fs-color-info: #0B6BCB;
  --fs-color-info-tint: #EAF3FC;

  /* Overlay */
  --fs-color-scrim: rgba(25, 25, 25, 0.48);
  --fs-color-focus: #191919;
}
```

### Usage rules

| Role | Token | Use |
| --- | --- | --- |
| Primary CTA, selected chip, active tab, claim button | `--fs-color-primary` | One dominant action per view |
| Primary hover / pressed | `--fs-color-primary-hover` / `--fs-color-primary-pressed` | Pointer and active states |
| Soft selected background, promo wash | `--fs-color-primary-tint` | Chips, banners, selected rows |
| Page background | `--fs-color-canvas` | App shell, sheets, cards |
| Grouped sections, skeleton base, map chrome | `--fs-color-surface` | Secondary panels |
| Pressed row, image placeholder | `--fs-color-surface-strong` | Nested surfaces |
| Hairline dividers, card outlines | `--fs-color-border` | Default 1px borders |
| Titles, prices-as-portions, primary labels | `--fs-color-ink` | Body and headings |
| Distance, ETA, helper copy | `--fs-color-ink-secondary` | Metadata |
| Available / fresh / picked up | `--fs-color-fresh` | Positive status |
| Closing soon / expiring | `--fs-color-expiring` | Time pressure |
| Expired, failed, destructive | `--fs-color-urgent` | Errors and blocked claims |

Never use primary coral as body text on white. Coral is for fills, icons, and large labels that meet contrast rules below.

## Typography

Use a clean geometric sans-serif stack. Prefer a licensed or open geometric face already in the project; otherwise use this stack:

```css
:root {
  --fs-font-sans: "TT Norms Pro", "Avenir Next", "Segoe UI", Inter, system-ui, -apple-system, sans-serif;
  --fs-font-numeric: var(--fs-font-sans);
}
```

Enable tabular numerals wherever quantities change or must align:

```css
.fs-numeric {
  font-variant-numeric: tabular-nums;
  font-feature-settings: "tnum" 1;
}
```

Apply `.fs-numeric` to distances (`0.4 mi`), pickup times (`5:30–6:00 PM`), portion counts (`3 left`), ratings (`4.9`), and countdown labels.

### Type scale

| Token | Size / line | Weight | Tracking | Use |
| --- | --- | --- | --- | --- |
| `--fs-text-display` | 32 / 36 | 800 | -0.03em | Home hero, empty-state titles |
| `--fs-text-title` | 24 / 28 | 800 | -0.025em | Screen titles, sheet titles |
| `--fs-text-section` | 20 / 24 | 700 | -0.02em | "Nearby now", "Pickup today" |
| `--fs-text-card-title` | 16 / 20 | 700 | -0.01em | Listing name |
| `--fs-text-body` | 16 / 22 | 400 | 0 | Descriptions, instructions |
| `--fs-text-body-strong` | 16 / 22 | 600 | 0 | Emphasized body |
| `--fs-text-meta` | 13 / 16 | 500 | 0.01em | Distance, ETA, neighborhood |
| `--fs-text-label` | 12 / 14 | 700 | 0.04em | Badges, uppercase chips if used |
| `--fs-text-caption` | 12 / 16 | 400 | 0 | Legal, photo credits, timestamps |

Headings are bold and tight-tracked. Metadata labels stay compact and never compete with the listing title. Do not use more than two weights in a single card.

### Example heading

```html
<h2 class="fs-section-title">Nearby now</h2>
<p class="fs-meta fs-numeric">12 shares · 0.8 mi</p>
```

```css
.fs-section-title {
  font-family: var(--fs-font-sans);
  font-size: 20px;
  line-height: 24px;
  font-weight: 700;
  letter-spacing: -0.02em;
  color: var(--fs-color-ink);
}
```

## Spacing

Use a 4px base grid. Prefer these steps:

| Token | Value | Use |
| --- | --- | --- |
| `--fs-space-1` | 4px | Icon-to-label gap |
| `--fs-space-2` | 8px | Chip padding-y, stacked meta |
| `--fs-space-3` | 12px | Card inner gap, list row gap |
| `--fs-space-4` | 16px | Screen gutter on mobile, card padding |
| `--fs-space-5` | 20px | Section gap |
| `--fs-space-6` | 24px | Sheet padding, desktop gutter |
| `--fs-space-8` | 32px | Major section break |
| `--fs-space-10` | 40px | Empty-state vertical rhythm |

Mobile page gutter is 16px. Desktop content max width is 1200px, centered, with 24px gutters.

## Radius, elevation, and chrome

| Token | Value | Use |
| --- | --- | --- |
| `--fs-radius-pill` | 999px | Buttons, chips, search field, badges |
| `--fs-radius-card` | 16px | Listing cards, promo tiles |
| `--fs-radius-card-compact` | 12px | Nested media, map preview, input groups |
| `--fs-radius-sheet` | 16px 16px 0 0 | Mobile bottom sheet |
| `--fs-radius-control` | 12px | Text inputs, steppers |

```css
:root {
  --fs-shadow-card: 0 1px 2px rgba(25, 25, 25, 0.06), 0 4px 12px rgba(25, 25, 25, 0.06);
  --fs-shadow-sticky: 0 1px 0 var(--fs-color-border), 0 8px 16px rgba(25, 25, 25, 0.04);
  --fs-shadow-sheet: 0 -8px 24px rgba(25, 25, 25, 0.12);
  --fs-shadow-cta: 0 8px 20px rgba(255, 48, 8, 0.24);
}
```

Elevation stays subtle. Cards use a hairline border plus `--fs-shadow-card`. Do not stack heavy drop shadows.

### Sticky headers and CTAs

- The location + search bar is sticky at the top, `z-index: 40`, canvas background, `--fs-shadow-sticky` after scroll.
- Primary claim / publish actions on mobile sit in a sticky bottom bar, safe-area padded, canvas background, top border `--fs-color-border`.
- Sticky CTA height is at least 72px including padding. Content must reserve that space so the last card is never hidden.

## Touch targets and interaction

- Minimum touch target: 44×44px. Preferred primary button height: 48px.
- Icon-only controls still occupy 44×44px even if the glyph is 20–24px.
- Chip height: 36px visual, 44px hit area via padding or invisible expansion.
- Focus ring: 2px `--fs-color-focus` with 2px offset. Never remove focus styles.
- Hover is additive; every hover action must also work on tap.
- Disabled controls use `--fs-color-surface-strong` fill and `--fs-color-ink-tertiary` text, and keep a readable label.

## WCAG AA contrast

Meet WCAG 2.2 AA:

- Body text and metadata on canvas or surface: at least 4.5:1.
- Large text (18px+ bold or 24px+ regular) and UI icons: at least 3:1.
- `--fs-color-ink` `#191919` on `#FFFFFF` and `#F7F7F7` passes.
- `--fs-color-ink-secondary` `#606060` on `#FFFFFF` passes for 13px+ metadata. Do not use it below 12px.
- White text on `--fs-color-primary` `#FF3008` is the default CTA pairing. Verify large-button labels at 16px/700.
- `--fs-color-fresh` `#00872F`, `--fs-color-expiring` `#C86D00`, and `--fs-color-urgent` `#D91400` are for text/icons on white or their tint backgrounds. Do not place white text on amber.
- Status must never be color-only. Pair color with a label (`Fresh`, `2h left`, `Expired`) and, when useful, an icon.
- Placeholder photography uses `--fs-color-surface-strong`, not low-contrast gray text on gray.

## Motion

- Duration: 120ms for hover/press, 200ms for chip selection, 280ms for sheets.
- Easing: `cubic-bezier(0.2, 0.8, 0.2, 1)`.
- Honor `prefers-reduced-motion: reduce` by removing non-essential translation. Opacity fades may remain.

## Implementation checklist

Before shipping a FoodShare screen:

1. All colors, type, space, radius, and shadow come from tokens.
2. One primary coral CTA is visible without scrolling on claim and publish screens.
3. Distances, times, and portion counts use tabular numerals.
4. Cards use 12–16px radius; buttons and chips are pills.
5. Sticky header and sticky CTA do not cover content.
6. Touch targets are at least 44px.
7. Status uses color plus text.
8. Contrast meets WCAG AA for text, icons, and controls.

## Related skills

- `foodshare-marketplace-ux` for discovery, claim, and share flows
- `foodshare-component-patterns` for component anatomy and states
- `foodshare-implementation-plan` for phased delivery
