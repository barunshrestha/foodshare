import { LoginForm } from "@/app/login/LoginForm";
import { getMagicLinkEnvStatus } from "@/lib/auth/config";
import { getSession } from "@/lib/auth/get-session";
import { isSignedIn } from "@/lib/auth/session";
import styles from "./page.module.css";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ checkEmail?: string; error?: string }>;
}) {
  const session = await getSession();
  const envStatus = getMagicLinkEnvStatus();
  const params = await searchParams;

  return (
    <div className={`fs-page ${styles.page}`}>
      <h1 className={styles.title}>Sign in</h1>
      {isSignedIn(session) ? (
        <p>
          You are signed in. Kitchen brand stays public; legal identity stays
          private.
        </p>
      ) : (
        <LoginForm
          readyForMagicLink={envStatus.readyForMagicLink}
          checkEmail={params.checkEmail === "1"}
          authError={params.error}
        />
      )}
    </div>
  );
}
