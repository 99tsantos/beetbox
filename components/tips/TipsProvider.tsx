import {
  createContext,
  type ReactNode,
  type RefObject,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import {
  clearSeenTips,
  getSeenTips,
  saveSeenTips,
  type TipId,
} from "../../lib/tips";

/** Anything with a position on screen: a view, a button, a text input. */
export type Measurable = {
  measureInWindow: (
    callback: (x: number, y: number, width: number, height: number) => void,
  ) => void;
};

export type Tip = {
  id: TipId;
  /** The tab's main action, kept bright while the rest is dimmed. */
  targetRef: RefObject<Measurable | null>;
  /** The area the target scrolls in; outside it the target can't be seen. */
  viewportRef?: RefObject<Measurable | null>;
  /** What tapping the bright spot does. */
  onPressTarget: () => void;
};

type TipsContextValue = {
  openTip: Tip | null;
  /** False until the flags are read, so a seen tip never flashes. */
  isUnseen: (id: TipId) => boolean;
  showTip: (tip: Tip) => void;
  /** Takes the tip off screen without marking it seen. */
  hideTip: (id: TipId) => void;
  /** The user is done with the open tip: it won't come back. */
  closeTip: () => void;
  /** The tab rendered again, so the open tip's target may have moved. */
  remeasureTip: () => void;
  /** Set by the overlay while a tip is open. */
  remeasureRef: RefObject<(() => void) | null>;
  /** Every tip shows again on the next visit to its tab. */
  replayTips: () => Promise<void>;
};

const TipsContext = createContext<TipsContextValue | undefined>(undefined);

export function TipsProvider({
  userId,
  children,
}: {
  /** Null when signed out: no tips. */
  userId: string | null;
  children: ReactNode;
}) {
  const [seen, setSeen] = useState<{ userId: string; ids: TipId[] } | null>(
    null,
  );
  const [openTip, setOpenTip] = useState<Tip | null>(null);

  useEffect(() => {
    if (!userId) {
      return;
    }
    let active = true;
    void getSeenTips(userId).then((ids) => {
      if (active) {
        setSeen({ userId, ids });
      }
    });
    return () => {
      active = false;
    };
  }, [userId]);

  // Flags read for a previous user don't count.
  const seenIds = seen && seen.userId === userId ? seen.ids : null;

  // A ref, not state: every tab reads this context and asks for this after each
  // render, so a state change here would render them forever.
  const remeasureRef = useRef<(() => void) | null>(null);
  const remeasureTip = useCallback(() => remeasureRef.current?.(), []);

  const showTip = useCallback((tip: Tip) => setOpenTip(tip), []);

  const hideTip = useCallback((id: TipId) => {
    setOpenTip((current) => (current?.id === id ? null : current));
  }, []);

  const closeTip = useCallback(() => {
    if (!userId || !seenIds || !openTip) {
      return;
    }
    const ids = [...seenIds, openTip.id];
    setSeen({ userId, ids });
    setOpenTip(null);
    // If saving fails, the tip only comes back on the next launch.
    saveSeenTips(userId, ids).catch((error) => {
      console.error("Could not save the seen tips", error);
    });
  }, [userId, seenIds, openTip]);

  const replayTips = useCallback(async () => {
    if (!userId) {
      return;
    }
    await clearSeenTips(userId);
    setSeen({ userId, ids: [] });
  }, [userId]);

  const value = useMemo(
    () => ({
      openTip,
      isUnseen: (id: TipId) => seenIds !== null && !seenIds.includes(id),
      showTip,
      hideTip,
      closeTip,
      remeasureTip,
      remeasureRef,
      replayTips,
    }),
    [openTip, seenIds, showTip, hideTip, closeTip, remeasureTip, replayTips],
  );

  return <TipsContext.Provider value={value}>{children}</TipsContext.Provider>;
}

export function useTips(): TipsContextValue {
  const context = useContext(TipsContext);
  if (!context) {
    throw new Error("useTips must be used within TipsProvider");
  }
  return context;
}
