import type { PublicKitchen } from "@/lib/domain/public-kitchen";
import styles from "./KitchenBrand.module.css";

export function KitchenBrand({ brand }: { brand: PublicKitchen }) {
  return (
    <div className={styles.block}>
      {brand.avatarStorageKey ? (
        // Public avatar bytes are served by slug. The storage key is never rendered.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          className={styles.avatar}
          src={`/api/kitchen/avatar/${brand.brandSlug}`}
          alt=""
        />
      ) : (
        <div className={styles.avatarFallback} aria-hidden="true">
          {brand.brandName.slice(0, 1).toUpperCase()}
        </div>
      )}
      <p className={styles.kicker}>Kitchen brand</p>
      <p className={styles.name}>{brand.brandName}</p>
      {brand.neighborhoodPublic ? (
        <p className={styles.neighborhood}>{brand.neighborhoodPublic}</p>
      ) : null}
      {brand.licenseBadge ? (
        <p className={styles.badge}>{brand.licenseBadge}</p>
      ) : null}
      <p className={styles.note}>
        Public kitchens show this brand only. The cook&apos;s legal identity is
        private.
      </p>
    </div>
  );
}
