import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

import { getIntroSeen, saveIntroSeen } from "../lib/intro";

type IntroContextValue = {
  /** Null until the flag is read. */
  introSeen: boolean | null;
  markIntroSeen: () => void;
};

const IntroContext = createContext<IntroContextValue | undefined>(undefined);

export function IntroProvider({ children }: { children: ReactNode }) {
  const [introSeen, setIntroSeen] = useState<boolean | null>(null);

  useEffect(() => {
    let active = true;
    void getIntroSeen().then((seen) => {
      if (active) {
        setIntroSeen(seen);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const markIntroSeen = useCallback(() => {
    setIntroSeen(true);
    // If saving fails, the intro only comes back on the next launch.
    saveIntroSeen().catch((error) => {
      console.error("Could not save the intro flag", error);
    });
  }, []);

  const value = useMemo(
    () => ({ introSeen, markIntroSeen }),
    [introSeen, markIntroSeen],
  );

  return (
    <IntroContext.Provider value={value}>{children}</IntroContext.Provider>
  );
}

export function useIntro(): IntroContextValue {
  const context = useContext(IntroContext);
  if (!context) {
    throw new Error("useIntro must be used within IntroProvider");
  }
  return context;
}
