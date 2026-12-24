import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/cn";

type CardProps = HTMLAttributes<HTMLElement> & {
  media?: ReactNode;
  children: ReactNode;
};

export function Card({ className, media, children, ...props }: CardProps) {
  return (
    <article
      className={cn(
        "overflow-hidden rounded-card border border-border bg-canvas shadow-card",
        className,
      )}
      {...props}
    >
      {media ? (
        <div className="aspect-video overflow-hidden rounded-t-card bg-surface-strong">
          {media}
        </div>
      ) : null}
      <div className="px-3 pt-3 pb-4">{children}</div>
    </article>
  );
}
