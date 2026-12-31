import { useCallback, useEffect, useMemo, useRef } from "react";
import {
  Animated,
  Easing,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  PanResponder,
  Platform,
  useWindowDimensions,
} from "react-native";
import { useReducedMotion } from "react-native-reanimated";

import { motion } from "../theme/tokens";

const useNativeDriver = Platform.OS !== "web";

/** How far (px) a finger moves down before it's a drag and not a tap. */
const DRAG_START = 6;
/** Letting go past this distance (px) closes the sheet. */
const CLOSE_DISTANCE = 100;
/** A quick flick (px/ms) closes it sooner. */
const CLOSE_VELOCITY = 0.5;

/**
 * Motion of a bottom sheet inside a Modal with `animationType="none"`: the
 * backdrop appears at once, only the sheet rises from below the screen, and
 * dragging it down closes it.
 *
 * Put `style` and `sheetHandlers` on the sheet's `Animated.View`, and
 * `scrollProps` on a ScrollView inside it: a drag there only moves the sheet
 * when the content is at its top. `headerHandlers` go on the part above the
 * ScrollView, which always drags. Changing `replayKey` slides the sheet in again, for a sheet
 * that swaps its content (e.g. a list, then an editor for one row). Under
 * Reduce Motion the sheet follows the finger but doesn't animate by itself.
 */
export function useSheetMotion(
  visible: boolean,
  onClose: () => void,
  replayKey?: string | null,
) {
  const { height } = useWindowDimensions();
  const reduceMotion = useReducedMotion();
  const translateY = useRef(new Animated.Value(height)).current;
  const scrollY = useRef(0);
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: replayKey only re-triggers the slide.
  useEffect(() => {
    if (!visible) return;
    scrollY.current = 0;
    if (reduceMotion) {
      translateY.setValue(0);
      return;
    }
    translateY.setValue(height);
    Animated.timing(translateY, {
      toValue: 0,
      duration: motion.sheet,
      easing: Easing.out(Easing.cubic),
      useNativeDriver,
    }).start();
  }, [visible, height, translateY, replayKey, reduceMotion]);

  const { sheetHandlers, headerHandlers } = useMemo(() => {
    const settle = () => {
      if (reduceMotion) {
        translateY.setValue(0);
        return;
      }
      Animated.timing(translateY, {
        toValue: 0,
        duration: motion.fast,
        easing: Easing.out(Easing.cubic),
        useNativeDriver,
      }).start();
    };

    const dragWhen = (canDrag: () => boolean) =>
      PanResponder.create({
        // Capture, so a drag that starts on a button or a field counts too.
        onMoveShouldSetPanResponderCapture: (_, { dx, dy }) =>
          dy > DRAG_START && dy > Math.abs(dx) * 1.5 && canDrag(),
        onPanResponderGrant: () => translateY.stopAnimation(),
        onPanResponderMove: (_, { dy }) => translateY.setValue(Math.max(0, dy)),
        onPanResponderRelease: (_, { dy, vy }) => {
          const flicked = vy > CLOSE_VELOCITY && dy > DRAG_START;
          if (dy < CLOSE_DISTANCE && !flicked) {
            settle();
            return;
          }
          if (reduceMotion) {
            onCloseRef.current();
            return;
          }
          Animated.timing(translateY, {
            toValue: height,
            duration: motion.fast,
            easing: Easing.in(Easing.quad),
            useNativeDriver,
          }).start(({ finished }) => {
            if (finished) onCloseRef.current();
          });
        },
        onPanResponderTerminate: settle,
      }).panHandlers;

    return {
      sheetHandlers: dragWhen(() => scrollY.current <= 0),
      headerHandlers: dragWhen(() => true),
    };
  }, [height, reduceMotion, translateY]);

  const onScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      scrollY.current = event.nativeEvent.contentOffset.y;
    },
    [],
  );
  // Runs when the ScrollView mounts and unmounts: either way nothing is
  // scrolled any more.
  const resetScroll = useCallback(() => {
    scrollY.current = 0;
  }, []);

  return {
    style: { transform: [{ translateY }] },
    sheetHandlers,
    headerHandlers,
    scrollProps: { ref: resetScroll, onScroll, scrollEventThrottle: 16 },
  };
}
