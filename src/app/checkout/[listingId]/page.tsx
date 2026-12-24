import Link from "next/link";
import { CheckoutForm } from "@/components/checkout/CheckoutForm";
import { getSession } from "@/lib/auth/get-session";
import { isSignedIn } from "@/lib/auth/session";
import { loadCheckoutListing } from "@/lib/checkout/query";
import { stripeFallbackEnabled } from "@/lib/delivery/env";
import {
  bodyClass,
  pageClass,
  pageTitleClass,
  primaryLinkClass,
} from "@/lib/ui/classes";

export default async function CheckoutPage({
  params,
  searchParams,
}: {
  params: Promise<{ listingId: string }>;
  searchParams: Promise<{ quantity?: string }>;
}) {
  const { listingId } = await params;
  const query = await searchParams;
  const session = await getSession();

  if (!isSignedIn(session)) {
    return (
      <div className={pageClass}>
        <h1 className={pageTitleClass}>Checkout</h1>
        <p className={bodyClass}>Sign in to continue to checkout.</p>
        <Link className={primaryLinkClass} href="/login">
          Sign in
        </Link>
      </div>
    );
  }

  const quantity = Number(query.quantity ?? "1");
  const checkout = await loadCheckoutListing({
    listingId,
    quantity: Number.isInteger(quantity) ? quantity : 1,
  });

  if (!checkout) {
    return (
      <div className={pageClass}>
        <h1 className={pageTitleClass}>Meal not available</h1>
        <p className={bodyClass}>This listing cannot be checked out.</p>
        <Link href="/">Back to meals</Link>
      </div>
    );
  }

  return (
    <CheckoutForm
      listing={checkout.listing}
      quantity={checkout.quantity}
      kitchenHasPickupAddress={checkout.kitchenHasPickupAddress}
      stripeFallbackEnabled={stripeFallbackEnabled()}
    />
  );
}
