import { Redirect, useLocalSearchParams, useRouter } from "expo-router";
import { useRef } from "react";

import { useIntro } from "@/components/IntroProvider";
import IntroScreen from "@/screens/IntroScreen";

export default function IntroRoute() {
  const router = useRouter();
  const { introSeen, markIntroSeen } = useIntro();
  const closingRef = useRef(false);
  // Opened on purpose, from Settings or the sign-in back button.
  const replay = useLocalSearchParams<{ replay?: string }>().replay === "1";

  // Signed out, the router falls back to this route for any address, so a
  // seen intro moves on by itself. This also closes it on the first run, and
  // replaces it so it isn't left underneath the app after signing in.
  if (introSeen && !replay) {
    return <Redirect href="/sign-in" />;
  }

  const handleFinish = () => {
    markIntroSeen();
    if (!replay) {
      return;
    }
    // A double tap would also close the screen underneath.
    if (closingRef.current) {
      return;
    }
    closingRef.current = true;
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/");
    }
  };

  return <IntroScreen replay={replay} onFinish={handleFinish} />;
}
