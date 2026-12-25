import AsyncStorage from "@react-native-async-storage/async-storage";

/** One first-visit tip per tab. */
export const TIP_IDS = [
  "products",
  "shoppingList",
  "pantry",
  "recipes",
  "expenses",
] as const;

export type TipId = (typeof TIP_IDS)[number];

// Which tips a user has closed: per device and per user, so a new account on
// the same phone still gets them.
const storageKey = (userId: string) => `itsallfood.tipsSeen.${userId}`;

export const getSeenTips = async (userId: string): Promise<TipId[]> => {
  try {
    const stored = await AsyncStorage.getItem(storageKey(userId));
    const ids: unknown = stored ? JSON.parse(stored) : [];
    return Array.isArray(ids) ? TIP_IDS.filter((id) => ids.includes(id)) : [];
  } catch (error) {
    // Better no tips than the same ones on every launch.
    console.error("Could not read the seen tips", error);
    return [...TIP_IDS];
  }
};

export const saveSeenTips = async (userId: string, ids: TipId[]) => {
  await AsyncStorage.setItem(storageKey(userId), JSON.stringify(ids));
};

export const clearSeenTips = async (userId: string) => {
  await AsyncStorage.removeItem(storageKey(userId));
};
