import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/cn";
import {
  statusBadgeClass,
  statusBadgeLabel,
  type StatusBadgeTone,
} from "@/lib/ui/status-badge";

type BadgeProps = HTMLAttributes<HTMLSpanElement> & {
  tone?: StatusBadgeTone;
  children?: ReactNode;
};

export function Badge({
  className,
  tone = "neutral",
  children,
  ...props
}: BadgeProps) {
  const label = children ?? statusBadgeLabel[tone];

  return (
    <span
      className={cn(
        "inline-flex items-center rounded-pill px-2 py-1 text-label",
        statusBadgeClass[tone],
        className,
      )}
      {...props}
    >
      {label}
    </span>
  );
}
