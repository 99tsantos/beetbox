import type { RefObject } from "react";
import type { TextInputInstance } from "react-native";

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
