import AsyncStorage from "@react-native-async-storage/async-storage";

// Whether this device has been through the intro. Per device, not per user:
// it runs before anyone is signed in.
const INTRO_SEEN_KEY = "itsallfood.introSeen";

export const getIntroSeen = async (): Promise<boolean> => {
  try {
    return (await AsyncStorage.getItem(INTRO_SEEN_KEY)) === "true";
  } catch (error) {
    // Better no intro than the same one on every launch.
    console.error("Could not read the intro flag", error);
    return true;
  }
};

export const saveIntroSeen = async () => {
  await AsyncStorage.setItem(INTRO_SEEN_KEY, "true");
};
