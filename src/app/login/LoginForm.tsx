"use client";

import { FormEvent } from "react";
import styles from "./page.module.css";

export function LoginForm({ readyForMagicLink }: { readyForMagicLink: boolean }) {
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit}>
      <p className={styles.note}>
        Auth.js magic link is the planned sign-in method. This scaffold boots
        without a live email provider.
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
      />
      <button
        className={styles.button}
        type="submit"
        disabled={!readyForMagicLink}
      >
        Send magic link
      </button>
      <p className={styles.note} role="status">
        {readyForMagicLink
          ? "Magic-link delivery is configured."
          : "Magic-link email is not configured. See .env.example for AUTH_SECRET and mail settings."}
      </p>
    </form>
  );
}
