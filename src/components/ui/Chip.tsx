import type { ButtonHTMLAttributes, ReactNode } from "react";
import { Check } from "lucide-react";
import { cn } from "@/lib/cn";

type ChipProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  selected?: boolean;
  children: ReactNode;
};

export function Chip({
  className,
  selected = false,
  children,
  type = "button",
  ...props
}: ChipProps) {
  return (
    <button
      type={type}
      aria-pressed={selected}
      className={cn(
        "inline-flex min-h-11 items-center justify-center gap-1 rounded-pill border px-3 text-meta transition-colors duration-[200ms] ease-fs focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus motion-reduce:transition-none",
        selected
          ? "border-primary bg-primary-tint text-ink"
          : "border-border bg-canvas text-ink hover:bg-surface",
        className,
      )}
      {...props}
    >
      {selected ? <Check aria-hidden="true" className="size-4" /> : null}
      <span className="inline-flex h-9 items-center">{children}</span>
    </button>
  );
}
