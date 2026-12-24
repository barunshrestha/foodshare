"use client";

import { useActionState, useState } from "react";
import {
  publishBroadcast,
  saveBroadcastDraft,
  uploadBroadcastPhoto,
  uploadBroadcastReceipt,
} from "@/app/share/actions";
import {
  BROADCAST_WINDOW_MINUTES,
  BROADCAST_WINDOW_PRESETS,
  formatBroadcastWindowDuration,
} from "@/lib/config/broadcast";
import {
  ALLERGEN_OPTIONS,
  CHECKLIST_LABELS,
  DIETARY_OPTIONS,
  MEAL_PERIODS,
  NO_MAJOR_ALLERGENS_LABEL,
  centsToDollars,
  mealPeriodLabel,
  type BroadcastActionState,
  type BroadcastDraftView,
  type MealPeriod,
} from "@/lib/broadcast/types";
import { PUBLISH_BLOCKED_WITHOUT_LICENSE } from "@/lib/kitchen/types";
import styles from "./page.module.css";

const IDLE_STATE: BroadcastActionState = {
  status: "idle",
  message: "",
};

export function BroadcastForm({
  draft,
  neighborhoodPublic,
  canPublish,
  hasAddress,
}: {
  draft: BroadcastDraftView | null;
  neighborhoodPublic: string | null;
  canPublish: boolean;
  hasAddress: boolean;
}) {
  const [draftState, saveDraft, draftPending] = useActionState(
    saveBroadcastDraft,
    IDLE_STATE,
  );
  const [photoState, savePhoto, photoPending] = useActionState(
    uploadBroadcastPhoto,
    IDLE_STATE,
  );
  const [receiptState, saveReceipt, receiptPending] = useActionState(
    uploadBroadcastReceipt,
    IDLE_STATE,
  );
  const [publishState, publishMeal, publishPending] = useActionState(
    publishBroadcast,
    IDLE_STATE,
  );
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [title, setTitle] = useState(draft?.title ?? "");
  const [mealPeriod, setMealPeriod] = useState<MealPeriod>(
    draft?.mealPeriod ?? "dinner",
  );
  const [foodPrice, setFoodPrice] = useState(centsToDollars(draft?.priceCents ?? null));
  const [kitchenFee, setKitchenFee] = useState(
    centsToDollars(draft?.kitchenFeeCents ?? null),
  );
  const [portionsMax, setPortionsMax] = useState(String(draft?.portionsMax ?? 1));
  const [windowDurationMinutes, setWindowDurationMinutes] = useState(
    String(draft?.windowDurationMinutes ?? BROADCAST_WINDOW_MINUTES),
  );
  const [ingredientNames, setIngredientNames] = useState(
    draft?.ingredientNames.length ? draft.ingredientNames : [""],
  );
  const [storeName, setStoreName] = useState(draft?.receipt?.storeName ?? "");
  const [purchasedOn, setPurchasedOn] = useState(draft?.receipt?.purchasedOn ?? "");
  const [noMajorAllergens, setNoMajorAllergens] = useState(
    draft?.noMajorAllergens ?? false,
  );
  const [allergenCodes, setAllergenCodes] = useState(draft?.allergenCodes ?? []);
  const [dietaryCodes, setDietaryCodes] = useState(draft?.dietaryCodes ?? []);
  const [checklistAttested, setChecklistAttested] = useState(
    CHECKLIST_LABELS.map((_, index) => draft?.checklistAttested[index] ?? false),
  );
  const [pickupInstructionsPrivate, setPickupInstructionsPrivate] = useState(
    draft?.pickupInstructionsPrivate ?? "",
  );

  const broadcastId =
    draftState.broadcastId ??
    photoState.broadcastId ??
    receiptState.broadcastId ??
    draft?.id ??
    "";
  const fieldErrors = draftState.fieldErrors ?? publishState.fieldErrors ?? {};
  const pending = draftPending || photoPending || receiptPending || publishPending;

  return (
    <div className={styles.stack}>
      {!draft && !broadcastId ? (
        <p className={styles.helper}>
          No draft yet. Add a paid meal, then choose how long it stays
          available. The default is {formatBroadcastWindowDuration()}.
        </p>
      ) : null}

      {!canPublish ? (
        <p className={styles.blocked} role="status">
          {PUBLISH_BLOCKED_WITHOUT_LICENSE}
        </p>
      ) : null}

      {!hasAddress ? (
        <p className={styles.blocked} role="status">
          Add a Baltimore kitchen address on the kitchen page before publishing.
        </p>
      ) : null}

      <form className={styles.form} action={saveDraft}>
        <input type="hidden" name="broadcastId" value={broadcastId} />

        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>Photo</h2>
          <div className={styles.dropzone}>
            {previewUrl || draft?.photoIds[0] ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                className={styles.preview}
                src={previewUrl ?? `/api/broadcast/photo/${draft?.photoIds[0]}`}
                alt=""
              />
            ) : (
              <p className={styles.helper}>Add a photo</p>
            )}
          </div>
          <input
            className={styles.file}
            name="photo"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={(event) => {
              const file = event.target.files?.[0];
              setPreviewUrl(file ? URL.createObjectURL(file) : null);
            }}
          />
          <button
            className={styles.secondary}
            type="submit"
            formAction={savePhoto}
            disabled={photoPending}
          >
            {photoPending ? "Uploading photo…" : "Upload photo"}
          </button>
          {photoState.status === "error" ? (
            <p className={styles.error} role="alert">
              {photoState.message}
            </p>
          ) : null}
          {photoState.status === "success" ? (
            <p className={styles.success} role="status">
              {photoState.message}
            </p>
          ) : null}
        </section>

        <div className={styles.field}>
          <label className={styles.label} htmlFor="title">
            Title
          </label>
          <input
            id="title"
            className={styles.input}
            name="title"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            aria-invalid={Boolean(fieldErrors.title)}
          />
          {fieldErrors.title ? (
            <p className={styles.error}>{fieldErrors.title}</p>
          ) : null}
        </div>

        <div className={styles.field}>
          <label className={styles.label} htmlFor="mealPeriod">
            Meal period
          </label>
          <select
            id="mealPeriod"
            className={styles.input}
            name="mealPeriod"
            value={mealPeriod}
            onChange={(event) => setMealPeriod(event.target.value as MealPeriod)}
            aria-invalid={Boolean(fieldErrors.mealPeriod)}
          >
            {MEAL_PERIODS.map((period) => (
              <option key={period} value={period}>
                {mealPeriodLabel(period)}
              </option>
            ))}
          </select>
          {fieldErrors.mealPeriod ? (
            <p className={styles.error}>{fieldErrors.mealPeriod}</p>
          ) : null}
        </div>

        <div className={styles.row}>
          <div className={styles.field}>
            <label className={styles.label} htmlFor="foodPrice">
              Food price
            </label>
            <input
              id="foodPrice"
              className={`${styles.input} fs-numeric`}
              name="foodPrice"
              inputMode="decimal"
              value={foodPrice}
              onChange={(event) => setFoodPrice(event.target.value)}
              aria-invalid={Boolean(fieldErrors.foodPrice)}
            />
            {fieldErrors.foodPrice ? (
              <p className={styles.error}>{fieldErrors.foodPrice}</p>
            ) : null}
          </div>
          <div className={styles.field}>
            <label className={styles.label} htmlFor="kitchenFee">
              Kitchen fee
            </label>
            <input
              id="kitchenFee"
              className={`${styles.input} fs-numeric`}
              name="kitchenFee"
              inputMode="decimal"
              value={kitchenFee}
              onChange={(event) => setKitchenFee(event.target.value)}
              aria-invalid={Boolean(fieldErrors.kitchenFee)}
            />
            {fieldErrors.kitchenFee ? (
              <p className={styles.error}>{fieldErrors.kitchenFee}</p>
            ) : null}
          </div>
          <div className={styles.field}>
            <label className={styles.label} htmlFor="portionsMax">
              Max portions
            </label>
            <input
              id="portionsMax"
              className={`${styles.input} fs-numeric`}
              name="portionsMax"
              inputMode="numeric"
              value={portionsMax}
              onChange={(event) => setPortionsMax(event.target.value)}
              aria-invalid={Boolean(fieldErrors.portionsMax)}
            />
            {fieldErrors.portionsMax ? (
              <p className={styles.error}>{fieldErrors.portionsMax}</p>
            ) : null}
          </div>
        </div>

        <div className={styles.field}>
          <label className={styles.label} htmlFor="windowDurationMinutes">
            How long this meal stays available
          </label>
          <p className={styles.helper}>
            Choose a preset or type a duration in minutes. The default is{" "}
            {formatBroadcastWindowDuration()}.
          </p>
          <div className={styles.presets}>
            {BROADCAST_WINDOW_PRESETS.map((minutes) => (
              <button
                key={minutes}
                className={
                  windowDurationMinutes === String(minutes)
                    ? `${styles.preset} ${styles.presetSelected}`
                    : styles.preset
                }
                type="button"
                onClick={() => setWindowDurationMinutes(String(minutes))}
              >
                {minutes} min
              </button>
            ))}
          </div>
          <input
            id="windowDurationMinutes"
            className={`${styles.input} fs-numeric`}
            name="windowDurationMinutes"
            type="number"
            inputMode="numeric"
            min={1}
            step={1}
            value={windowDurationMinutes}
            onChange={(event) => setWindowDurationMinutes(event.target.value)}
            aria-invalid={Boolean(fieldErrors.windowDurationMinutes)}
          />
          {fieldErrors.windowDurationMinutes ? (
            <p className={styles.error}>{fieldErrors.windowDurationMinutes}</p>
          ) : null}
        </div>

        <div className={styles.field}>
          <span className={styles.label}>Required ingredients</span>
          {ingredientNames.map((name, index) => (
            <input
              key={`ingredient-${index}`}
              className={styles.input}
              name="ingredientName"
              value={name}
              placeholder="Ingredient name"
              onChange={(event) => {
                const next = [...ingredientNames];
                next[index] = event.target.value;
                setIngredientNames(next);
              }}
            />
          ))}
          <button
            className={styles.secondary}
            type="button"
            onClick={() => setIngredientNames([...ingredientNames, ""])}
          >
            Add ingredient
          </button>
        </div>

        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>Receipt scan or manual entry</h2>
          <p className={styles.helper}>
            Upload a receipt for OCR, then correct the store and purchase date.
            Manual entry works when OCR is unavailable.
          </p>
          <div className={styles.row}>
            <div className={styles.field}>
              <label className={styles.label} htmlFor="storeName">
                Store
              </label>
              <input
                id="storeName"
                className={styles.input}
                name="storeName"
                value={storeName}
                onChange={(event) => setStoreName(event.target.value)}
                aria-invalid={Boolean(fieldErrors.storeName)}
              />
              {fieldErrors.storeName ? (
                <p className={styles.error}>{fieldErrors.storeName}</p>
              ) : null}
            </div>
            <div className={styles.field}>
              <label className={styles.label} htmlFor="purchasedOn">
                Purchase date
              </label>
              <input
                id="purchasedOn"
                className={styles.input}
                name="purchasedOn"
                type="date"
                value={purchasedOn}
                onChange={(event) => setPurchasedOn(event.target.value)}
                aria-invalid={Boolean(fieldErrors.purchasedOn)}
              />
              {fieldErrors.purchasedOn ? (
                <p className={styles.error}>{fieldErrors.purchasedOn}</p>
              ) : null}
            </div>
          </div>
          <input
            className={styles.file}
            name="receipt"
            type="file"
            accept="application/pdf,image/jpeg,image/png"
          />
          <button
            className={styles.secondary}
            type="submit"
            formAction={saveReceipt}
            disabled={receiptPending}
          >
            {receiptPending ? "Uploading receipt…" : "Upload receipt"}
          </button>
          {receiptState.status === "error" ? (
            <p className={styles.error} role="alert">
              {receiptState.message}
            </p>
          ) : null}
          {receiptState.status === "success" ? (
            <p className={styles.success} role="status">
              {receiptState.message}
            </p>
          ) : null}
        </section>

        <fieldset className={styles.fieldset}>
          <legend className={styles.label}>Dietary tags</legend>
          {DIETARY_OPTIONS.map((option) => (
            <label key={option.code} className={styles.check}>
              <input
                type="checkbox"
                name="dietaryCode"
                value={option.code}
                checked={dietaryCodes.includes(option.code)}
                onChange={(event) => {
                  setDietaryCodes((current) =>
                    event.target.checked
                      ? [...current, option.code]
                      : current.filter((code) => code !== option.code),
                  );
                }}
              />
              {option.label}
            </label>
          ))}
        </fieldset>

        <fieldset className={styles.fieldset}>
          <legend className={styles.label}>Allergens</legend>
          <label className={styles.check}>
            <input
              type="checkbox"
              name="noMajorAllergens"
              checked={noMajorAllergens}
              onChange={(event) => setNoMajorAllergens(event.target.checked)}
            />
            {NO_MAJOR_ALLERGENS_LABEL}
          </label>
          {ALLERGEN_OPTIONS.map((option) => (
            <label key={option.code} className={styles.check}>
              <input
                type="checkbox"
                name="allergenCode"
                value={option.code}
                checked={allergenCodes.includes(option.code)}
                onChange={(event) => {
                  setAllergenCodes((current) =>
                    event.target.checked
                      ? [...current, option.code]
                      : current.filter((code) => code !== option.code),
                  );
                }}
              />
              {option.label}
            </label>
          ))}
          {fieldErrors.allergens ? (
            <p className={styles.error}>{fieldErrors.allergens}</p>
          ) : null}
        </fieldset>

        <fieldset className={styles.fieldset}>
          <legend className={styles.label}>Packaging and utensils checklist</legend>
          {CHECKLIST_LABELS.map((label, index) => (
            <label key={label} className={styles.check}>
              <input
                type="checkbox"
                name={`checklist-${index}`}
                checked={checklistAttested[index] ?? false}
                onChange={(event) => {
                  const next = [...checklistAttested];
                  next[index] = event.target.checked;
                  setChecklistAttested(next);
                }}
              />
              {label}
            </label>
          ))}
        </fieldset>

        <p className={styles.helper}>
          Neighborhood: {neighborhoodPublic ?? "Set a neighborhood on the kitchen page."}
        </p>

        <div className={styles.field}>
          <label className={styles.label} htmlFor="pickupInstructionsPrivate">
            Private pickup instructions
          </label>
          <input
            id="pickupInstructionsPrivate"
            className={styles.input}
            name="pickupInstructionsPrivate"
            value={pickupInstructionsPrivate}
            onChange={(event) => setPickupInstructionsPrivate(event.target.value)}
          />
        </div>

        <div className={styles.actions}>
          <button className={styles.secondary} type="submit" disabled={draftPending}>
            {draftPending ? "Saving draft…" : "Save draft"}
          </button>
          <button
            className={styles.primary}
            type="submit"
            formAction={publishMeal}
            disabled={!canPublish || !hasAddress || pending}
          >
            {publishPending ? "Publishing meal…" : "Publish meal"}
          </button>
        </div>
        {draftState.status === "error" || publishState.status === "error" ? (
          <p className={styles.error} role="alert">
            {publishState.status === "error"
              ? publishState.message
              : draftState.message}
          </p>
        ) : null}
        {draftState.status === "success" ? (
          <p className={styles.success} role="status">
            {draftState.message}
          </p>
        ) : null}
      </form>
    </div>
  );
}
