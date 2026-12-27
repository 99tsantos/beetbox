// One import per weight: the package's index would bundle all twelve.
import { SchibstedGrotesk_400Regular } from "@expo-google-fonts/schibsted-grotesk/400Regular";
import { SchibstedGrotesk_600SemiBold } from "@expo-google-fonts/schibsted-grotesk/600SemiBold";
import { SchibstedGrotesk_700Bold } from "@expo-google-fonts/schibsted-grotesk/700Bold";
import { SchibstedGrotesk_800ExtraBold } from "@expo-google-fonts/schibsted-grotesk/800ExtraBold";
import type { Session } from "@supabase/supabase-js";
import { QueryClientProvider } from "@tanstack/react-query";
import { useFonts } from "expo-font";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Toast, { BaseToast, type ToastConfig } from "react-native-toast-message";

import {
  getSession,
  refreshSession,
  retrySession,
  signOut,
  subscribeToAuth,
} from "../apis/auth";
import {
  ApiError,
  setAccessTokenGetter,
  setOnUnauthorized,
  setSessionRefresher,
} from "../apis/client";
import ErrorState from "../components/ErrorState";
import { IntroProvider, useIntro } from "../components/IntroProvider";
import TipOverlay from "../components/tips/TipOverlay";
import { TipsProvider } from "../components/tips/TipsProvider";
import { userEmailKey } from "../hooks/useUserEmail";
import { LanguageProvider, useLanguage, useT } from "../i18n/LanguageProvider";
import { queryClient } from "../lib/queryClient";
import { restoreSavedCache, switchSavedCacheUser } from "../lib/savedCache";
import { makeStyles, ThemeProvider, useTheme } from "../theme/ThemeProvider";
import { size, space, text } from "../theme/tokens";
import { installWebFocusStyle } from "../theme/webFocus";

installWebFocusStyle();

export default function RootLayout() {
  return (
    <ThemeProvider>
      <LanguageProvider>
        <IntroProvider>
          <RootContent />
        </IntroProvider>
      </LanguageProvider>
    </ThemeProvider>
  );
}

function RootContent() {
  const styles = useStyles();
  const { color } = useTheme();
  const t = useT();
  const { ready: languageReady } = useLanguage();
  const { introSeen } = useIntro();
  const [session, setSession] = useState<Session | null>(null);
  const [sessionReady, setSessionReady] = useState(false);
  // There is a stored session, but it expired and couldn't be refreshed.
  const [sessionUnreachable, setSessionUnreachable] = useState(false);
  const activeRef = useRef(true);
  // Whose data the query cache holds; undefined until the session is known.
  const cachedUserId = useRef<string | null | undefined>(undefined);
  // Set while the saved lists are being read at startup.
  const restoring = useRef<Promise<void> | null>(null);
  // On a font load error the app falls back to the system font.
  const [fontsLoaded, fontError] = useFonts({
    SchibstedGrotesk_400Regular,
    SchibstedGrotesk_600SemiBold,
    SchibstedGrotesk_700Bold,
    SchibstedGrotesk_800ExtraBold,
  });

  // The one place a session enters the app: from storage at startup, and from
  // every auth event.
  const applySession = useCallback(async (nextSession: Session | null) => {
    const userId = nextSession?.user.id ?? null;
    if (cachedUserId.current === undefined && userId) {
      // Startup: open with the lists this user last saw.
      cachedUserId.current = userId;
      restoring.current = restoreSavedCache(userId).finally(() => {
        restoring.current = null;
      });
    } else if (userId !== cachedUserId.current) {
      // Clear cached data only when the user actually changes. Supabase
      // re-fires SIGNED_IN whenever a web tab becomes visible again, and a
      // clear there would blank every screen and refetch everything.
      cachedUserId.current = userId;
      switchSavedCacheUser(userId);
    }
    if (restoring.current) await restoring.current;
    // Signed out, or another user, in the meantime.
    if (!activeRef.current || cachedUserId.current !== userId) return;

    setSession(nextSession);
    setSessionUnreachable(false);
    // Settings shows the email; keep it in step with every auth event
    // (sign-in, token refresh, user updated), not just a change of user.
    queryClient.setQueryData(userEmailKey, nextSession?.user.email ?? null);
  }, []);

  const loadSession = useCallback(
    async (load = getSession) => {
      setSessionReady(false);
      try {
        await applySession(await load());
      } catch (error) {
        console.warn("Could not restore the session", error);
        if (activeRef.current) {
          setSessionUnreachable(true);
        }
      } finally {
        if (activeRef.current) {
          setSessionReady(true);
        }
      }
    },
    [applySession],
  );

  useEffect(() => {
    activeRef.current = true;
    void loadSession();

    const unsubscribe = subscribeToAuth((event, nextSession) => {
      if (!activeRef.current) {
        return;
      }
      // Also sent when the stored session couldn't be refreshed at startup;
      // loadSession tells that apart from being signed out.
      if (event === "INITIAL_SESSION" && !nextSession) {
        return;
      }

      void applySession(nextSession).then(() => {
        if (activeRef.current) {
          setSessionReady(true);
        }
      });
    });

    setAccessTokenGetter(
      async () => (await getSession())?.access_token ?? null,
    );
    setSessionRefresher(refreshSession);
    setOnUnauthorized(() => {
      // Local scope always drops the dead client session, even when the
      // refresh-token revoke request fails (e.g. offline).
      void signOut("local").catch((error) => {
        console.error("Could not sign out after 401", error);
      });
    });

    return () => {
      activeRef.current = false;
      unsubscribe();
      setAccessTokenGetter(null);
      setSessionRefresher(null);
      setOnUnauthorized(null);
    };
  }, [applySession, loadSession]);

  // Toasts follow the theme: a raised card with a herb (success) or beet
  // (error) edge.
  const toastConfig = useMemo<ToastConfig>(() => {
    const toast =
      (edge: object) =>
      (params: { text1?: string; text2?: string; onPress: () => void }) => (
        <BaseToast
          text1={params.text1}
          text2={params.text2}
          onPress={params.onPress}
          style={[styles.toast, edge]}
          contentContainerStyle={styles.toastContent}
          text1Style={styles.toastTitle}
          text2Style={styles.toastBody}
          text1NumberOfLines={2}
          text2NumberOfLines={3}
        />
      );
    return {
      success: toast(styles.toastSuccess),
      error: toast(styles.toastError),
      info: toast(styles.toastSuccess),
    };
  }, [styles]);

  if (
    !sessionReady ||
    !languageReady ||
    introSeen === null ||
    (!fontsLoaded && !fontError)
  ) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator
          color={color.ink}
          accessibilityLabel={t.common.loading}
        />
      </View>
    );
  }

  // Offline at startup. Supabase keeps retrying, and its next event replaces
  // this screen without a tap.
  if (sessionUnreachable && !session) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <ErrorState
          t={t}
          error={new ApiError("Could not restore the session", 0)}
          onRetry={() => void loadSession(retrySession)}
        />
      </SafeAreaView>
    );
  }

  return (
    <QueryClientProvider client={queryClient}>
      <TipsProvider userId={session?.user.id ?? null}>
        {/* Light status-bar icons, because the strip behind them is herb. */}
        <StatusBar style="light" />
        {/* Keeps every screen clear of the status bar and the system
            navigation bar (Android draws edge-to-edge). The top inset is
            herb so it reads as part of the header band; the bottom inset
            stays on the screen ground. */}
        <SafeAreaView style={styles.topInset} edges={["top"]}>
          <SafeAreaView style={styles.safeArea} edges={["bottom"]}>
            <Stack screenOptions={{ headerShown: false }}>
              <Stack.Protected guard={!!session}>
                <Stack.Screen name="index" />
                <Stack.Screen name="(tabs)" />
              </Stack.Protected>
              <Stack.Protected guard={!session}>
                <Stack.Screen name="sign-in" />
              </Stack.Protected>
              {/* Open signed in too: Settings replays it. */}
              <Stack.Screen name="intro" />
            </Stack>
          </SafeAreaView>
        </SafeAreaView>
        <TipOverlay />
      </TipsProvider>
      <Toast config={toastConfig} />
    </QueryClientProvider>
  );
}

const useStyles = makeStyles((color) => ({
  topInset: {
    flex: 1,
    backgroundColor: color.band,
  },
  safeArea: {
    flex: 1,
    backgroundColor: color.ground,
  },
  toast: {
    backgroundColor: color.raised,
    borderLeftWidth: space.xs,
    borderWidth: size.hairline,
    borderColor: color.line,
    height: undefined,
    minHeight: 60,
  },
  toastSuccess: {
    borderLeftColor: color.ink,
  },
  toastError: {
    borderLeftColor: color.danger,
  },
  toastContent: {
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
  },
  toastTitle: {
    ...text.label,
    color: color.ink,
  },
  toastBody: {
    ...text.caption,
    color: color.inkMuted,
  },
  loading: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: color.ground,
  },
}));
