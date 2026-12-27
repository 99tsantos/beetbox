import type { LanguageCode } from "../../i18n";
import { radius } from "../../theme/tokens";
import ESFlagIcon from "./ESFlagIcon";
import PTFlagIcon from "./PTFlagIcon";
import UKFlagIcon from "./UKFlagIcon";

const flags = { en: UKFlagIcon, es: ESFlagIcon, pt: PTFlagIcon } as const;

/** The flag beside a language's code. Never on its own: a flag is a country. */
export default function LanguageFlag({ language }: { language: LanguageCode }) {
  const Flag = flags[language];
  return <Flag style={{ borderRadius: radius.xs }} />;
}
