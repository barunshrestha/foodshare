"use client";

import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";

export function FakePayButton({ orderId }: { orderId: string }) {
  const router = useRouter();

  return (
    <Button
      type="button"
      variant="secondary"
      onClick={() => {
        void fetch(`/api/orders/${orderId}/fake-pay`, { method: "POST" }).then(
          () => router.refresh(),
        );
      }}
    >
      Record test payment
    </Button>
  );
}
