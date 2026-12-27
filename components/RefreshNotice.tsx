import { useIsFetching } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Text } from "react-native";

import { isServerAwake } from "../apis/client";
import { useT } from "../i18n/LanguageProvider";
import { makeStyles } from "../theme/ThemeProvider";
import { space, text } from "../theme/tokens";

const EXPLAIN_AFTER_MS = 4_000;

/**
 * Says that the lists on screen are the saved ones, while a sleeping server
 * takes its time to send fresh ones.
 */
export default function RefreshNotice() {
  const styles = useStyles();
  const t = useT();
  // Only queries that already show something; the others have a spinner.
  const refreshing =
    useIsFetching({ predicate: (query) => query.state.data !== undefined }) > 0;
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!refreshing) {
      setVisible(false);
      return;
    }
    const timer = setTimeout(
      () => setVisible(!isServerAwake()),
      EXPLAIN_AFTER_MS,
    );
    return () => clearTimeout(timer);
  }, [refreshing]);

  if (!visible) return null;
  return (
    <Text style={styles.notice} accessibilityLiveRegion="polite">
      {t.common.showingSaved}
    </Text>
  );
}

const useStyles = makeStyles((color) => ({
  notice: {
    ...text.caption,
    color: color.inkMuted,
    textAlign: "center",
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
  },
}));
