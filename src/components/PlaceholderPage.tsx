import type { ReactNode } from "react";
import { pageClass, pageTitleClass } from "@/lib/ui/classes";

export function PlaceholderPage({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <div className={`${pageClass} gap-4`}>
      <h1 className={pageTitleClass}>{title}</h1>
      <div className="rounded-card border border-border bg-surface p-4 shadow-card">
        <div className="flex flex-col gap-3 text-ink">{children}</div>
      </div>
    </div>
  );
}
