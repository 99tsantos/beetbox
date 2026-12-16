import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";

import {
  getPreferredLanguage,
  languageFromDevice,
  setPreferredLanguage,
} from "../lib/language";
import { showError } from "../lib/toast";
import {
  type LanguageCode,
  setActiveLanguage,
  type TranslationDictionary,
  translations,
} from ".";

type LanguageContextValue = {
  language: LanguageCode;
  setLanguage: (language: LanguageCode) => void;
  /** False until the saved (or device) language has been read. */
  ready: boolean;
};

const LanguageContext = createContext<LanguageContextValue | undefined>(
  undefined,
);

export function LanguageProvider({ children }: { children: ReactNode }) {
  // Start in the device language so the first frame (the loading screen)
  // already matches; a saved choice replaces it once read.
  const [language, setLanguageState] =
    useState<LanguageCode>(languageFromDevice);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;
    void getPreferredLanguage().then((stored) => {
      if (active) {
        setLanguageState(stored);
        setReady(true);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  // Code outside React (the global mutation error toast) reads the active
  // dictionary; keep it in step with the selected language.
  useEffect(() => {
    setActiveLanguage(language);
  }, [language]);

  const setLanguage = useCallback((next: LanguageCode) => {
    setLanguageState(next);
    setPreferredLanguage(next).catch((error) => {
      console.error("Could not save the language", error);
      showError(translations[next].settings.languageSaveError);
    });
  }, []);

  return (
    <LanguageContext.Provider value={{ language, setLanguage, ready }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage(): LanguageContextValue {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error("useLanguage must be used within LanguageProvider");
  }
  return context;
}

/** The dictionary for the selected language. */
export function useT(): TranslationDictionary {
  return translations[useLanguage().language];
}
