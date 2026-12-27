import {
  type AuthChangeEvent,
  isAuthRefreshDiscardedError,
  isAuthRetryableFetchError,
  type Session,
} from "@supabase/supabase-js";

import { supabase } from "../lib/supabase";

// The session couldn't be checked (no connection, Supabase down, or another
// tab refreshed it first). That says nothing about whether it is still valid,
// so it must never lead to a sign-out.
const isInconclusive = (error: unknown): boolean =>
  isAuthRetryableFetchError(error) || isAuthRefreshDiscardedError(error);

export async function signInWithEmail(
  email: string,
  password: string,
): Promise<void> {
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    throw error;
  }
}

export async function signUpWithEmail(
  email: string,
  password: string,
): Promise<void> {
  const { data, error } = await supabase.auth.signUp({ email, password });
  if (error) {
    throw error;
  }
  // With email confirmation enabled Supabase returns a user but no session.
  // The app has no confirmation flow, so treat that as a failed sign-up.
  if (!data.session) {
    throw new Error("Sign up did not start a session");
  }
}

// Null means signed out. Throws when the stored session couldn't be checked.
export async function getSession(): Promise<Session | null> {
  const { data, error } = await supabase.auth.getSession();
  if (error) {
    if (isInconclusive(error)) {
      throw error;
    }
    // Storage failures must not silently look like "signed out".
    console.error("Could not read the stored session", error);
  }
  return data.session;
}

// getSession for a "Retry" tap. After a failed refresh Supabase answers from
// that failure for a minute, so without this the button would do nothing. It
// has no public reset; the bracket access is still type-checked.
export async function retrySession(): Promise<Session | null> {
  // biome-ignore lint/complexity/useLiteralKeys: dot access to a protected field fails tsc.
  supabase.auth["lastRefreshFailure"] = null;
  return getSession();
}

export const MIN_PASSWORD_LENGTH = 6;

export type AuthErrorKind =
  | "invalid-credentials"
  | "email-not-confirmed"
  | "unknown";

// Maps Supabase auth error codes to stable kinds so screens stay
// presentation-only and map kinds to translated text themselves.
export function authErrorKind(error: unknown): AuthErrorKind {
  const code =
    typeof error === "object" && error !== null && "code" in error
      ? (error as { code?: unknown }).code
      : null;
  if (code === "invalid_credentials") {
    return "invalid-credentials";
  }
  if (code === "email_not_confirmed") {
    return "email-not-confirmed";
  }
  return "unknown";
}

// Returns a fresh access token, or null when the session is rejected (e.g. the
// refresh token was revoked) and the caller should sign out. Throws when the
// refresh couldn't be attempted, which is no reason to sign out.
export async function refreshSession(): Promise<string | null> {
  const { data, error } = await supabase.auth.refreshSession();
  if (error) {
    if (isInconclusive(error)) {
      throw error;
    }
    return null;
  }
  return data.session?.access_token ?? null;
}

export function subscribeToAuth(
  listener: (event: AuthChangeEvent, session: Session | null) => void,
): () => void {
  const { data } = supabase.auth.onAuthStateChange(listener);
  return () => data.subscription.unsubscribe();
}

export async function signOut(
  scope: "global" | "local" = "local",
): Promise<void> {
  const { error } = await supabase.auth.signOut({ scope });
  // For the local scope the in-app session is already gone by the time any
  // network request fails, so a failure here (e.g. offline) must not be
  // reported as a failed sign-out - the user did get signed out.
  if (error && scope !== "local") {
    throw error;
  }
}
