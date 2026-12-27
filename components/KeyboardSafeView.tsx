import type { ReactNode } from "react";
import {
  KeyboardAvoidingView,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

/** A whole screen that shrinks to stay above the keyboard. */
export default function KeyboardSafeView({
  style,
  children,
}: {
  style: StyleProp<ViewStyle>;
  children: ReactNode;
}) {
  const insets = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView
      style={style}
      // Android draws edge-to-edge, so the window no longer resizes for the
      // keyboard; padding is needed on both platforms.
      behavior="padding"
      // The view measures itself from below the status bar.
      keyboardVerticalOffset={insets.top}
    >
      {children}
    </KeyboardAvoidingView>
  );
}
