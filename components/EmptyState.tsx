import type { ReactNode, Ref } from "react";
import { Pressable, Text, View, type ViewInstance } from "react-native";

import { makeStyles } from "../theme/ThemeProvider";
import { radius, size, space, text } from "../theme/tokens";
import { useTips } from "./tips/TipsProvider";

type EmptyStateProps = {
  /** One mascot: <Beet pose="…" /> or <Herb pose="…" />. */
  mascot: ReactNode;
  message: string;
  /** The screen's main action, solid beet. Leave out when it's already in view. */
  action?: {
    label: string;
    onPress: () => void;
    /** For a first-visit tip that points at this button. */
    ref?: Ref<ViewInstance>;
  };
};

/**
 * A screen or section with nothing in it yet: one mascot, one line, at most one
 * button. Only for an empty list; a search with no results stays plain text.
 */
export default function EmptyState({
  mascot,
  message,
  action,
}: EmptyStateProps) {
  const styles = useStyles();
  // The tip brings its own mascot, and a screen shows one at a time.
  const tipOpen = useTips().openTip !== null;
  return (
    <View style={styles.container}>
      <View style={tipOpen && styles.hidden}>{mascot}</View>
      <Text style={styles.message}>{message}</Text>
      {action ? (
        <Pressable
          ref={action.ref}
          onPress={action.onPress}
          accessibilityRole="button"
          style={({ pressed }) => [styles.button, pressed && styles.pressed]}
        >
          <Text style={styles.buttonText}>{action.label}</Text>
        </Pressable>
      ) : null}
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
  hidden: {
    opacity: 0,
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
    backgroundColor: color.accent,
  },
  pressed: {
    backgroundColor: color.accentPressed,
  },
  buttonText: {
    ...text.button,
    color: color.onAccent,
  },
}));
