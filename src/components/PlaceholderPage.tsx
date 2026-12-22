import type { ReactNode } from "react";
import styles from "./PlaceholderPage.module.css";

export function PlaceholderPage({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <div className={`fs-page ${styles.page}`}>
      <h1 className={styles.title}>{title}</h1>
      <div className={styles.card}>
        <div className={styles.body}>{children}</div>
      </div>
    </div>
  );
}
