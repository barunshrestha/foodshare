export const pageClass =
  "mx-auto flex w-full max-w-content flex-col gap-5 px-4 md:px-6";

export const pageTitleClass = "m-0 text-title text-ink";

export const sectionTitleClass = "m-0 text-section text-ink";

export const cardTitleClass = "m-0 text-card-title text-ink";

export const displayTitleClass = "m-0 max-w-[16ch] text-display text-ink";

export const bodyClass = "m-0 text-body text-ink";

export const metaClass = "m-0 text-meta text-ink-secondary";

export const helperClass = "m-0 text-meta text-ink-secondary";

export const errorClass = "m-0 text-meta text-urgent";

export const successClass = "m-0 text-meta text-fresh";

export const labelClass = "text-body-strong text-ink";

export const fieldClass = "flex flex-col gap-2";

export const formClass = "flex flex-col gap-4";

export const stackClass = "flex flex-col gap-6";

export const sectionClass = "flex flex-col gap-3";

export const inputClass =
  "min-h-12 w-full rounded-control border border-border-strong bg-canvas px-4 text-body text-ink focus-visible:border-focus";

export const fileClass =
  "min-h-12 w-full rounded-control border border-border-strong bg-canvas px-4 py-2 text-body text-ink";

export const fieldsetClass =
  "m-0 flex flex-col gap-2 rounded-card-compact border border-border p-3";

export const checkClass = "flex min-h-11 items-center gap-2";

export const blockedClass =
  "m-0 rounded-card-compact bg-expiring-tint p-3 text-expiring";

export const licenseBadgeClass =
  "inline-flex items-center self-start rounded-pill bg-fresh-tint px-2 py-1 text-label text-fresh";

export const freshnessBadgeClass = {
  fresh: "bg-fresh-tint text-fresh",
  expiring: "bg-expiring-tint text-expiring",
  urgent: "bg-urgent-tint text-urgent",
  expired: "bg-urgent-tint text-urgent",
} as const;

export const overlayBadgeClass =
  "absolute top-2 left-2 rounded-pill px-2 py-1 text-label";

export const chipLinkClass =
  "inline-flex min-h-11 shrink-0 items-center justify-center rounded-pill border px-3 text-meta no-underline transition-colors duration-[200ms] ease-fs focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus";

export const chipIdleClass = "border-border bg-canvas text-ink hover:bg-surface";

export const chipSelectedClass = "border-primary bg-primary-tint text-ink";

export const primaryLinkClass =
  "inline-flex min-h-12 min-w-11 items-center justify-center rounded-pill bg-primary px-5 text-body-strong text-on-primary no-underline shadow-cta hover:bg-primary-hover active:bg-primary-pressed";

export const secondaryLinkClass =
  "inline-flex min-h-12 min-w-11 items-center justify-center rounded-pill border border-ink bg-canvas px-5 text-body-strong text-ink no-underline hover:bg-surface";

export const rowClass = "grid gap-3 md:grid-cols-3";

export const addressRowClass = "grid gap-3 md:grid-cols-[2fr_1fr_1fr]";

export const actionsClass =
  "sticky bottom-0 flex flex-col gap-3 bg-canvas py-3 pb-[max(12px,env(safe-area-inset-bottom))] md:static md:flex-row md:pb-3";

export const presetClass =
  "inline-flex min-h-11 items-center rounded-pill border border-border-strong bg-canvas px-4 text-ink";

export const presetSelectedClass = "border-primary bg-primary-tint";

export const dropzoneClass =
  "grid min-h-40 place-items-center overflow-hidden rounded-card border border-dashed border-border-strong bg-surface";

export const previewClass =
  "aspect-video w-full bg-surface-strong object-cover";

export const skeletonBarClass = "h-4 w-full rounded-control bg-surface-strong";

export const skeletonBarShortClass =
  "h-4 w-2/5 rounded-control bg-surface-strong";

export const retryButtonClass =
  "inline-flex min-h-12 min-w-11 items-center justify-center rounded-pill bg-primary px-5 text-body-strong text-on-primary shadow-cta hover:bg-primary-hover active:bg-primary-pressed";
