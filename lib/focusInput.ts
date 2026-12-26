import type { RefObject } from "react";
import { Platform, TextInput, type TextInputInstance } from "react-native";

/**
 * Focuses a field and opens the keyboard. Closing the keyboard with Android's
 * back button leaves the field focused, and focusing it again then does
 * nothing, so it's blurred first.
 */
export function focusInput(ref: RefObject<TextInputInstance | null>): void {
  const input = ref.current;
  if (input?.isFocused()) {
    input.blur();
  }
  input?.focus();
}

/** The text field with focus, only to compare with an earlier one, or null. */
export function getFocusedInput(): unknown {
  // react-native-web has no `currentlyFocusedInput`.
  if (Platform.OS === "web") {
    const element = document.activeElement;
    return element?.matches("input, textarea") ? element : null;
  }
  return TextInput.State.currentlyFocusedInput();
}
