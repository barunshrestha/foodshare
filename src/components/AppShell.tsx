import Link from "next/link";
import type { ReactNode } from "react";
import { signOutAction } from "@/app/login/actions";
import { getSession } from "@/lib/auth/get-session";
import { isSignedIn } from "@/lib/auth/session";
import styles from "./AppShell.module.css";

const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/search", label: "Search" },
  { href: "/orders", label: "Orders" },
  { href: "/share", label: "Share" },
  { href: "/kitchen", label: "Kitchen" },
  { href: "/profile", label: "Profile" },
] as const;

export async function AppShell({ children }: { children: ReactNode }) {
  const session = await getSession();
  const signedIn = isSignedIn(session);
  const kitchenLabel = session?.publicKitchenBrand?.brandName ?? "Kitchen";

  return (
    <div className={styles.shell}>
      <a className="fs-skip-link" href="#main">
        Skip to content
      </a>
      <header className={styles.topbar}>
        <div className={`fs-page ${styles.topbarInner}`}>
          <Link className={styles.brand} href="/">
            FoodShare
          </Link>
          <Link className={styles.location} href="/profile">
            Baltimore, MD
          </Link>
          <Link className={styles.search} href="/search">
            Search dishes, bakeries, produce
          </Link>
          <nav className={styles.nav} aria-label="Primary">
            {NAV_LINKS.map((link) => (
              <Link key={link.href} className={styles.navLink} href={link.href}>
                {link.href === "/kitchen" ? kitchenLabel : link.label}
              </Link>
            ))}
            {signedIn ? (
              <>
                <Link className={styles.authLink} href="/profile">
                  Account
                </Link>
                <form action={signOutAction}>
                  <button className={styles.signOut} type="submit">
                    Sign out
                  </button>
                </form>
              </>
            ) : (
              <Link className={styles.authLink} href="/login">
                Sign in
              </Link>
            )}
          </nav>
        </div>
      </header>
      <main id="main" className={styles.main}>
        {children}
      </main>
      <footer className={styles.footer}>
        <div className="fs-page">
          FoodShare is a Baltimore kitchen marketplace. Kitchen brands are public.
          Legal identity stays private.
        </div>
      </footer>
    </div>
  );
}
