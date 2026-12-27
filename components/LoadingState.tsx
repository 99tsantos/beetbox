import { useEffect, useState } from "react";
import { ActivityIndicator, Text, View } from "react-native";

import { isServerAwake } from "../apis/client";
import { useT } from "../i18n/LanguageProvider";
import { makeStyles, useTheme } from "../theme/ThemeProvider";
import { space, text } from "../theme/tokens";

type LoadingStateProps = {
  /** Read by screen readers, e.g. t.common.loading. */
  label: string;
};

const EXPLAIN_AFTER_MS = 4_000;

/**
 * The one loading view for a screen or section: a centred spinner. When it
 * takes long because the server is asleep, it says so.
 */
export default function LoadingState({ label }: LoadingStateProps) {
  const styles = useStyles();
  const { color } = useTheme();
  const t = useT();
  const [wakingUp, setWakingUp] = useState(false);

  useEffect(() => {
    const timer = setTimeout(
      () => setWakingUp(!isServerAwake()),
      EXPLAIN_AFTER_MS,
    );
    return () => clearTimeout(timer);
  }, []);

  return (
    <View
      style={styles.container}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={wakingUp ? t.common.wakingUp : label}
      accessibilityLiveRegion="polite"
    >
      <ActivityIndicator size="large" color={color.ink} />
      {wakingUp ? (
        <Text style={styles.message}>{t.common.wakingUp}</Text>
      ) : null}
    </View>
  );
}

const useStyles = makeStyles((color) => ({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: space.xl,
    gap: space.md,
  },
  message: {
    ...text.caption,
    color: color.inkMuted,
    textAlign: "center",
  },
}));
