export const statusBadgeClass = {
  fresh: "bg-fresh-tint text-fresh",
  expiring: "bg-expiring-tint text-expiring",
  urgent: "bg-urgent-tint text-urgent",
  reserved: "bg-info-tint text-info",
  ready: "bg-primary-tint text-primary",
  complete: "bg-fresh-tint text-fresh",
  neutral: "bg-surface text-ink-secondary",
  license: "bg-fresh-tint text-fresh",
  expired: "bg-urgent-tint text-urgent",
} as const;

export const statusBadgeLabel = {
  fresh: "Fresh",
  expiring: "2h left",
  urgent: "Pickup soon",
  reserved: "Reserved",
  ready: "Ready for Pickup",
  complete: "Picked Up",
  neutral: "Claimed",
  license: "License uploaded",
  expired: "No longer available",
} as const;

export type StatusBadgeTone = keyof typeof statusBadgeClass;
