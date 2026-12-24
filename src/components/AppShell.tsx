import Link from "next/link";
import type { ReactNode } from "react";
import { signOutAction } from "@/app/login/actions";
import { getSession } from "@/lib/auth/get-session";
import { isSignedIn } from "@/lib/auth/session";
import { pageClass } from "@/lib/ui/classes";

const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/search", label: "Search" },
  { href: "/orders", label: "Orders" },
  { href: "/share", label: "Share" },
  { href: "/kitchen", label: "Kitchen" },
  { href: "/profile", label: "Profile" },
] as const;

const navItemClass =
  "inline-flex min-h-11 min-w-11 items-center justify-center rounded-pill px-3 text-meta font-semibold text-ink no-underline";

export async function AppShell({ children }: { children: ReactNode }) {
  const session = await getSession();
  const signedIn = isSignedIn(session);
  const kitchenLabel = session?.publicKitchenBrand?.brandName ?? "Kitchen";

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      <a className="fs-skip-link" href="#main">
        Skip to content
      </a>
      <header className="sticky top-0 z-40 min-h-16 bg-canvas shadow-sticky md:min-h-[72px]">
        <div
          className={`${pageClass} min-h-16 flex-row flex-wrap items-center gap-2 py-2 md:min-h-[72px]`}
        >
          <Link
            className="inline-flex min-h-11 items-center text-card-title text-ink no-underline"
            href="/"
          >
            FoodShare
          </Link>
          <nav
            className="flex w-full flex-wrap gap-2 md:ml-auto md:w-auto"
            aria-label="Primary"
          >
            {NAV_LINKS.map((link) => (
              <Link key={link.href} className={navItemClass} href={link.href}>
                {link.href === "/kitchen" ? kitchenLabel : link.label}
              </Link>
            ))}
            {signedIn ? (
              <>
                <Link
                  className={`${navItemClass} ml-auto bg-primary text-on-primary hover:bg-primary-hover active:bg-primary-pressed md:ml-0`}
                  href="/profile"
                >
                  Account
                </Link>
                <form action={signOutAction}>
                  <button
                    className={`${navItemClass} border border-border-strong bg-canvas hover:bg-surface`}
                    type="submit"
                  >
                    Sign out
                  </button>
                </form>
              </>
            ) : (
              <Link
                className={`${navItemClass} ml-auto bg-primary text-on-primary hover:bg-primary-hover active:bg-primary-pressed md:ml-0`}
                href="/login"
              >
                Sign in
              </Link>
            )}
          </nav>
        </div>
      </header>
      <main id="main" className="flex-1 py-6 pb-10">
        {children}
      </main>
      <footer className="border-t border-border py-4 text-caption text-ink-secondary">
        <div className={pageClass}>
          FoodShare is a Baltimore kitchen marketplace. Kitchen brands are public.
          Legal identity stays private.
        </div>
      </footer>
    </div>
  );
}
