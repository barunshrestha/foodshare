---
name: foodshare-tailwind-styling
description: Style FoodShare with Tailwind CSS v4 in Next.js. Use when mapping DoorDash-inspired tokens into @theme, writing cn() and cva variants, applying mobile-first utilities, sticky chrome, 44px touch targets, pill and card radii, or WCAG AA contrast.
---

# FoodShare Tailwind styling

Use this skill when you style FoodShare with Tailwind CSS v4. Tokens come from `doordash-design-system`. Component anatomy and states come from `foodshare-component-patterns`. Do not invent a second palette, type scale, or radius set.

This repository currently styles with CSS custom properties in `src/styles/tokens.css` and CSS Modules. When a task adopts Tailwind, map those same values into `@theme`. Do not restyle screens unless the user asks.

Read this skill together with `doordash-design-system` and `foodshare-component-patterns`.

## Tailwind CSS v4 with Next.js

FoodShare uses the App Router. The global stylesheet is `src/app/globals.css` (the `app/globals.css` equivalent). Import that file once from `src/app/layout.tsx`.

Tailwind v4 is CSS-first. Do not add `tailwind.config.js`, `@tailwind base`, `@tailwind components`, `@tailwind utilities`, `autoprefixer`, or `postcss-import`.

Start the stylesheet with:

```css
@import "tailwindcss";
```

Pick one compiler integration:

| Bundler | Package | Config |
| --- | --- | --- |
| Turbopack (`next dev`, default) | `@tailwindcss/turbopack` | `turbopack.rules` in `next.config.ts` for `*.css` |
| PostCSS, webpack (`next dev --webpack`), or Rspack | `@tailwindcss/postcss` | `postcss.config.mjs` plugin `"@tailwindcss/postcss"` |

Turbopack loader:

```ts
const nextConfig = {
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
      },
    },
  },
};
```

PostCSS plugin:

```js
export default {
  plugins: {
    "@tailwindcss/postcss": {},
  },
};
```

Use one integration, not both. Keep `@import "tailwindcss";` as the first rule in `src/app/globals.css`, then the `@theme` block below.

## Theme tokens in `src/app/globals.css`

Copy the exact hex values and sizes from `doordash-design-system`. Reset Tailwind's default color namespace so utilities cannot fall back to `red-500` or `gray-600`. Keep `--spacing: 4px` so `min-h-11` and `min-w-11` stay 44px.

`--fs-*` names in the design system stay the source of truth. `@theme` names generate the utilities (`bg-primary`, `text-ink`, `rounded-card`, `shadow-sticky`).

```css
@import "tailwindcss";

@theme {
  --color-*: initial;
  --color-transparent: transparent;

  /* Brand */
  --color-primary: #FF3008;
  --color-primary-hover: #D92605;
  --color-primary-pressed: #B81F04;
  --color-primary-tint: #FFF0ED;
  --color-on-primary: #FFFFFF;

  /* Canvas and surfaces */
  --color-canvas: #FFFFFF;
  --color-surface: #F7F7F7;
  --color-surface-strong: #EFEFEF;
  --color-border: #E7E7E7;
  --color-border-strong: #D6D6D6;

  /* Ink */
  --color-ink: #191919;
  --color-ink-secondary: #606060;
  --color-ink-tertiary: #767676;
  --color-ink-inverse: #FFFFFF;

  /* Semantic status */
  --color-fresh: #00872F;
  --color-fresh-tint: #E8F6ED;
  --color-expiring: #C86D00;
  --color-expiring-tint: #FFF4E5;
  --color-urgent: #D91400;
  --color-urgent-tint: #FDECEA;
  --color-info: #0B6BCB;
  --color-info-tint: #EAF3FC;

  /* Overlay */
  --color-scrim: rgba(25, 25, 25, 0.48);
  --color-focus: #191919;

  /* Type */
  --font-sans: "TT Norms Pro", "Avenir Next", "Segoe UI", Inter, system-ui, -apple-system, sans-serif;
  --font-numeric: "TT Norms Pro", "Avenir Next", "Segoe UI", Inter, system-ui, -apple-system, sans-serif;

  --text-display: 32px;
  --text-display--line-height: 36px;
  --text-display--font-weight: 800;
  --text-display--letter-spacing: -0.03em;

  --text-title: 24px;
  --text-title--line-height: 28px;
  --text-title--font-weight: 800;
  --text-title--letter-spacing: -0.025em;

  --text-section: 20px;
  --text-section--line-height: 24px;
  --text-section--font-weight: 700;
  --text-section--letter-spacing: -0.02em;

  --text-card-title: 16px;
  --text-card-title--line-height: 20px;
  --text-card-title--font-weight: 700;
  --text-card-title--letter-spacing: -0.01em;

  --text-body: 16px;
  --text-body--line-height: 22px;
  --text-body--font-weight: 400;

  --text-body-strong: 16px;
  --text-body-strong--line-height: 22px;
  --text-body-strong--font-weight: 600;

  --text-meta: 13px;
  --text-meta--line-height: 16px;
  --text-meta--font-weight: 500;
  --text-meta--letter-spacing: 0.01em;

  --text-label: 12px;
  --text-label--line-height: 14px;
  --text-label--font-weight: 700;
  --text-label--letter-spacing: 0.04em;

  --text-caption: 12px;
  --text-caption--line-height: 16px;
  --text-caption--font-weight: 400;

  /* Spacing — 4px grid */
  --spacing: 4px;
  --spacing-gutter: 16px;
  --spacing-gutter-desktop: 24px;
  --container-content: 1200px;

  /* Radius */
  --radius-pill: 999px;
  --radius-card: 16px;
  --radius-card-compact: 12px;
  --radius-control: 12px;

  /* Elevation */
  --shadow-card: 0 1px 2px rgba(25, 25, 25, 0.06), 0 4px 12px rgba(25, 25, 25, 0.06);
  --shadow-sticky: 0 1px 0 #E7E7E7, 0 8px 16px rgba(25, 25, 25, 0.04);
  --shadow-sheet: 0 -8px 24px rgba(25, 25, 25, 0.12);
  --shadow-cta: 0 8px 20px rgba(255, 48, 8, 0.24);

  /* Motion */
  --ease-fs: cubic-bezier(0.2, 0.8, 0.2, 1);
}

@theme inline {
  --font-sans: var(--font-inter), "TT Norms Pro", "Avenir Next", "Segoe UI", Inter, system-ui, -apple-system, sans-serif;
}
```

`--font-inter` is the Next.js font variable already set on `<html>` in `src/app/layout.tsx`. Prefer a licensed geometric face already in the project when one exists.

Sheet radius is `16px 16px 0 0` (`--fs-radius-sheet`). Apply it as `rounded-t-card`, not as a single `--radius-*` token.

If `--fs-*` variables must remain for CSS Modules, alias them to the `@theme` values. Do not keep two different hex values for the same role.

### Token to utility map

| Design token | Tailwind utility |
| --- | --- |
| `--fs-color-primary` | `bg-primary`, `text-primary`, `border-primary` |
| `--fs-color-primary-hover` / `--fs-color-primary-pressed` | `hover:bg-primary-hover`, `active:bg-primary-pressed` |
| `--fs-color-primary-tint` | `bg-primary-tint` |
| `--fs-color-on-primary` | `text-on-primary` |
| `--fs-color-canvas` | `bg-canvas` |
| `--fs-color-surface` / `--fs-color-surface-strong` | `bg-surface`, `bg-surface-strong` |
| `--fs-color-border` / `--fs-color-border-strong` | `border-border`, `border-border-strong` |
| `--fs-color-ink` / secondary / tertiary / inverse | `text-ink`, `text-ink-secondary`, `text-ink-tertiary`, `text-ink-inverse` |
| `--fs-color-fresh` and tint | `text-fresh`, `bg-fresh-tint` |
| `--fs-color-expiring` and tint | `text-expiring`, `bg-expiring-tint` |
| `--fs-color-urgent` and tint | `text-urgent`, `bg-urgent-tint` |
| `--fs-color-info` and tint | `text-info`, `bg-info-tint` |
| `--fs-color-scrim` | `bg-scrim` |
| `--fs-text-display` … `--fs-text-caption` | `text-display`, `text-title`, `text-section`, `text-card-title`, `text-body`, `text-body-strong`, `text-meta`, `text-label`, `text-caption` |
| `--fs-space-1` … `--fs-space-10` | `p-1` (4px) through `p-10` (40px) on the 4px grid |
| Mobile / desktop gutter | `px-4` (16px), `md:px-6` (24px) |
| Content max 1200px | `max-w-content` |
| `--fs-radius-pill` | `rounded-pill` |
| `--fs-radius-card` | `rounded-card` |
| `--fs-radius-card-compact` / `--fs-radius-control` | `rounded-card-compact`, `rounded-control` |
| `--fs-shadow-card` / sticky / sheet / CTA | `shadow-card`, `shadow-sticky`, `shadow-sheet`, `shadow-cta` |

Never hardcode one-off hex values in feature components. Never use primary coral as body text on white.

Enable tabular numerals on distances, pickup times, portion counts, ratings, and countdowns:

```tsx
<span className="fs-numeric text-meta text-ink-secondary">0.4 mi</span>
```

Keep the existing `.fs-numeric` rule, or add `tabular-nums` when that class is not present.

## `cn()` helper

Merge conditional classes with `clsx` and resolve Tailwind conflicts with `tailwind-merge`. Put the helper at `src/lib/cn.ts` (or `lib/cn.ts` if the app is not under `src/`).

```ts
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
```

Use `cn()` on every component that accepts `className` or toggles state classes. Pass complete class strings into `cn()`. Do not concatenate fragments inside the helper.

## `cva` variants

Use `class-variance-authority` for reusable component variants. Align names and anatomy with `foodshare-component-patterns`.

```ts
import { cva, type VariantProps } from "class-variance-authority";

export const buttonVariants = cva(
  "inline-flex items-center justify-center rounded-pill min-h-12 min-w-11 px-5 text-body-strong transition-colors duration-[120ms] ease-fs focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:bg-surface-strong disabled:text-ink-tertiary",
  {
    variants: {
      variant: {
        primary:
          "bg-primary text-on-primary hover:bg-primary-hover active:bg-primary-pressed shadow-cta",
        secondary:
          "bg-canvas text-ink border border-ink hover:bg-surface active:bg-surface-strong",
        tertiary: "bg-transparent text-ink hover:bg-surface min-h-11",
        destructive:
          "bg-urgent text-ink-inverse hover:bg-urgent active:bg-urgent",
      },
    },
    defaultVariants: {
      variant: "primary",
    },
  },
);

export type ButtonVariants = VariantProps<typeof buttonVariants>;
```

Primary buttons are coral fill, white label, pill, 48px (`min-h-12`). Secondary buttons are white fill, ink border, pill, 48px. Preferred primary height is 48px; the 44px floor still applies to every control.

Every interactive variant must cover default, hover, focus, pressed, disabled, and loading when those states apply. Loading keeps width, shows a spinner, and blocks repeat taps.

## Static class lookup maps

Tailwind scans source files as plain text. It cannot see `bg-${status}` or `"text-" + tone`. Write complete class names in a lookup map.

```ts
export const statusBadgeClass = {
  fresh: "bg-fresh-tint text-fresh",
  expiring: "bg-expiring-tint text-expiring",
  urgent: "bg-urgent-tint text-urgent",
  reserved: "bg-info-tint text-info",
  ready: "bg-primary-tint text-primary",
  complete: "bg-fresh-tint text-fresh",
  neutral: "bg-surface text-ink-secondary",
} as const;

export const statusBadgeLabel = {
  fresh: "Fresh",
  expiring: "2h left",
  urgent: "Pickup soon",
  reserved: "Reserved",
  ready: "Ready for Pickup",
  complete: "Picked Up",
  neutral: "Claimed",
} as const;
```

```tsx
<span
  className={cn(
    "inline-flex items-center rounded-pill px-2 py-1 text-label",
    statusBadgeClass[status],
  )}
>
  {statusBadgeLabel[status]}
</span>
```

Always include the text label. Color alone is not a status. Match badge copy and pairings to the status table in `foodshare-component-patterns`.

Do not build class names from props, route params, or CMS strings.

## Mobile-first responsive rules

Build the phone layout first with unprefixed utilities, then enhance. Follow the breakpoint table in `foodshare-component-patterns`:

| Name | Min width | Tailwind | Layout |
| --- | --- | --- | --- |
| phone | 0 | unprefixed | Single column, 16px gutter, bottom sheets, sticky bottom CTA |
| `md` | 768px | `md:` | Two-column feed, 24px gutter, map beside a list |
| `lg` | 1024px | `lg:` | 3-column card grid, detail as right drawer, max content 1200px |
| `xl` | 1280px | `xl:` | 3–4 column grid, persistent map optional |

Tailwind's default `sm:` starts at 640px. FoodShare's phone layout is the unprefixed base, not `sm:`. Use `md:`, `lg:`, and `xl:` for the enhancements above.

```tsx
<main className="mx-auto w-full max-w-content px-4 md:px-6">
  <ul className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
    {cards}
  </ul>
</main>
```

Do not hide primary actions behind hover-only desktop patterns. Every hover action must also work on tap.

Claim UI is a bottom sheet below `md` and a right drawer at `md` and up. The listing grid is 1 column on the phone, 2 at `md`, 3 at `lg`.

## Touch targets

Minimum touch target is 44×44px. Use `min-h-11 min-w-11` on every tappable control, including icon-only buttons whose glyph is 20–24px.

- Primary and secondary buttons: `min-h-12` (48px) plus `min-w-11`.
- Location, search, and map/list toggle: `min-h-11`.
- Filter chips: visual height 36px (`h-9`) with a 44px hit area (`min-h-11`).
- Carousel chevrons: `min-h-11 min-w-11`.
- Portion stepper minus / plus: `min-h-11 min-w-11`.
- Sticky CTA bar: at least 72px including padding. Reserve that space so the last card is never hidden.

Focus ring is 2px `--fs-color-focus` (`#191919`) with 2px offset: `focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus`. Never remove focus styles.

## Sticky navigation chrome

The location + search bar is sticky at the top. Match `foodshare-component-patterns`:

```tsx
<header className="sticky top-0 z-40 bg-canvas shadow-sticky">
  <div className="mx-auto flex h-16 max-w-content items-center gap-2 px-4 md:h-[72px] md:px-6">
    {/* location pill, search pill, List | Map toggle */}
  </div>
</header>
```

- `sticky top-0 z-40`, canvas background.
- Height 64px on the phone (`h-16`), 72px from `md`.
- After scroll, keep `shadow-sticky`.
- Location button: `rounded-pill min-h-11`.
- Search: `rounded-pill h-11 bg-surface border border-border`. Focus uses ink border plus the focus ring.
- Map/List toggle: segmented pill, `h-11`. Prefer ink fill for the selected segment so coral stays reserved for claim/share.
- On the phone, the toggle may sit on the row below search if three 44px controls cannot fit.

Primary claim / publish actions on the phone sit in a sticky bottom bar: `sticky bottom-0` or `fixed bottom-0`, canvas background, top border `border-border`, safe-area padding (`pb-[env(safe-area-inset-bottom)]`). Content must pad for that bar.

The top bar stays usable at 320px width. Skeletons replace cards, never the sticky top bar.

## Pill and card radii

| Control | Radius utility | Token |
| --- | --- | --- |
| Buttons, chips, search field, badges | `rounded-pill` | `--fs-radius-pill` 999px |
| Listing cards, promo tiles | `rounded-card` | `--fs-radius-card` 16px |
| Nested media, map preview, input groups | `rounded-card-compact` | `--fs-radius-card-compact` 12px |
| Text inputs, steppers | `rounded-control` | `--fs-radius-control` 12px |
| Mobile bottom sheet | `rounded-t-card` | `--fs-radius-sheet` 16px 16px 0 0 |

Listing cards: `rounded-card border border-border shadow-card bg-canvas`. Photo: `rounded-t-card aspect-video object-cover`. Body padding `px-3 pt-3 pb-4`. Title `text-card-title text-ink line-clamp-2`. Meta `text-meta text-ink-secondary fs-numeric`.

Elevation stays subtle. Cards use a hairline border plus `shadow-card`. Do not stack heavy drop shadows. Do not use default Tailwind `shadow-lg` or `rounded-xl` in place of FoodShare tokens.

## WCAG AA contrast

Meet WCAG 2.2 AA. Use the same pairings as `doordash-design-system`:

- Body text and metadata on canvas or surface: at least 4.5:1.
- Large text (18px+ bold or 24px+ regular) and UI icons: at least 3:1.
- `text-ink` (`#191919`) on `bg-canvas` (`#FFFFFF`) and `bg-surface` (`#F7F7F7`) passes.
- `text-ink-secondary` (`#606060`) on white passes for 13px+ metadata (`text-meta`). Do not use it below 12px.
- `text-on-primary` on `bg-primary` (`#FF3008`) is the default CTA pairing. Verify large-button labels at 16px/700 (`text-body-strong`).
- `text-fresh` (`#00872F`), `text-expiring` (`#C86D00`), and `text-urgent` (`#D91400`) are for text and icons on white or their tint backgrounds. Do not place white text on amber (`bg-expiring`).
- Status must never be color-only. Pair color with a label (`Fresh`, `2h left`, `Expired`) and, when useful, an icon.
- Placeholder photography uses `bg-surface-strong`, not low-contrast gray text on gray.
- Disabled controls use `bg-surface-strong` and `text-ink-tertiary`, and keep a readable label.

Honor `prefers-reduced-motion: reduce` with `motion-reduce:transition-none` and by removing non-essential translation. Opacity fades may remain. Hover/press duration is 120ms, chip selection 200ms, sheets 280ms, easing `ease-fs`.

## Component styling checklist

Align each control with `foodshare-component-patterns` while applying these utilities:

1. Top bar is sticky, `z-40`, and usable at 320px width.
2. Listing cards keep 16:9 media, `rounded-card`, and the required meta rows.
3. Skeletons match final layout: `bg-surface-strong` media, two text bars, feed `aria-busy="true"`.
4. Claim UI is a sheet on the phone (`rounded-t-card shadow-sheet`) and a drawer from `md`.
5. Badges are pills with text labels from the static status map.
6. Filter chips are pills with a 44px hit area; selected chips use `bg-primary-tint border-primary text-ink`.
7. Empty and error states exist for feed, search, map, and reservations, with one primary action.
8. Forms use 48px inputs, `rounded-control`, 16px text, and inline `text-urgent` errors.
9. Breakpoints follow the table above.
10. Colors, type, space, radius, and shadow come from `@theme` tokens mapped from `doordash-design-system`.

## Implementation checklist

Before shipping Tailwind-styled FoodShare UI:

1. `src/app/globals.css` starts with `@import "tailwindcss";` and the FoodShare `@theme` block.
2. Next.js compiles CSS with `@tailwindcss/postcss` or `@tailwindcss/turbopack`.
3. Components use `cn()` and, for variants, `cva`.
4. Class names are complete strings or static lookup maps.
5. Layout is mobile-first; `md:` / `lg:` / `xl:` match FoodShare breakpoints.
6. Touch targets use `min-h-11 min-w-11`.
7. Sticky header and sticky CTA do not cover content.
8. Buttons and chips are `rounded-pill`; cards are `rounded-card`.
9. Contrast meets WCAG AA for text, icons, and controls.
10. Status uses color plus text.

## Related skills

- `doordash-design-system` for the exact palette, type, spacing, radii, elevation, and contrast rules
- `foodshare-component-patterns` for top bar, cards, chips, sheets, badges, and breakpoints
- `foodshare-marketplace-ux` for discovery, claim, and share flows
- `foodshare-implementation-plan` for phased delivery
