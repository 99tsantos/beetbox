import { useRouter } from "expo-router";
import { signOut } from "@/apis/auth";
import { useCategoriesQuery } from "@/hooks/queries/useCategories";
import { useHouseholdQuery } from "@/hooks/queries/useHousehold";
import { useSupermarketsQuery } from "@/hooks/queries/useSupermarkets";
import { useAppCurrency } from "@/hooks/useAppCurrency";
import SettingsScreen from "@/screens/SettingsScreen";
import { useAppLanguage } from "../_layout";

export default function SettingsRoute() {
  const { language, setLanguage, t, userEmail } = useAppLanguage();
  const { currency, changeCurrency } = useAppCurrency();
  const { data: categories } = useCategoriesQuery();
  const { data: supermarkets } = useSupermarketsQuery();
  const { data: household } = useHouseholdQuery();
  const router = useRouter();

  return (
    <SettingsScreen
      language={language}
      onLanguageChange={setLanguage}
      currency={currency}
      onCurrencyChange={changeCurrency}
      categoryCount={categories?.length ?? null}
      supermarketCount={supermarkets?.length ?? null}
      memberCount={household?.members.length ?? null}
      userEmail={userEmail}
      onManageCategories={() => router.push("/settings/manage-categories")}
      onManageSupermarkets={() => router.push("/settings/manage-supermarkets")}
      onManageHousehold={() => router.push("/settings/household")}
      onSignOut={signOut}
      t={t}
    />
  );
}
