import { Text, View } from "react-native";

import type { ToastNotice } from "../lib/toast";
import { makeStyles } from "../theme/ThemeProvider";
import { radius, size, space, text } from "../theme/tokens";

/** A toast's message inside a sheet (see hooks/useSheetNotice.ts). */
export default function SheetNotice({
  notice,
}: {
  notice: ToastNotice | null;
}) {
  const styles = useStyles();
  if (!notice) return null;
  return (
    <View
      style={[styles.box, notice.type === "error" && styles.boxError]}
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
    >
      <Text style={[styles.title, notice.type === "error" && styles.error]}>
        {notice.title}
      </Text>
      {notice.body ? <Text style={styles.body}>{notice.body}</Text> : null}
    </View>
  );
}

const useStyles = makeStyles((color) => ({
  box: {
    borderWidth: size.border,
    borderColor: color.controlBorder,
    borderRadius: radius.md,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
    marginBottom: space.sm,
  },
  boxError: {
    borderColor: color.danger,
  },
  title: {
    ...text.label,
    color: color.ink,
  },
  error: {
    color: color.danger,
  },
  body: {
    ...text.caption,
    color: color.inkMuted,
  },
}));
