"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { DISPATCH_STARTED_COPY, READY_PROMPT_COPY } from "@/lib/checkout/copy";
import { checkClass, errorClass, helperClass, successClass } from "@/lib/ui/classes";

export function ReadyForPickupSlider({
  orderId,
  ready,
  overdue,
  disabled,
}: {
  orderId: string;
  ready: boolean;
  overdue: boolean;
  disabled: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function toggle() {
    if (ready || disabled) {
      return;
    }

    setBusy(true);
    const response = await fetch(`/api/orders/${orderId}/ready`, {
      method: "POST",
    });
    const payload = (await response.json()) as { ok: boolean; message?: string };
    setBusy(false);

    if (!payload.ok) {
      setMessage(payload.message ?? "Could not mark this order ready.");
      return;
    }

    router.refresh();
  }

  return (
    <div className="flex flex-col gap-3">
      {overdue && !ready ? (
        <p className={helperClass} role="status">
          {READY_PROMPT_COPY}
        </p>
      ) : null}
      <label className={checkClass}>
        <input
          className="size-6"
          type="checkbox"
          role="switch"
          checked={ready}
          disabled={disabled || ready || busy}
          onChange={() => {
            void toggle();
          }}
        />
        Ready for pickup
      </label>
      {ready ? <p className={successClass}>{DISPATCH_STARTED_COPY}</p> : null}
      {message ? (
        <p className={errorClass} role="alert">
          {message}
        </p>
      ) : null}
    </div>
  );
}
