import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { Pressable } from "react-native";

import { useGoBackOr } from "../lib/navigation";
import { makeStyles, useTheme } from "../theme/ThemeProvider";
import { radius, size } from "../theme/tokens";

type BackButtonProps = {
  fallbackHref: "/products" | "/recipes" | "/settings" | "/intro?replay=1";
  label: string;
  /** Light outline for use on the herb band. */
  onBand?: boolean;
};

export default function BackButton({
  fallbackHref,
  label,
  onBand,
}: BackButtonProps) {
  const styles = useStyles();
  const { color } = useTheme();
  const goBackOr = useGoBackOr();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={8}
      onPress={() => goBackOr(fallbackHref)}
      style={[styles.button, onBand && styles.buttonOnBand]}
    >
      <MaterialCommunityIcons
        name="arrow-left"
        size={22}
        color={onBand ? color.onBand : color.ink}
      />
    </Pressable>
  );
}

const useStyles = makeStyles((color) => ({
  button: {
    width: size.touch,
    height: size.touch,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: color.ground,
    borderWidth: size.border,
    borderColor: color.controlBorder,
    borderRadius: radius.sm,
  },
  buttonOnBand: {
    backgroundColor: "transparent",
    borderColor: color.onBandMuted,
  },
}));
