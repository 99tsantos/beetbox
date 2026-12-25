import AsyncStorage from "@react-native-async-storage/async-storage";
import { getLocales } from "expo-localization";

import { type LanguageCode, translations } from "../i18n";

const LANGUAGE_STORAGE_KEY = "preferredLanguage";

// App language: persisted in AsyncStorage per device, defaulting to the
// device language when it is one we ship (en/es/pt), otherwise English.
const isSupportedLanguage = (value: unknown): value is LanguageCode =>
  typeof value === "string" && Object.hasOwn(translations, value);

export const languageFromDevice = (): LanguageCode => {
  try {
    // A user can list several languages; take the first one we have.
    for (const locale of getLocales()) {
      if (isSupportedLanguage(locale.languageCode)) {
        return locale.languageCode;
      }
    }
  } catch {
    // Fall through to English.
  }
  return "en";
};

export const getPreferredLanguage = async (): Promise<LanguageCode> => {
  try {
    const stored = await AsyncStorage.getItem(LANGUAGE_STORAGE_KEY);
    return isSupportedLanguage(stored) ? stored : languageFromDevice();
  } catch {
    return languageFromDevice();
  }
};

export const setPreferredLanguage = async (language: LanguageCode) => {
  await AsyncStorage.setItem(LANGUAGE_STORAGE_KEY, language);
};
