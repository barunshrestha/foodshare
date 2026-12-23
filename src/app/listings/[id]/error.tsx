"use client";

export default function ListingDetailError({
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  return (
    <div className="fs-page">
      <h1>Couldn&apos;t load this meal</h1>
      <p>Check your connection, then try again.</p>
      <button type="button" onClick={() => retry()}>
        Try again
      </button>
    </div>
  );
}
