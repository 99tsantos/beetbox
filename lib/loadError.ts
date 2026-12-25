import { ApiError } from "../apis/client";
import type { TranslationDictionary } from "../i18n";

/** What a screen says when its data didn't load. */
export function loadErrorMessage(
  error: unknown,
  t: TranslationDictionary,
): string {
  const { errors } = t.common;
  if (error instanceof ApiError && error.status === 0) {
    return errors.network;
  }
  if (error instanceof ApiError && error.status === 429) {
    return errors.tooManyRequests;
  }
  return errors.requestFailed;
}
