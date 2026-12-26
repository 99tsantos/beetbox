import { useIsFocused } from "expo-router";
import { useEffect, useRef } from "react";

import { type Tip, useTips } from "../components/tips/TipsProvider";
import { getFocusedInput } from "../lib/focusInput";

type TabTip = Tip & {
  /**
   * The tab has settled: its data loaded without an error and nothing is about
   * to move the target. Until then no tip shows.
   */
  ready: boolean;
  /**
   * Something is typed or open on the tab. A tab is usable while it loads, so
   * the tip waits for the next visit instead of covering it.
   */
  busy?: boolean;
};

/** Shows a tab's one-time tip on its first visit. Call it once per tab screen. */
export function useTabTip({
  id,
  ready,
  busy = false,
  targetRef,
  viewportRef,
  onPressTarget,
}: TabTip): void {
  const isFocused = useIsFocused();
  const { isUnseen, showTip, hideTip, remeasureTip } = useTips();
  const show = isFocused && ready && isUnseen(id);

  // The latest values, read when the tip opens or is pressed: a change in them
  // must not open or reopen it.
  const onPressRef = useRef(onPressTarget);
  const busyRef = useRef(busy);
  useEffect(() => {
    onPressRef.current = onPressTarget;
    busyRef.current = busy;
  });

  // A field on the tab the user came from can still have focus; only one
  // focused since then means they are typing here.
  const inputOnArrivalRef = useRef<unknown>(null);
  useEffect(() => {
    if (isFocused) {
      inputOnArrivalRef.current = getFocusedInput();
    }
  }, [isFocused]);

  useEffect(() => {
    if (!show) {
      return;
    }
    const input = getFocusedInput();
    const typing = input !== null && input !== inputOnArrivalRef.current;
    if (busyRef.current || typing) {
      return;
    }
    showTip({
      id,
      targetRef,
      viewportRef,
      onPressTarget: () => onPressRef.current(),
    });
    return () => hideTip(id);
  }, [show, id, targetRef, viewportRef, showTip, hideTip]);

  // No dependencies: whatever moves the target renders the tab.
  useEffect(() => {
    if (show) {
      remeasureTip();
    }
  });
}
