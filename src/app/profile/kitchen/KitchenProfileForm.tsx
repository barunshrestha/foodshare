"use client";

import { useActionState } from "react";
import {
  saveKitchenProfile,
  uploadKitchenAvatar,
  uploadKitchenLicense,
} from "@/app/profile/kitchen/actions";
import { Button } from "@/components/ui/Button";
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
import {
  addressRowClass,
  blockedClass,
  cardTitleClass,
  errorClass,
  fieldClass,
  fileClass,
  formClass,
  helperClass,
  inputClass,
  labelClass,
  licenseBadgeClass,
  sectionClass,
  sectionTitleClass,
  stackClass,
  successClass,
} from "@/lib/ui/classes";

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
    <p id={id} className={errorClass}>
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
    <div className={stackClass}>
      {!kitchen ? (
        <p className={helperClass}>
          No kitchen profile yet. Add a brand name and Baltimore neighborhood to
          get started.
        </p>
      ) : null}

      <section className={sectionClass} aria-labelledby="public-profile-heading">
        <h2 id="public-profile-heading" className={sectionTitleClass}>
          Public kitchen profile
        </h2>
        <p className={helperClass}>
          Neighbors see the brand, avatar, neighborhood, and license badge.
          Legal identity stays private.
        </p>

        {kitchen?.avatarStorageKey ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            className="size-[72px] rounded-pill bg-surface-strong object-cover"
            src={`/api/kitchen/avatar/${kitchen.brandSlug}`}
            alt=""
          />
        ) : null}

        {hasLicense ? (
          <p className={licenseBadgeClass}>{LICENSE_UPLOADED_BADGE}</p>
        ) : (
          <p className={blockedClass} role="status">
            {PUBLISH_BLOCKED_WITHOUT_LICENSE}
          </p>
        )}

        <form className={formClass} action={saveProfile}>
          <div className={fieldClass}>
            <label className={labelClass} htmlFor="brandName">
              Brand name
            </label>
            <input
              id="brandName"
              className={inputClass}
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

          <div className={fieldClass}>
            <label className={labelClass} htmlFor="neighborhoodPublic">
              Baltimore neighborhood
            </label>
            <input
              id="neighborhoodPublic"
              className={inputClass}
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
            <p id="neighborhoodPublic-help" className={helperClass}>
              Free text only. FoodShare does not use a neighborhood list.
            </p>
            <FieldError
              id="neighborhoodPublic-error"
              message={fieldErrors.neighborhoodPublic}
            />
          </div>

          <h3 className={cardTitleClass}>Private kitchen details</h3>
          <p className={helperClass}>
            These stay on this page. Public kitchen pages do not show them.
          </p>

          <div className={fieldClass}>
            <label className={labelClass} htmlFor="legalName">
              Legal name
            </label>
            <input
              id="legalName"
              className={inputClass}
              name="legalName"
              defaultValue={kitchen?.legalName ?? ""}
              autoComplete="name"
            />
          </div>

          <div className={fieldClass}>
            <label className={labelClass} htmlFor="email">
              Email
            </label>
            <input
              id="email"
              className={inputClass}
              name="email"
              type="email"
              defaultValue={kitchen?.email ?? sessionEmail}
              autoComplete="email"
            />
          </div>

          <div className={fieldClass}>
            <label className={labelClass} htmlFor="phone">
              Phone
            </label>
            <input
              id="phone"
              className={inputClass}
              name="phone"
              type="tel"
              defaultValue={kitchen?.phone ?? ""}
              autoComplete="tel"
            />
          </div>

          <div className={fieldClass}>
            <label className={labelClass} htmlFor="streetLine1">
              Street address
            </label>
            <p className={helperClass}>
              Saved once on this kitchen profile. Couriers use it as the pickup
              address for every listing.
            </p>
            <input
              id="streetLine1"
              className={inputClass}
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

          <div className={fieldClass}>
            <label className={labelClass} htmlFor="streetLine2">
              Apartment, suite, or unit
            </label>
            <input
              id="streetLine2"
              className={inputClass}
              name="streetLine2"
              defaultValue={kitchen?.streetLine2 ?? ""}
              autoComplete="address-line2"
            />
          </div>

          <div className={addressRowClass}>
            <div className={fieldClass}>
              <label className={labelClass} htmlFor="city">
                City
              </label>
              <input
                id="city"
                className={inputClass}
                name="city"
                defaultValue={kitchen?.city ?? BALTIMORE_CITY}
                autoComplete="address-level2"
                aria-invalid={Boolean(fieldErrors.city)}
              />
              <FieldError id="city-error" message={fieldErrors.city} />
            </div>
            <div className={fieldClass}>
              <label className={labelClass} htmlFor="state">
                State
              </label>
              <input
                id="state"
                className={inputClass}
                name="state"
                defaultValue={kitchen?.state ?? BALTIMORE_STATE}
                autoComplete="address-level1"
                aria-invalid={Boolean(fieldErrors.state)}
              />
              <FieldError id="state-error" message={fieldErrors.state} />
            </div>
            <div className={fieldClass}>
              <label className={labelClass} htmlFor="postalCode">
                ZIP
              </label>
              <input
                id="postalCode"
                className={`${inputClass} fs-numeric`}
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

          <p className={helperClass}>{inspectionLabel}</p>

          <Button
            type="submit"
            loading={profilePending}
            disabled={profilePending}
          >
            {profilePending ? "Saving kitchen profile…" : "Save kitchen profile"}
          </Button>
          {profileState.status === "error" ? (
            <p className={errorClass} role="alert">
              {profileState.message}
            </p>
          ) : null}
          {profileState.status === "success" ? (
            <p className={successClass} role="status">
              {profileState.message}
            </p>
          ) : null}
        </form>
      </section>

      <section className={sectionClass} aria-labelledby="avatar-heading">
        <h2 id="avatar-heading" className={sectionTitleClass}>
          Avatar
        </h2>
        <form className={formClass} action={saveAvatar}>
          <div className={fieldClass}>
            <label className={labelClass} htmlFor="avatar">
              Kitchen avatar
            </label>
            <input
              id="avatar"
              className={fileClass}
              name="avatar"
              type="file"
              accept="image/jpeg,image/png,image/webp"
            />
            <p className={helperClass}>JPEG, PNG, or WebP. 5 MB maximum.</p>
          </div>
          <Button
            type="submit"
            variant="secondary"
            loading={avatarPending}
            disabled={avatarPending}
          >
            {avatarPending ? "Uploading avatar…" : "Upload avatar"}
          </Button>
          {avatarState.status === "error" ? (
            <p className={errorClass} role="alert">
              {avatarState.message}
            </p>
          ) : null}
          {avatarState.status === "success" ? (
            <p className={successClass} role="status">
              {avatarState.message}
            </p>
          ) : null}
        </form>
      </section>

      <section className={sectionClass} aria-labelledby="license-heading">
        <h2 id="license-heading" className={sectionTitleClass}>
          License upload
        </h2>
        <p className={helperClass}>
          Upload a license file. FoodShare stores the file privately and does
          not review it.
        </p>
        {kitchen?.latestLicenseFileName ? (
          <p className={helperClass}>
            Latest file on this kitchen: {kitchen.latestLicenseFileName}.{" "}
            <a href="/api/kitchen/license">Open private license file</a>
          </p>
        ) : null}
        <form className={formClass} action={saveLicense}>
          <div className={fieldClass}>
            <label className={labelClass} htmlFor="license">
              License file
            </label>
            <input
              id="license"
              className={fileClass}
              name="license"
              type="file"
              accept="application/pdf,image/jpeg,image/png"
            />
            <p className={helperClass}>PDF, JPEG, or PNG. 10 MB maximum.</p>
          </div>
          <Button
            type="submit"
            loading={licensePending}
            disabled={licensePending}
          >
            {licensePending ? "Uploading license…" : "Upload license"}
          </Button>
          {licenseState.status === "error" ? (
            <p className={errorClass} role="alert">
              {licenseState.message}
            </p>
          ) : null}
          {licenseState.status === "success" ? (
            <p className={successClass} role="status">
              {licenseState.message}. Public badge: {LICENSE_UPLOADED_BADGE}
            </p>
          ) : null}
        </form>
      </section>
    </div>
  );
}
