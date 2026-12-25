import { useT } from "@/i18n/LanguageProvider";
import ShoppingListScreen from "@/screens/ShoppingListScreen";

export default function ShoppingListRoute() {
  const t = useT();

  return <ShoppingListScreen t={t} />;
}
