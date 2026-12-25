import { ActivityIndicator, Pressable, Text, View } from "react-native";

import type { TranslationDictionary } from "../i18n";
import { loadErrorMessage } from "../lib/loadError";
import { makeStyles, useTheme } from "../theme/ThemeProvider";
import { radius, size, space, text } from "../theme/tokens";
import Beet from "./mascots/Beet";

type ErrorStateProps = {
  t: TranslationDictionary;
  error: unknown;
  onRetry: () => void;
  /** A retry is running: the button shows a spinner. */
  retrying: boolean;
};

/**
 * Fills a screen or section whose data didn't load. When older data is still
 * on screen, use ErrorBanner above it instead.
 */
export default function ErrorState({
  t,
  error,
  onRetry,
  retrying,
}: ErrorStateProps) {
  const styles = useStyles();
  const { color } = useTheme();
  return (
    <View style={styles.container}>
      <Beet pose="unplugged" />
      <Text style={styles.message} accessibilityRole="alert">
        {loadErrorMessage(error, t)}
      </Text>
      <Pressable
        onPress={onRetry}
        disabled={retrying}
        accessibilityRole="button"
        accessibilityLabel={t.common.errors.retry}
        accessibilityState={{ busy: retrying, disabled: retrying }}
        style={({ pressed }) => [styles.button, pressed && styles.pressed]}
      >
        {retrying ? (
          <ActivityIndicator size="small" color={color.onFill} />
        ) : (
          <Text style={styles.buttonText}>{t.common.errors.retry}</Text>
        )}
      </Pressable>
    </View>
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
