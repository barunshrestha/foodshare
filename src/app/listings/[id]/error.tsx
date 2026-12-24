"use client";

import { bodyClass, pageClass, pageTitleClass, retryButtonClass } from "@/lib/ui/classes";

export default function ListingDetailError({
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  return (
    <div className={pageClass}>
      <h1 className={pageTitleClass}>Couldn&apos;t load this meal</h1>
      <p className={bodyClass}>Check your connection, then try again.</p>
      <button className={retryButtonClass} type="button" onClick={() => retry()}>
        Try again
      </button>
    </div>
  );
}
