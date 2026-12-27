const DEFAULT_API_BASE_URL = "http://localhost:4000";
const rawApiBaseUrl =
  process.env.EXPO_PUBLIC_API_URL?.trim() || DEFAULT_API_BASE_URL;

export const API_BASE_URL = rawApiBaseUrl.replace(/\/+$/, "");

type AccessTokenGetter = () => Promise<string | null> | string | null;

let accessTokenGetter: AccessTokenGetter | null = null;
let sessionRefresher: (() => Promise<string | null>) | null = null;
let onUnauthorized: (() => void) | null = null;

export function setAccessTokenGetter(getter: AccessTokenGetter | null): void {
  accessTokenGetter = getter;
}

// Called once when a request comes back 401: returns a fresh access token if
// the session could be refreshed, null if the caller should sign out, and
// throws if the refresh couldn't be attempted (offline).
export function setSessionRefresher(
  refresher: (() => Promise<string | null>) | null,
): void {
  sessionRefresher = refresher;
}

export function setOnUnauthorized(handler: (() => void) | null): void {
  onUnauthorized = handler;
}

export type ApiIssue = {
  path: string;
  message: string;
};

export class ApiError extends Error {
  status: number;
  issues?: ApiIssue[];

  constructor(message: string, status: number, issues?: ApiIssue[]) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.issues = issues;
  }
}

export type RequestOptions = RequestInit & {
  timeoutMs?: number;
};

const DEFAULT_TIMEOUT_MS = 10_000;

// The API's free host sleeps after 15 idle minutes and takes about a minute to
// wake. Until it has answered recently, requests may wait that long.
const WAKE_UP_MS = 75_000;
const AWAKE_FOR_MS = 14 * 60_000;

let lastAnswerAt: number | null = null;
// When the current wait for a sleeping server began. Shared by every request,
// so retries use up what is left of it instead of each waiting a full minute.
let wakingSince: number | null = null;

export const isServerAwake = (): boolean =>
  lastAnswerAt !== null && Date.now() - lastAnswerAt < AWAKE_FOR_MS;

const timeoutFor = (requestedMs: number): number => {
  if (isServerAwake()) return requestedMs;
  const now = Date.now();
  // A wait that ran out a while ago is over; a new attempt gets a new one.
  if (wakingSince === null || now - wakingSince > WAKE_UP_MS + 30_000) {
    wakingSince = now;
  }
  return Math.max(requestedMs, wakingSince + WAKE_UP_MS - now);
};

export async function request<T>(
  path: string,
  init?: RequestOptions,
): Promise<T> {
  const { timeoutMs = DEFAULT_TIMEOUT_MS, ...fetchInit } = init ?? {};
  const headers = new Headers(fetchInit?.headers ?? {});
  const body = fetchInit?.body;

  if (
    body != null &&
    !(body instanceof FormData) &&
    !headers.has("Content-Type")
  ) {
    headers.set("Content-Type", "application/json");
  }

  let sentToken = false;
  if (accessTokenGetter && !headers.has("Authorization")) {
    try {
      const token = await accessTokenGetter();
      if (token) {
        headers.set("Authorization", `Bearer ${token}`);
        sentToken = true;
      }
    } catch {
      // The session couldn't be checked. Sending the request without a token
      // would come back as a 401 and sign the user out, so fail it like any
      // other network error.
      throw new ApiError("Could not check the session", 0);
    }
  }

  const performFetch = async (): Promise<Response> => {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), timeoutFor(timeoutMs));

    const externalSignal = fetchInit.signal;
    if (externalSignal) {
      if (externalSignal.aborted) {
        controller.abort();
      } else {
        externalSignal.addEventListener("abort", () => controller.abort(), {
          once: true,
        });
      }
    }

    try {
      const response = await fetch(`${API_BASE_URL}${path}`, {
        ...fetchInit,
        headers,
        signal: controller.signal,
      });
      // 502-504 come from the host while the API is still starting.
      if (response.status < 502 || response.status > 504) {
        lastAnswerAt = Date.now();
        wakingSince = null;
      }
      return response;
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") {
        throw new ApiError("Request timed out", 0);
      }
      // No connection at all, so this wasn't a wait for the server.
      wakingSince = null;
      throw new ApiError(
        error instanceof Error ? error.message : "Network request failed",
        0,
      );
    } finally {
      clearTimeout(timeout);
    }
  };

  let response = await performFetch();

  // An expired access token is routine: try a single silent refresh and retry
  // before deciding the session is really dead.
  if (response.status === 401 && sentToken && sessionRefresher) {
    let refreshedToken: string | null;
    try {
      refreshedToken = await sessionRefresher();
    } catch {
      // Not rejected, just unreachable: keep the session.
      throw new ApiError("Could not refresh the session", 0);
    }
    if (refreshedToken) {
      headers.set("Authorization", `Bearer ${refreshedToken}`);
      response = await performFetch();
    }
  }

  if (!response.ok) {
    const errorText = await response.text();
    let message = errorText || "Request failed";
    let issues: ApiIssue[] | undefined;
    try {
      const parsed = JSON.parse(errorText) as {
        error?: string;
        issues?: ApiIssue[];
      };
      if (parsed.error) {
        message = parsed.error;
      }
      issues = parsed.issues;
    } catch {
      // Keep raw text as the message when the body is not JSON.
    }
    if (response.status === 401) {
      onUnauthorized?.();
    }
    throw new ApiError(message, response.status, issues);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}
