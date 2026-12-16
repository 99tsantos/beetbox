import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getActiveTranslations } from "../i18n";
import { getPreferredCurrency, setPreferredCurrency } from "../lib/currency";
import type { CurrencyCode } from "../lib/money";
import { showError } from "../lib/toast";

// One shared cache entry, so every mounted tab sees a change made in Settings
// right away (tabs stay mounted; per-screen state would keep the old value).
// Reads are snapshot into price observations, so this setting only affects
// future captures.
const currencyKey = ["preferred-currency"] as const;

export function useAppCurrency() {
  const queryClient = useQueryClient();
  const { data } = useQuery({
    queryKey: currencyKey,
    queryFn: getPreferredCurrency,
    staleTime: Infinity,
  });

  // The choice applies at once; if the device can't store it, say so (it
  // falls back on the next launch).
  const changeCurrency = (next: CurrencyCode) => {
    queryClient.setQueryData(currencyKey, next);
    setPreferredCurrency(next).catch((error) => {
      console.error("Could not save the currency", error);
      showError(getActiveTranslations().settings.currencySaveError);
    });
  };

  return { currency: data ?? null, changeCurrency };
}
