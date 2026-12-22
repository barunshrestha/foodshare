import type { PublicKitchenBrand } from "@/lib/identity";
import styles from "./KitchenBrand.module.css";

export function KitchenBrand({ brand }: { brand: PublicKitchenBrand }) {
  return (
    <div className={styles.block}>
      <p className={styles.kicker}>Kitchen brand</p>
      <p className={styles.name}>{brand.brandName}</p>
      <p className={styles.note}>
        Public kitchens show this brand only. The cook&apos;s legal identity is
        private.
      </p>
    </div>
  );
}
