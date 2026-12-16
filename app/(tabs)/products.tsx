import { useT } from "@/i18n/LanguageProvider";
import IngredientsScreen from "@/screens/IngredientsScreen";

export default function IngredientsRoute() {
  const t = useT();

  return <IngredientsScreen t={t} />;
}
