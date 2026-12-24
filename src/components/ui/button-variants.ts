import { cva, type VariantProps } from "class-variance-authority";

export const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 rounded-pill min-h-12 min-w-11 px-5 text-body-strong transition-colors duration-[120ms] ease-fs focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:bg-surface-strong disabled:text-ink-tertiary motion-reduce:transition-none",
  {
    variants: {
      variant: {
        primary:
          "bg-primary text-on-primary hover:bg-primary-hover active:bg-primary-pressed shadow-cta",
        secondary:
          "border border-ink bg-canvas text-ink hover:bg-surface active:bg-surface-strong",
        tertiary: "min-h-11 bg-transparent text-ink hover:bg-surface",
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
