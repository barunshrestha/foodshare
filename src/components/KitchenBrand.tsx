import type { PublicKitchen } from "@/lib/domain/public-kitchen";
import { helperClass, licenseBadgeClass } from "@/lib/ui/classes";

export function KitchenBrand({ brand }: { brand: PublicKitchen }) {
  return (
    <div className="flex flex-col gap-2">
      {brand.avatarStorageKey ? (
        // Public avatar bytes are served by slug. The storage key is never rendered.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          className="size-[72px] rounded-pill bg-surface-strong object-cover"
          src={`/api/kitchen/avatar/${brand.brandSlug}`}
          alt=""
        />
      ) : (
        <div
          className="grid size-[72px] place-items-center rounded-pill bg-surface-strong text-section text-ink"
          aria-hidden="true"
        >
          {brand.brandName.slice(0, 1).toUpperCase()}
        </div>
      )}
      <p className="m-0 text-label uppercase text-ink-secondary">Kitchen brand</p>
      <p className="m-0 text-section text-ink">{brand.brandName}</p>
      {brand.neighborhoodPublic ? (
        <p className={helperClass}>{brand.neighborhoodPublic}</p>
      ) : null}
      {brand.licenseBadge ? (
        <p className={licenseBadgeClass}>{brand.licenseBadge}</p>
      ) : null}
      <p className={helperClass}>
        Public kitchens show this brand only. The cook&apos;s legal identity is
        private.
      </p>
    </div>
  );
}
