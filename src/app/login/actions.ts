"use server";

import { AuthError } from "next-auth";
import { signIn, signOut } from "@/auth";
import { getMagicLinkEnvStatus } from "@/lib/auth/config";
import { validateSignInEmail } from "@/lib/auth/email";
import { magicLinkSendFailed } from "@/lib/auth/magic-link-result";

export type MagicLinkActionState = {
  status: "idle" | "success" | "error";
  message: string;
};

export async function sendMagicLink(
  _previousState: MagicLinkActionState,
  formData: FormData,
): Promise<MagicLinkActionState> {
  const envStatus = getMagicLinkEnvStatus();

  if (!envStatus.readyForMagicLink) {
    return {
      status: "error",
      message:
        "Magic-link email is not configured. Add AUTH_SECRET, DATABASE_URL, and mail settings to .env.local.",
    };
  }

  const emailResult = validateSignInEmail(formData.get("email"));
  if (!emailResult.ok) {
    return { status: "error", message: emailResult.error };
  }

  try {
    const result = await signIn("nodemailer", {
      email: emailResult.email,
      redirect: false,
      redirectTo: "/",
    });

    if (magicLinkSendFailed(result)) {
      return {
        status: "error",
        message:
          "Could not send the magic link. Check the mail settings and try again.",
      };
    }
  } catch (error) {
    if (error instanceof AuthError) {
      return {
        status: "error",
        message:
          "Could not send the magic link. Check the mail settings and try again.",
      };
    }
    throw error;
  }

  return {
    status: "success",
    message:
      "Check your email for a sign-in link. The link expires in 24 hours.",
  };
}

export async function signOutAction() {
  await signOut({ redirectTo: "/" });
}
