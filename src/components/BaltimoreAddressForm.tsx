"use client";

import { FormEvent, useState } from "react";
import {
  BALTIMORE_CITY,
  BALTIMORE_STATE,
  validateBaltimoreAddress,
  type BaltimoreAddress,
  type BaltimoreAddressInput,
} from "@/lib/baltimore-address";
import styles from "./BaltimoreAddressForm.module.css";

const EMPTY_FORM: BaltimoreAddressInput = {
  streetLine1: "",
  streetLine2: "",
  city: BALTIMORE_CITY,
  state: BALTIMORE_STATE,
  postalCode: "",
};

export function BaltimoreAddressForm({
  onValidAddress,
}: {
  onValidAddress?: (address: BaltimoreAddress) => void;
}) {
  const [form, setForm] = useState<BaltimoreAddressInput>(EMPTY_FORM);
  const [errors, setErrors] = useState<
    Partial<Record<keyof BaltimoreAddressInput, string>>
  >({});
  const [savedAddress, setSavedAddress] = useState<BaltimoreAddress | null>(
    null,
  );

  function updateField<K extends keyof BaltimoreAddressInput>(
    key: K,
    value: BaltimoreAddressInput[K],
  ) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = validateBaltimoreAddress(form);

    if (!result.ok) {
      setErrors(result.errors);
      setSavedAddress(null);
      return;
    }

    setErrors({});
    setSavedAddress(result.address);
    onValidAddress?.(result.address);
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit} noValidate>
      <p className={styles.helper}>
        Enter a Baltimore street address. Delivery and tax lookup come later.
        Neighborhood lists are not used.
      </p>

      <div className={styles.field}>
        <label className={styles.label} htmlFor="streetLine1">
          Street address
        </label>
        <input
          id="streetLine1"
          className={styles.input}
          name="streetLine1"
          autoComplete="address-line1"
          value={form.streetLine1}
          onChange={(event) => updateField("streetLine1", event.target.value)}
          aria-invalid={Boolean(errors.streetLine1)}
          aria-describedby={errors.streetLine1 ? "streetLine1-error" : undefined}
        />
        {errors.streetLine1 ? (
          <p id="streetLine1-error" className={styles.error}>
            {errors.streetLine1}
          </p>
        ) : null}
      </div>

      <div className={styles.field}>
        <label className={styles.label} htmlFor="streetLine2">
          Apartment, suite, or unit
        </label>
        <input
          id="streetLine2"
          className={styles.input}
          name="streetLine2"
          autoComplete="address-line2"
          value={form.streetLine2 ?? ""}
          onChange={(event) => updateField("streetLine2", event.target.value)}
        />
      </div>

      <div className={styles.row}>
        <div className={styles.field}>
          <label className={styles.label} htmlFor="city">
            City
          </label>
          <input
            id="city"
            className={styles.input}
            name="city"
            autoComplete="address-level2"
            value={form.city}
            onChange={(event) => updateField("city", event.target.value)}
            aria-invalid={Boolean(errors.city)}
            aria-describedby={errors.city ? "city-error" : undefined}
          />
          {errors.city ? (
            <p id="city-error" className={styles.error}>
              {errors.city}
            </p>
          ) : null}
        </div>

        <div className={styles.field}>
          <label className={styles.label} htmlFor="state">
            State
          </label>
          <input
            id="state"
            className={styles.input}
            name="state"
            autoComplete="address-level1"
            value={form.state}
            onChange={(event) => updateField("state", event.target.value)}
            aria-invalid={Boolean(errors.state)}
            aria-describedby={errors.state ? "state-error" : undefined}
          />
          {errors.state ? (
            <p id="state-error" className={styles.error}>
              {errors.state}
            </p>
          ) : null}
        </div>

        <div className={styles.field}>
          <label className={styles.label} htmlFor="postalCode">
            ZIP
          </label>
          <input
            id="postalCode"
            className={`${styles.input} fs-numeric`}
            name="postalCode"
            inputMode="numeric"
            autoComplete="postal-code"
            value={form.postalCode}
            onChange={(event) => updateField("postalCode", event.target.value)}
            aria-invalid={Boolean(errors.postalCode)}
            aria-describedby={
              errors.postalCode ? "postalCode-error" : undefined
            }
          />
          {errors.postalCode ? (
            <p id="postalCode-error" className={styles.error}>
              {errors.postalCode}
            </p>
          ) : null}
        </div>
      </div>

      <button className={styles.submit} type="submit">
        Save Baltimore address
      </button>

      {savedAddress ? (
        <p className={styles.success} role="status">
          Address saved for Baltimore, MD {savedAddress.postalCode}. Exact
          street details stay private.
        </p>
      ) : (
        <p className={styles.caption}>
          Addresses outside Baltimore, MD are blocked.
        </p>
      )}
    </form>
  );
}
