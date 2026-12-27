import { useEffect, useState } from "react";

import { subscribeToNotices, type ToastNotice } from "../lib/toast";

/**
 * What the last toast said while this sheet is open. A native Modal draws
 * above the app's toast, so the sheet has to show the message itself. Cleared
 * when the sheet closes or `contentKey` changes.
 */
export function useSheetNotice(visible: boolean, contentKey?: string | null) {
  const [notice, setNotice] = useState<ToastNotice | null>(null);

  // biome-ignore lint/correctness/useExhaustiveDependencies: contentKey only clears the message.
  useEffect(() => {
    if (!visible) return;
    const unsubscribe = subscribeToNotices(setNotice);
    return () => {
      unsubscribe();
      setNotice(null);
    };
  }, [visible, contentKey]);

  return notice;
}
