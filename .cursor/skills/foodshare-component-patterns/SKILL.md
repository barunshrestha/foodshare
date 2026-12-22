---
name: foodshare-component-patterns
description: Implement FoodShare's reusable UI components with DoorDash-level polish. Use when building the sticky location and search bar, category carousels, listing cards, skeletons, claim drawer or bottom sheet, status badges, filter chips, empty and error states, or responsive layout.
---

# FoodShare component patterns

Use this skill when implementing frontend components for FoodShare. Components should feel like a polished local marketplace: sticky discovery chrome, horizontal carousels, photographic cards, and a short claim sheet. Follow tokens in `doordash-design-system` and flows in `foodshare-marketplace-ux`.

Every interactive component must define default, hover, focus, pressed, disabled, loading, empty, and error behavior when those states apply.

## Layout breakpoints

Mobile-first. Build the phone layout first, then enhance.

| Name | Min width | Layout |
| --- | --- | --- |
| `sm` | 0 | Single column, 16px gutter, bottom sheets, sticky bottom CTA |
| `md` | 768px | Two-column feed, 24px gutter, map can sit beside a list |
| `lg` | 1024px | 3-column card grid, detail as right drawer, max content 1200px |
| `xl` | 1280px | 3–4 column grid, persistent map optional |

```css
.fs-page {
  width: min(100% - 32px, 1200px);
  margin-inline: auto;
}

@media (min-width: 768px) {
  .fs-page {
    width: min(100% - 48px, 1200px);
  }
}
```

Do not hide primary actions behind hover-only desktop patterns.

## Sticky location + search top bar

Anatomy:

```
[ 📍 Mission, SF ▾ ] [ 🔍 Search dishes, bakeries, produce     ] [ List | Map ]
```

Specs:

- Sticky `top: 0`, `z-index: 40`, background `--fs-color-canvas`.
- Height: 64px mobile, 72px desktop. After scroll, add `--fs-shadow-sticky`.
- Location button: pill, min height 44px, truncated neighborhood label, chevron.
- Search: pill field, height 44px, surface fill `--fs-color-surface`, 1px `--fs-color-border`. Focus uses ink border plus focus ring.
- Map/List toggle: segmented pill, 44px tall. Selected segment uses ink fill and inverse text, or coral if it is the only accent in the bar. Prefer ink for the toggle so coral stays reserved for claim/share.
- On mobile, the toggle may sit on the row below the search field if the three controls cannot fit at 44px targets.

States:

- **Loading location**: label `Locating…`, search disabled.
- **Permission denied**: label `Set location`, tapping opens the address/ZIP selector.
- **Error**: keep the last known neighborhood and show a compact inline retry.

Example:

```tsx
<header className="fs-topbar">
  <button className="fs-location" type="button">Mission, SF</button>
  <label className="fs-search">
    <span className="sr-only">Search nearby shares</span>
    <input placeholder="Search dishes, bakeries, produce" />
  </label>
  <div className="fs-view-toggle" role="tablist" aria-label="Browse mode">
    <button role="tab" aria-selected="true">List</button>
    <button role="tab" aria-selected="false">Map</button>
  </div>
</header>
```

## Horizontal category and deal carousels

Use for the category icon strip and for feed rows such as `Pickup now`.

Specs:

- Overflow-x auto, scroll-snap on cards, hidden scrollbar with accessible keyboard scrolling.
- Category item: 72px wide, 24px icon, 12px label, selected label in coral.
- Deal / listing peek: next card visible by 24–32px.
- Gap: 12px. Horizontal padding matches page gutter.
- Desktop: show chevron buttons when overflow exists. Chevrons are 44px.

```css
.fs-carousel {
  display: flex;
  gap: 12px;
  overflow-x: auto;
  scroll-snap-type: x mandatory;
  padding-inline: 16px;
  scrollbar-width: none;
}
.fs-carousel > * {
  scroll-snap-align: start;
  flex: 0 0 auto;
}
```

Empty carousel: do not render a blank strip. Collapse the section or show a one-line empty message.

## Filter chip bar

- Horizontal scroller under categories.
- Chip: pill, height 36px visual / 44px hit area, 12px horizontal padding, 13px/500 label.
- Unselected: canvas fill, `--fs-color-border` border, ink text.
- Selected: `--fs-color-primary-tint` fill, `--fs-color-primary` border, ink text, optional check icon.
- `Clear` appears after any filter is active.
- Announce selected count to assistive tech: `3 filters applied`.

## Listing card anatomy

```
┌─────────────────────────────────┐
│ 16:9 photo          [Fresh badge]│
│                                 │
├─────────────────────────────────┤
│ Sourdough loaf + 4 rolls        │
│ 0.4 mi · 8 min                  │
│ 3 portions left                 │
│ (avatar) Maya · 4.9 · Verified  │
│ [Vegan] [Nut-free]              │
└─────────────────────────────────┘
```

Specs:

- Card radius `--fs-radius-card` (16px), border `--fs-color-border`, shadow `--fs-shadow-card`.
- Photo radius 16px 16px 0 0, object-fit cover, 16:9.
- Badge inset 8px from top-left of the photo.
- Body padding 12px 12px 16px.
- Title: `--fs-text-card-title`, max 2 lines, ellipsis.
- Meta and portions: `--fs-text-meta`, tabular numerals, secondary ink.
- Entire card is one link or button. Nested controls are not allowed on the card.
- Grid: 1 column mobile, 2 at `md`, 3 at `lg`.

### Skeleton loading

Show 4–6 skeleton cards in the same grid as real cards. Do not replace the sticky top bar with a full-page spinner.

Skeleton card:

- 16:9 block in `--fs-color-surface-strong`
- two text bars at 70% and 40% width
- shimmer optional; disable shimmer under `prefers-reduced-motion`

```html
<article class="fs-card fs-card--skeleton" aria-hidden="true">
  <div class="fs-skel fs-skel--media"></div>
  <div class="fs-skel fs-skel--title"></div>
  <div class="fs-skel fs-skel--meta"></div>
</article>
```

The feed container uses `aria-busy="true"` while loading.

## Status badges

Pill badges, 12px/700 label, 4px 8px padding.

| Status | Label example | Background | Text |
| --- | --- | --- | --- |
| Fresh / available | `Fresh` | `--fs-color-fresh-tint` | `--fs-color-fresh` |
| Expiring soon | `2h left` | `--fs-color-expiring-tint` | `--fs-color-expiring` |
| Urgent | `Pickup soon` | `--fs-color-urgent-tint` | `--fs-color-urgent` |
| Reserved | `Reserved` | `--fs-color-info-tint` | `--fs-color-info` |
| Ready | `Ready for Pickup` | `--fs-color-primary-tint` | `--fs-color-primary` |
| Complete | `Picked Up` | `--fs-color-fresh-tint` | `--fs-color-fresh` |
| Neutral | `Claimed` | `--fs-color-surface` | `--fs-color-ink-secondary` |

Always include the text label. Color alone is not a status.

## Claim drawer and mobile bottom sheet

Use a bottom sheet below `md`, and a right drawer at `md` and up.

Shared anatomy:

1. Grabber on mobile, close button on both
2. Hero photo
3. Title, badge, distance, portions
4. Sharer trust row
5. Allergen block
6. Ingredients and storage notes
7. Pickup slot selector
8. Sticky footer CTA

Specs:

- Sheet radius `--fs-radius-sheet`, shadow `--fs-shadow-sheet`, scrim `--fs-color-scrim`.
- Max height 92vh. Body scrolls; footer stays put.
- Footer CTA: full-width pill, 48px, primary coral, label `Reserve 1 portion`.
- Slot selector: horizontal pills or a vertical list of 15/30-minute slots. Selected slot uses coral outline.
- Focus trap while open. Escape and scrim tap close, unless a reservation request is in flight.
- Restore focus to the listing card on close.

States:

- **Loading**: skeleton sheet, CTA disabled.
- **Error**: inline message plus `Try again`. Keep the sheet open.
- **Slot conflict**: return to slot list, highlight the failed slot as unavailable.
- **Success**: replace body with confirmation and the pickup stepper.

## Pickup status stepper

Horizontal on desktop, vertical on small sheets if needed.

```
(●) Reserved ——— (○) Ready for Pickup ——— (○) Picked Up
```

- Completed step: fresh green
- Current step: coral
- Upcoming step: border gray
- Current step label is bold
- Role action sits under the stepper, not inside a step dot

## Empty and error states

Every feed, search, map, reservation list, and sharer dashboard needs these.

**Empty**

- Illustration or simple icon, title, one-sentence explanation, one primary action.
- Discovery empty: `No shares nearby` + `Widen distance` or `Share food`.
- Reservations empty: `No pickups yet` + `Find food`.

**Error**

- Title `Couldn't load nearby shares`
- Short cause if known (`Check your connection`)
- Primary `Try again`
- Do not wipe filters on retry

**Offline / location error**

- Keep cached last results if available, with a banner `Showing last results`.

## Buttons

| Type | Style | Use |
| --- | --- | --- |
| Primary | Coral fill, white label, pill, 48px | Reserve, Share food, Confirm pickup |
| Secondary | White fill, ink border, pill, 48px | Cancel, See details |
| Tertiary | Text button, ink or coral | Clear filters, Edit |
| Destructive | Urgent text or urgent fill | Unpublish, Report |

Primary hover: `--fs-color-primary-hover`. Pressed: `--fs-color-primary-pressed`. Loading: keep width, show spinner, disable repeat taps.

## Forms for the 60-second share flow

- Photo dropzone is the first control, 16:9, dashed border, `Add a photo`.
- Inputs: 48px height, 12px radius, 16px text.
- Portion stepper: minus / value / plus, 44px targets, tabular numerals.
- Allergen group is required and visually distinct, with a short helper: `Claimers rely on this before they reserve.`
- Sticky `Share food` button on mobile.

Inline errors sit under the field in `--fs-color-urgent`. Do not use toast-only validation.

## Accessibility

- Landmarks: header, main, nav for categories if needed.
- Cards have accessible names that include title, distance, and portions.
- Sheets use `role="dialog"` `aria-modal="true"` and a labelled title.
- Carousels are reachable by keyboard.
- Live reservation status uses `aria-live="polite"`.

## Implementation checklist

1. Top bar is sticky and usable at 320px width.
2. Listing cards keep 16:9 media and the required meta rows.
3. Skeletons match final layout.
4. Claim UI is a sheet on mobile and a drawer on desktop.
5. Badges include text labels.
6. Empty and error states exist for feed, search, map, and reservations.
7. Breakpoints follow the table above.
8. Tokens come from the design system; no one-off coral shades.

## Related skills

- `doordash-design-system`
- `foodshare-marketplace-ux`
- `foodshare-implementation-plan`
