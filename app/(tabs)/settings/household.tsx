import HouseholdScreen from "@/screens/HouseholdScreen";
import { useAppLanguage } from "../../_layout";

export default function HouseholdRoute() {
  const { t } = useAppLanguage();

  return <HouseholdScreen t={t} />;
}
