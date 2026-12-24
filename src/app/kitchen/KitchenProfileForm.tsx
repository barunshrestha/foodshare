"use client";

import { useActionState } from "react";
import {
  saveKitchenProfile,
  uploadKitchenAvatar,
  uploadKitchenLicense,
} from "@/app/kitchen/actions";
import {
  BALTIMORE_CITY,
  BALTIMORE_STATE,
} from "@/lib/baltimore-address";
import { LICENSE_UPLOADED_BADGE } from "@/lib/domain/money";
import {
  inspectionStatusLabel,
  PUBLISH_BLOCKED_WITHOUT_LICENSE,
  type KitchenActionState,
  type PrivateKitchenProfile,
} from "@/lib/kitchen/types";
import styles from "./page.module.css";

const IDLE_STATE: KitchenActionState = {
  status: "idle",
  message: "",
};

function FieldError({
  id,
  message,
}: {
  id: string;
  message?: string;
}) {
  if (!message) {
    return null;
  }

  return (
    <p id={id} className={styles.error}>
      {message}
    </p>
  );
}

export function KitchenProfileForm({
  kitchen,
  sessionEmail,
}: {
  kitchen: PrivateKitchenProfile | null;
  sessionEmail: string;
}) {
  const [profileState, saveProfile, profilePending] = useActionState(
    saveKitchenProfile,
    IDLE_STATE,
  );
  const [avatarState, saveAvatar, avatarPending] = useActionState(
    uploadKitchenAvatar,
    IDLE_STATE,
  );
  const [licenseState, saveLicense, licensePending] = useActionState(
    uploadKitchenLicense,
    IDLE_STATE,
  );

  const fieldErrors = profileState.fieldErrors ?? {};
  const hasLicense = (kitchen?.licenseUploadCount ?? 0) > 0;
  const inspectionLabel = inspectionStatusLabel(
    kitchen?.inspectionStatus ?? "unknown",
  );

  return (
    <div className={styles.stack}>
      {!kitchen ? (
        <p className={styles.helper}>
          No kitchen profile yet. Add a brand name and Baltimore neighborhood to
          get started.
        </p>
      ) : null}

      <section className={styles.section} aria-labelledby="public-profile-heading">
        <h2 id="public-profile-heading" className={styles.sectionTitle}>
          Public kitchen profile
        </h2>
        <p className={styles.helper}>
          Neighbors see the brand, avatar, neighborhood, and license badge.
          Legal identity stays private.
        </p>

        {kitchen?.avatarStorageKey ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            className={styles.avatar}
            src={`/api/kitchen/avatar/${kitchen.brandSlug}`}
            alt=""
          />
        ) : null}

        {hasLicense ? (
          <p className={styles.badge}>{LICENSE_UPLOADED_BADGE}</p>
        ) : (
          <p className={styles.blocked} role="status">
            {PUBLISH_BLOCKED_WITHOUT_LICENSE}
          </p>
        )}

        <form className={styles.form} action={saveProfile}>
          <div className={styles.field}>
            <label className={styles.label} htmlFor="brandName">
              Brand name
            </label>
            <input
              id="brandName"
              className={styles.input}
              name="brandName"
              defaultValue={kitchen?.brandName ?? ""}
              required
              aria-invalid={Boolean(fieldErrors.brandName)}
              aria-describedby={
                fieldErrors.brandName ? "brandName-error" : undefined
              }
            />
            <FieldError id="brandName-error" message={fieldErrors.brandName} />
          </div>

          <div className={styles.field}>
            <label className={styles.label} htmlFor="neighborhoodPublic">
              Baltimore neighborhood
            </label>
            <input
              id="neighborhoodPublic"
              className={styles.input}
              name="neighborhoodPublic"
              defaultValue={kitchen?.neighborhoodPublic ?? ""}
              required
              aria-invalid={Boolean(fieldErrors.neighborhoodPublic)}
              aria-describedby={
                fieldErrors.neighborhoodPublic
                  ? "neighborhoodPublic-error"
                  : "neighborhoodPublic-help"
              }
            />
            <p id="neighborhoodPublic-help" className={styles.helper}>
              Free text only. FoodShare does not use a neighborhood list.
            </p>
            <FieldError
              id="neighborhoodPublic-error"
              message={fieldErrors.neighborhoodPublic}
            />
          </div>

          <h3 className={styles.subhead}>Private kitchen details</h3>
          <p className={styles.helper}>
            These stay on this page. Public kitchen pages do not show them.
          </p>

          <div className={styles.field}>
            <label className={styles.label} htmlFor="legalName">
              Legal name
            </label>
            <input
              id="legalName"
              className={styles.input}
              name="legalName"
              defaultValue={kitchen?.legalName ?? ""}
              autoComplete="name"
            />
          </div>

          <div className={styles.field}>
            <label className={styles.label} htmlFor="email">
              Email
            </label>
            <input
              id="email"
              className={styles.input}
              name="email"
              type="email"
              defaultValue={kitchen?.email ?? sessionEmail}
              autoComplete="email"
            />
          </div>

          <div className={styles.field}>
            <label className={styles.label} htmlFor="phone">
              Phone
            </label>
            <input
              id="phone"
              className={styles.input}
              name="phone"
              type="tel"
              defaultValue={kitchen?.phone ?? ""}
              autoComplete="tel"
            />
          </div>

          <div className={styles.field}>
            <label className={styles.label} htmlFor="streetLine1">
              Street address
            </label>
            <p className={styles.helper}>
              Saved once on this kitchen profile. Couriers use it as the pickup
              address for every listing.
            </p>
            <input
              id="streetLine1"
              className={styles.input}
              name="streetLine1"
              defaultValue={kitchen?.streetLine1 ?? ""}
              autoComplete="address-line1"
              aria-invalid={Boolean(fieldErrors.streetLine1)}
            />
            <FieldError
              id="streetLine1-error"
              message={fieldErrors.streetLine1}
            />
          </div>

          <div className={styles.field}>
            <label className={styles.label} htmlFor="streetLine2">
              Apartment, suite, or unit
            </label>
            <input
              id="streetLine2"
              className={styles.input}
              name="streetLine2"
              defaultValue={kitchen?.streetLine2 ?? ""}
              autoComplete="address-line2"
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
                defaultValue={kitchen?.city ?? BALTIMORE_CITY}
                autoComplete="address-level2"
                aria-invalid={Boolean(fieldErrors.city)}
              />
              <FieldError id="city-error" message={fieldErrors.city} />
            </div>
            <div className={styles.field}>
              <label className={styles.label} htmlFor="state">
                State
              </label>
              <input
                id="state"
                className={styles.input}
                name="state"
                defaultValue={kitchen?.state ?? BALTIMORE_STATE}
                autoComplete="address-level1"
                aria-invalid={Boolean(fieldErrors.state)}
              />
              <FieldError id="state-error" message={fieldErrors.state} />
            </div>
            <div className={styles.field}>
              <label className={styles.label} htmlFor="postalCode">
                ZIP
              </label>
              <input
                id="postalCode"
                className={`${styles.input} fs-numeric`}
                name="postalCode"
                defaultValue={kitchen?.postalCode ?? ""}
                inputMode="numeric"
                autoComplete="postal-code"
                aria-invalid={Boolean(fieldErrors.postalCode)}
              />
              <FieldError
                id="postalCode-error"
                message={fieldErrors.postalCode}
              />
            </div>
          </div>

          <p className={styles.helper}>{inspectionLabel}</p>

          <button
            className={styles.primary}
            type="submit"
            disabled={profilePending}
          >
            {profilePending ? "Saving kitchen profile…" : "Save kitchen profile"}
          </button>
          {profileState.status === "error" ? (
            <p className={styles.error} role="alert">
              {profileState.message}
            </p>
          ) : null}
          {profileState.status === "success" ? (
            <p className={styles.success} role="status">
              {profileState.message}
            </p>
          ) : null}
        </form>
      </section>

      <section className={styles.section} aria-labelledby="avatar-heading">
        <h2 id="avatar-heading" className={styles.sectionTitle}>
          Avatar
        </h2>
        <form className={styles.form} action={saveAvatar}>
          <div className={styles.field}>
            <label className={styles.label} htmlFor="avatar">
              Kitchen avatar
            </label>
            <input
              id="avatar"
              className={styles.file}
              name="avatar"
              type="file"
              accept="image/jpeg,image/png,image/webp"
            />
            <p className={styles.helper}>JPEG, PNG, or WebP. 5 MB maximum.</p>
          </div>
          <button
            className={styles.secondary}
            type="submit"
            disabled={avatarPending}
          >
            {avatarPending ? "Uploading avatar…" : "Upload avatar"}
          </button>
          {avatarState.status === "error" ? (
            <p className={styles.error} role="alert">
              {avatarState.message}
            </p>
          ) : null}
          {avatarState.status === "success" ? (
            <p className={styles.success} role="status">
              {avatarState.message}
            </p>
          ) : null}
        </form>
      </section>

      <section className={styles.section} aria-labelledby="license-heading">
        <h2 id="license-heading" className={styles.sectionTitle}>
          License upload
        </h2>
        <p className={styles.helper}>
          Upload a license file. FoodShare stores the file privately and does
          not review it.
        </p>
        {kitchen?.latestLicenseFileName ? (
          <p className={styles.helper}>
            Latest file on this kitchen: {kitchen.latestLicenseFileName}.{" "}
            <a href="/api/kitchen/license">Open private license file</a>
          </p>
        ) : null}
        <form className={styles.form} action={saveLicense}>
          <div className={styles.field}>
            <label className={styles.label} htmlFor="license">
              License file
            </label>
            <input
              id="license"
              className={styles.file}
              name="license"
              type="file"
              accept="application/pdf,image/jpeg,image/png"
            />
            <p className={styles.helper}>PDF, JPEG, or PNG. 10 MB maximum.</p>
          </div>
          <button
            className={styles.primary}
            type="submit"
            disabled={licensePending}
          >
            {licensePending ? "Uploading license…" : "Upload license"}
          </button>
          {licenseState.status === "error" ? (
            <p className={styles.error} role="alert">
              {licenseState.message}
            </p>
          ) : null}
          {licenseState.status === "success" ? (
            <p className={styles.success} role="status">
              {licenseState.message}. Public badge: {LICENSE_UPLOADED_BADGE}
            </p>
          ) : null}
        </form>
      </section>
    </div>
  );
}
