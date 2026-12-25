import { useLocalSearchParams } from "expo-router";
import { useLeaveCount } from "@/hooks/useLeaveCount";
import { useT } from "@/i18n/LanguageProvider";
import RecipeFormScreen from "@/screens/RecipeFormScreen";

export default function EditRecipeRoute() {
  const t = useT();
  const { id } = useLocalSearchParams<{ id: string }>();
  // Remount per recipe and per visit, so leaving discards unsaved edits.
  const leaveCount = useLeaveCount();

  return (
    <RecipeFormScreen
      key={`${id}-${leaveCount}`}
      t={t}
      mode="edit"
      recipeId={id}
    />
  );
}
