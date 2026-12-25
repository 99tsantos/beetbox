import { useLocalSearchParams } from "expo-router";
import { useT } from "@/i18n/LanguageProvider";
import RecipeDetailScreen from "@/screens/RecipeDetailScreen";

export default function RecipeDetailRoute() {
  const t = useT();
  const { id } = useLocalSearchParams<{ id: string }>();

  // Keyed by id: the route stays mounted, so screen state (a failed hero
  // image, an open sheet) must not carry over to the next recipe.
  return <RecipeDetailScreen key={id} t={t} recipeId={id} />;
}
