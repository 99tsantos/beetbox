import { useT } from "@/i18n/LanguageProvider";
import ManageSupermarketsScreen from "@/screens/ManageSupermarketsScreen";

export default function ManageSupermarketsRoute() {
  const t = useT();

  return <ManageSupermarketsScreen t={t} />;
}
