import Link from "next/link";
import { BaltimoreAddressForm } from "@/components/BaltimoreAddressForm";
import styles from "./page.module.css";

export default function HomePage() {
  return (
    <div className={`fs-page ${styles.hero}`}>
      <p className={styles.kicker}>Baltimore, MD</p>
      <h1 className={styles.slogan}>
        Home made fresh food right out of the oven.
      </h1>
      <p className={styles.lead}>
        FoodShare is a paid cook-to-order marketplace for Baltimore kitchens.
        Discovery, checkout, and orders land in later tasks.
      </p>
      <div className={styles.actions}>
        <Link className={styles.primary} href="/login">
          Sign in
        </Link>
        <Link className={styles.secondary} href="/search">
          Search
        </Link>
      </div>
      <section className={styles.section} aria-labelledby="address-heading">
        <h2 className={styles.sectionTitle} id="address-heading">
          Baltimore address
        </h2>
        <BaltimoreAddressForm />
      </section>
    </div>
  );
}
