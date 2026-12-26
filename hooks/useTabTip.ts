import { useIsFocused } from "expo-router";
import { useEffect, useRef } from "react";

import { type Tip, useTips } from "../components/tips/TipsProvider";

type TabTip = Tip & {
  /**
   * The tab has settled: its data loaded without an error and nothing is about
   * to move the target. Until then no tip shows.
   */
  ready: boolean;
};

/** Shows a tab's one-time tip on its first visit. Call it once per tab screen. */
export function useTabTip({
  id,
  ready,
  targetRef,
  viewportRef,
  onPressTarget,
}: TabTip): void {
  const isFocused = useIsFocused();
  const { isUnseen, showTip, hideTip } = useTips();
  const show = isFocused && ready && isUnseen(id);

  // The latest handler, so a new function each render doesn't reopen the tip.
  const onPressRef = useRef(onPressTarget);
  useEffect(() => {
    onPressRef.current = onPressTarget;
  });

  useEffect(() => {
    if (!show) {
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
}
