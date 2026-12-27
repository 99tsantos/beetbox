import { useRouter } from "expo-router";
import { signOut } from "@/apis/auth";
import { useTips } from "@/components/tips/TipsProvider";
import { useCategoriesQuery } from "@/hooks/queries/useCategories";
import { useHouseholdQuery } from "@/hooks/queries/useHousehold";
import { useSupermarketsQuery } from "@/hooks/queries/useSupermarkets";
import { useAppCurrency } from "@/hooks/useAppCurrency";
import { useUserEmail } from "@/hooks/useUserEmail";
import SettingsScreen from "@/screens/SettingsScreen";

export default function SettingsRoute() {
  const { currency, changeCurrency } = useAppCurrency();
  const { data: categories } = useCategoriesQuery();
  const { data: supermarkets } = useSupermarketsQuery();
  const { data: household } = useHouseholdQuery();
  const userEmail = useUserEmail();
  const { replayTips } = useTips();
  const router = useRouter();

  return (
    <SettingsScreen
      currency={currency}
      onCurrencyChange={changeCurrency}
      categoryCount={categories?.length ?? null}
      supermarketCount={supermarkets?.length ?? null}
      memberCount={household?.members.length ?? null}
      userEmail={userEmail}
      onManageCategories={() => router.push("/settings/manage-categories")}
      onManageSupermarkets={() => router.push("/settings/manage-supermarkets")}
      onManageHousehold={() => router.push("/settings/household")}
      onReplayIntro={async () => {
        await replayTips();
        // Not push: a double tap would stack two intros.
        router.navigate("/intro?replay=1");
      }}
      onSignOut={signOut}
    />
  );
}
