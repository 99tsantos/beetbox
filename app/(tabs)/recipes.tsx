import { useT } from "@/i18n/LanguageProvider";
import RecipesScreen from "@/screens/RecipesScreen";

export default function RecipesRoute() {
  const t = useT();

  return <RecipesScreen t={t} />;
}
