import { useT } from "@/i18n/LanguageProvider";
import SignInScreen from "@/screens/SignInScreen";

export default function SignInRoute() {
  const t = useT();

  return <SignInScreen t={t} />;
}
