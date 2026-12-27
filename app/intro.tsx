import { useLocalSearchParams, useRouter } from "expo-router";

import { useIntro } from "@/components/IntroProvider";
import IntroScreen from "@/screens/IntroScreen";

export default function IntroRoute() {
  const router = useRouter();
  const { markIntroSeen } = useIntro();
  // Opened from Settings: it closes back to there instead of to sign-in.
  const replay = useLocalSearchParams<{ replay?: string }>().replay === "1";

  const handleFinish = () => {
    markIntroSeen();
    if (!replay) {
      // Replace, so the intro isn't left underneath the app after signing in.
      router.replace("/sign-in");
    } else if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/");
    }
  };

  return <IntroScreen replay={replay} onFinish={handleFinish} />;
}
