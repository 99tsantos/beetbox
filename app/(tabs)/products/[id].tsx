import { useLocalSearchParams } from "expo-router";
import { useT } from "@/i18n/LanguageProvider";
import IngredientDetailScreen from "@/screens/IngredientDetailScreen";

export default function IngredientDetailRoute() {
  const t = useT();
  const { id } = useLocalSearchParams<{ id?: string | string[] }>();
  // "" renders the screen's not-found state instead of requesting
  // /ingredients/undefined.
  const ingredientId = typeof id === "string" ? id : "";

  return <IngredientDetailScreen t={t} ingredientId={ingredientId} />;
}
