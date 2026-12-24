import { bodyClass, pageClass, pageTitleClass } from "@/lib/ui/classes";

export default function CheckoutLoading() {
  return (
    <div className={pageClass} aria-busy="true">
      <h1 className={pageTitleClass}>Checkout</h1>
      <p className={bodyClass}>Loading checkout…</p>
    </div>
  );
}
