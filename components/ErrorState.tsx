import { Pressable, ScrollView, Text } from "react-native";

import type { TranslationDictionary } from "../i18n";
import { loadErrorMessage } from "../lib/loadError";
import { makeStyles } from "../theme/ThemeProvider";
import { radius, size, space, text } from "../theme/tokens";
import Beet from "./mascots/Beet";

type ErrorStateProps = {
  t: TranslationDictionary;
  error: unknown;
  onRetry: () => void;
};

/**
 * Fills a screen or section whose data didn't load. When older data is still
 * on screen, use ErrorBanner above it instead. Retrying puts the query back in
 * its loading state, so the screen shows its spinner meanwhile. It scrolls when
 * the screen is short, so its parent needs a bounded height (flex: 1).
 */
export default function ErrorState({ t, error, onRetry }: ErrorStateProps) {
  const styles = useStyles();
  return (
    <ScrollView
      contentContainerStyle={styles.container}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      <Beet pose="unplugged" />
      <Text style={styles.message} accessibilityRole="alert">
        {loadErrorMessage(error, t)}
      </Text>
      <Pressable
        onPress={onRetry}
        accessibilityRole="button"
        style={({ pressed }) => [styles.button, pressed && styles.pressed]}
      >
        <Text style={styles.buttonText}>{t.common.errors.retry}</Text>
      </Pressable>
    </ScrollView>
  );
}

const useStyles = makeStyles((color) => ({
  container: {
    flexGrow: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: space.lg,
    padding: space.lg,
  },
  message: {
    ...text.bodyStrong,
    color: color.ink,
    textAlign: "center",
  },
  button: {
    minHeight: size.touch,
    minWidth: 120,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: space.xl,
    borderRadius: radius.md,
    backgroundColor: color.fill,
  },
  pressed: {
    backgroundColor: color.fillPressed,
  },
  buttonText: {
    ...text.button,
    color: color.onFill,
  },
}));
