import { useT } from "@/i18n/LanguageProvider";
import ManageCategoriesScreen from "@/screens/ManageCategoriesScreen";

export default function ManageCategoriesRoute() {
  const t = useT();

  return <ManageCategoriesScreen t={t} type="INGREDIENT" />;
}
