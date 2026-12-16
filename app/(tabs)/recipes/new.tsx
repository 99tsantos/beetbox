import { useLeaveCount } from "@/hooks/useLeaveCount";
import { useT } from "@/i18n/LanguageProvider";
import RecipeFormScreen from "@/screens/RecipeFormScreen";

export default function NewRecipeRoute() {
  const t = useT();
  // Fresh form on every visit (tab routes stay mounted).
  const leaveCount = useLeaveCount();

  return <RecipeFormScreen key={leaveCount} t={t} mode="create" />;
}
