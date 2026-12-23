import { PlaceholderPage } from "@/components/PlaceholderPage";
import styles from "./page.module.css";

export default function KitchenLoading() {
  return (
    <PlaceholderPage title="Your kitchen">
      <div className={styles.skeleton} aria-busy="true" aria-live="polite">
        <p>Loading kitchen profile</p>
        <div className={styles.skeletonBar} />
        <div className={styles.skeletonBarShort} />
        <div className={styles.skeletonBar} />
      </div>
    </PlaceholderPage>
  );
}
