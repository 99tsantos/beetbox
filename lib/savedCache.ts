import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  type DehydratedState,
  dehydrate,
  hydrate,
  type Query,
} from "@tanstack/react-query";

import { queryClient } from "./queryClient";

// Keeps the last lists on the device, so the app opens with them while the
// server is asked for fresh ones (it can take a minute to wake up).

const STORAGE_KEY = "itsallfood.savedLists";
// Raise it when a response in SAVED_RESOURCES changes shape: a new app version
// would otherwise open with data in the old one.
const SHAPE_VERSION = 1;
const MAX_AGE_MS = 7 * 24 * 60 * 60_000;
const SAVE_AFTER_MS = 1_000;
// Android can't read back a stored value over about 2 MB.
const MAX_LENGTH = 1_500_000;

// First part of the query key. Household (invite codes) and the email stay out.
const SAVED_RESOURCES = new Set<unknown>([
  "ingredients",
  "ingredient-stats",
  "pantry",
  "shopping-lists",
  "recipes",
  "categories",
  "supermarkets",
  "expenses",
]);

type SavedCache = {
  version: number;
  userId: string;
  savedAt: number;
  state: DehydratedState;
};

let currentUserId: string | null = null;
let saveTimer: ReturnType<typeof setTimeout> | null = null;

const save = async (): Promise<void> => {
  saveTimer = null;
  if (!currentUserId) return;
  const saved: SavedCache = {
    version: SHAPE_VERSION,
    userId: currentUserId,
    savedAt: Date.now(),
    state: dehydrate(queryClient, {
      shouldDehydrateMutation: () => false,
      shouldDehydrateQuery: (query: Query) =>
        query.state.status === "success" &&
        SAVED_RESOURCES.has(query.queryKey[0]),
    }),
  };
  const json = JSON.stringify(saved);
  try {
    if (json.length > MAX_LENGTH) {
      await AsyncStorage.removeItem(STORAGE_KEY);
    } else {
      await AsyncStorage.setItem(STORAGE_KEY, json);
    }
  } catch (error) {
    // Only costs the fast start next time.
    console.warn("Could not save the lists on this device", error);
  }
};

queryClient.getQueryCache().subscribe((event) => {
  if (
    event.type !== "updated" ||
    event.action.type !== "success" ||
    !currentUserId ||
    saveTimer
  ) {
    return;
  }
  saveTimer = setTimeout(() => void save(), SAVE_AFTER_MS);
});

/** Fills the query cache with what this user last saw. Never throws. */
export async function restoreSavedCache(userId: string): Promise<void> {
  currentUserId = userId;
  try {
    const json = await AsyncStorage.getItem(STORAGE_KEY);
    // Signed out, or another user, while reading.
    if (!json || currentUserId !== userId) return;
    const saved = JSON.parse(json) as SavedCache;
    if (
      saved.version !== SHAPE_VERSION ||
      saved.userId !== userId ||
      Date.now() - saved.savedAt > MAX_AGE_MS
    ) {
      await AsyncStorage.removeItem(STORAGE_KEY);
      return;
    }
    hydrate(queryClient, saved.state);
  } catch (error) {
    console.warn("Could not read the saved lists", error);
  }
}

/** Forgets the previous user's data, in memory and on the device. */
export function switchSavedCacheUser(userId: string | null): void {
  currentUserId = userId;
  if (saveTimer) {
    clearTimeout(saveTimer);
    saveTimer = null;
  }
  queryClient.clear();
  void AsyncStorage.removeItem(STORAGE_KEY).catch((error) => {
    console.error("Could not remove the saved lists", error);
  });
}
