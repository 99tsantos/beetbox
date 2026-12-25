import { useT } from "@/i18n/LanguageProvider";
import ExpenseLedgerScreen from "@/screens/ExpenseLedgerScreen";

export default function ExpensesRoute() {
  const t = useT();

  return <ExpenseLedgerScreen t={t} />;
}
