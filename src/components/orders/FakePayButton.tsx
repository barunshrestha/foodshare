"use client";

import { useRouter } from "next/navigation";

export function FakePayButton({ orderId }: { orderId: string }) {
  const router = useRouter();

  return (
    <button
      type="button"
      onClick={() => {
        void fetch(`/api/orders/${orderId}/fake-pay`, { method: "POST" }).then(
          () => router.refresh(),
        );
      }}
    >
      Record test payment
    </button>
  );
}
