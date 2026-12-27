import { Redirect } from "expo-router";

import { useIntro } from "@/components/IntroProvider";
import { useT } from "@/i18n/LanguageProvider";
import SignInScreen from "@/screens/SignInScreen";

export default function SignInRoute() {
  const t = useT();
  const { introSeen } = useIntro();

  if (!introSeen) {
    return <Redirect href="/intro" />;
  }
  return <SignInScreen t={t} />;
}
