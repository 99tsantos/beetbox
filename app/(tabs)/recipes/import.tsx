import { useLeaveCount } from "@/hooks/useLeaveCount";
import { useT } from "@/i18n/LanguageProvider";
import RecipeImportScreen from "@/screens/RecipeImportScreen";

export default function RecipeImportRoute() {
  const t = useT();
  // Start from the paste step on every visit, not the last review.
  const leaveCount = useLeaveCount();

  return <RecipeImportScreen key={leaveCount} t={t} />;
}
