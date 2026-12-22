"use client";

import { useActionState } from "react";
import {
  sendMagicLink,
  type MagicLinkActionState,
} from "@/app/login/actions";
import styles from "./page.module.css";

const INITIAL_STATE: MagicLinkActionState = {
  status: "idle",
  message: "",
};

export function LoginForm({
  readyForMagicLink,
  checkEmail,
  authError,
}: {
  readyForMagicLink: boolean;
  checkEmail: boolean;
  authError?: string;
}) {
  const [state, formAction, pending] = useActionState(
    sendMagicLink,
    INITIAL_STATE,
  );

  const showSuccess = state.status === "success" || (checkEmail && state.status === "idle");
  const errorMessage =
    state.status === "error"
      ? state.message
      : authError
        ? "The sign-in link is invalid or expired. Request a new magic link."
        : "";

  if (showSuccess) {
    return (
      <div className={styles.form}>
        <p className={styles.success} role="status">
          {state.status === "success"
            ? state.message
            : "Check your email for a sign-in link. The link expires in 24 hours."}
        </p>
      </div>
    );
  }

  return (
    <form className={styles.form} action={formAction}>
      <p className={styles.note}>
        Enter your email and we will send a one-time sign-in link.
      </p>
      <label className={styles.label} htmlFor="email">
        Email
      </label>
      <input
        id="email"
        className={styles.input}
        name="email"
        type="email"
        autoComplete="email"
        placeholder="you@example.com"
        required
        disabled={pending}
        aria-invalid={Boolean(errorMessage)}
        aria-describedby={errorMessage ? "login-error" : "login-status"}
      />
      {errorMessage ? (
        <p className={styles.error} id="login-error" role="alert">
          {errorMessage}
        </p>
      ) : null}
      <button
        className={styles.button}
        type="submit"
        disabled={!readyForMagicLink || pending}
      >
        {pending ? "Sending magic link…" : "Send magic link"}
      </button>
      <p className={styles.note} id="login-status" role="status">
        {readyForMagicLink
          ? pending
            ? "Sending your sign-in link."
            : "The magic link can be used once and then expires."
          : "Magic-link email is not configured. Add AUTH_SECRET, DATABASE_URL, and mail settings to .env.local."}
      </p>
    </form>
  );
}
