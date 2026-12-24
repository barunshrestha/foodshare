"use client";

import { bodyClass, pageClass, pageTitleClass, retryButtonClass } from "@/lib/ui/classes";

export default function SearchError({
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  return (
    <div className={pageClass}>
      <h1 className={pageTitleClass}>Couldn&apos;t load nearby meals</h1>
      <p className={bodyClass}>
        Check your connection, then try again. Filters stay in the page URL.
      </p>
      <button className={retryButtonClass} type="button" onClick={() => retry()}>
        Try again
      </button>
    </div>
  );
}
