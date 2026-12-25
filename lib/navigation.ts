import { type Href, useNavigation, useRouter } from "expo-router";

// Tab routes are named after their file path ("products/[id]",
// "recipes/[id]/edit"); the first segment is the tab they belong to.
const tabOf = (routeName: string | undefined) => routeName?.split("/")[0];

/**
 * Leaves the current screen: back to the previous screen when it belongs to
 * the same tab (list → detail → back), otherwise up to `fallback`, the tab's
 * top screen.
 *
 * The tab navigator keeps one history across tabs, so a plain `back()` from a
 * detail page reached by switching tabs would land on the other tab, while
 * the bottom nav (which reopens a tab's last screen) leads back to the
 * detail: a loop with no way to reach the list. Use this instead of
 * `router.replace` when a screen closes itself after save/delete, too.
 */
export function useGoBackOr() {
  const router = useRouter();
  const navigation = useNavigation();

  return (fallback: Href) => {
    const state = navigation.getState();
    // Tab state lists visited screens as `{ type: "route", key }` entries.
    const history = (state && "history" in state ? state.history : undefined) as
      | { key?: string }[]
      | undefined;
    const previousKey = history?.[history.length - 2]?.key;
    const previous = state?.routes.find((route) => route.key === previousKey);
    const current = state?.routes[state.index];

    if (
      previous &&
      tabOf(previous.name) === tabOf(current?.name) &&
      router.canGoBack()
    ) {
      router.back();
    } else {
      router.navigate(fallback);
    }
  };
}
