"use client";

export default function SearchError({
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  return (
    <div className="fs-page">
      <h1>Couldn&apos;t load nearby meals</h1>
      <p>Check your connection, then try again. Filters stay in the page URL.</p>
      <button type="button" onClick={() => retry()}>
        Try again
      </button>
    </div>
  );
}
