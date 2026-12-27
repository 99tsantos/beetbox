import Toast from "react-native-toast-message";

import { ApiError } from "../apis/client";
import { getActiveTranslations } from "../i18n";

export type ToastNotice = {
  type: "success" | "error";
  title: string;
  body?: string;
};

// Open sheets listen, because a native Modal covers the toast (see
// hooks/useSheetNotice.ts). The toast still shows as well: a message sent just
// before its sheet closes must outlive the sheet.
const listeners = new Set<(notice: ToastNotice) => void>();

export function subscribeToNotices(
  listener: (notice: ToastNotice) => void,
): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function show(notice: ToastNotice): void {
  Toast.show({ type: notice.type, text1: notice.title, text2: notice.body });
  for (const listener of listeners) listener(notice);
}

export function showSuccess(message: string): void {
  show({ type: "success", title: message });
}

// For errors the app explains itself (translated copy instead of the
// server's English message).
export function showError(message: string): void {
  show({ type: "error", title: message });
}

// Shows a failed request in the app's language. The server's `error` text is
// English and meant for logs, so it is never shown: callers pass the
// localized `fallback`, or map a known status to a specific message first.
export function showApiError(error: unknown, fallback: string): void {
  const { errors } = getActiveTranslations().common;

  if (error instanceof ApiError && error.status === 0) {
    show({ type: "error", title: fallback, body: errors.network });
    return;
  }
  if (error instanceof ApiError && error.status === 429) {
    show({ type: "error", title: errors.tooManyRequests });
    return;
  }

  show({ type: "error", title: fallback });
}
