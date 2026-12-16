import { useT } from "@/i18n/LanguageProvider";
import HouseholdScreen from "@/screens/HouseholdScreen";

export default function HouseholdRoute() {
  const t = useT();

  return <HouseholdScreen t={t} />;
}
