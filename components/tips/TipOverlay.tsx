import {
  type ReactNode,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  AccessibilityInfo,
  BackHandler,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  type TextInstance,
  View,
  type ViewInstance,
} from "react-native";
import Animated, {
  ReduceMotion,
  useAnimatedStyle,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Path } from "react-native-svg";

import { useT } from "../../i18n/LanguageProvider";
import type { TipId } from "../../lib/tips";
import { makeStyles, useTheme } from "../../theme/ThemeProvider";
import { motion, radius, size, space, text } from "../../theme/tokens";
import Beet from "../mascots/Beet";
import Herb from "../mascots/Herb";
import { type Measurable, type Tip, useTips } from "./TipsProvider";

const MASCOT_SIZE = 96;
const CARD_MAX_WIDTH = 420;
/** Bright margin around the target. */
const HOLE_PADDING = space.xs;
const HOLE_RADIUS = radius.md + HOLE_PADDING;

const mascots: Record<TipId, ReactNode> = {
  products: <Beet pose="standing" size={MASCOT_SIZE} />,
  shoppingList: <Herb pose="listDone" size={MASCOT_SIZE} />,
  pantry: <Beet pose="peeking" size={MASCOT_SIZE} />,
  recipes: <Herb pose="cooking" size={MASCOT_SIZE} />,
  expenses: <Herb pose="standing" size={MASCOT_SIZE} />,
};

type Box = { x: number; y: number; width: number; height: number };

const measure = (node: Measurable | null | undefined): Promise<Box | null> =>
  new Promise((resolve) => {
    if (!node) {
      resolve(null);
      return;
    }
    node.measureInWindow((x, y, width, height) =>
      resolve({ x, y, width, height }),
    );
  });

const contains = (outer: Box, inner: Box) =>
  inner.x >= outer.x &&
  inner.y >= outer.y &&
  inner.x + inner.width <= outer.x + outer.width &&
  inner.y + inner.height <= outer.y + outer.height;

/** A rectangle with rounded corners, as an SVG path. */
const roundedRect = ({ x, y, width, height }: Box, r: number) =>
  `M${x + r} ${y}h${width - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${height - 2 * r}` +
  `a${r} ${r} 0 0 1 ${-r} ${r}h${-(width - 2 * r)}a${r} ${r} 0 0 1 ${-r} ${-r}` +
  `v${-(height - 2 * r)}a${r} ${r} 0 0 1 ${r} ${-r}z`;

/**
 * The open first-visit tip: the screen dimmed except the tab's main action,
 * and a card with a mascot beside it. A plain view over the whole app, not a
 * Modal: tapping the bright spot focuses a field, which is unreliable on
 * Android while a Modal closes.
 */
export default function TipOverlay() {
  const { openTip, closeTip } = useTips();
  return openTip ? (
    <OpenTip key={openTip.id} tip={openTip} onClose={closeTip} />
  ) : null;
}

function OpenTip({ tip, onClose }: { tip: Tip; onClose: () => void }) {
  const styles = useStyles();
  const { color } = useTheme();
  const t = useT();
  const insets = useSafeAreaInsets();
  const { remeasureRef } = useTips();
  const rootRef = useRef<ViewInstance>(null);
  const messageRef = useRef<TextInstance>(null);
  const buttonRef = useRef<ViewInstance>(null);
  // `hole` is null when the target can't be seen: the card stands alone.
  const [layout, setLayout] = useState<{
    width: number;
    height: number;
    hole: Box | null;
  } | null>(null);
  const [cardHeight, setCardHeight] = useState<number | null>(null);

  // Positions come from the window and are taken relative to this view, so
  // they hold whatever the status bar inset is. Runs on every resize, and each
  // time the tab renders: a refetch can move the target or swap it.
  const updateLayout = useCallback(async () => {
    const [root, target, viewport] = await Promise.all([
      measure(rootRef.current),
      measure(tip.targetRef.current),
      measure(tip.viewportRef?.current),
    ]);
    if (!root) {
      return;
    }
    const visible =
      target !== null &&
      target.width > 0 &&
      target.height > 0 &&
      contains(root, target) &&
      (viewport === null || contains(viewport, target));
    setLayout({
      width: root.width,
      height: root.height,
      hole: visible
        ? {
            x: target.x - root.x - HOLE_PADDING,
            y: target.y - root.y - HOLE_PADDING,
            width: target.width + HOLE_PADDING * 2,
            height: target.height + HOLE_PADDING * 2,
          }
        : null,
    });
  }, [tip]);

  useEffect(() => {
    remeasureRef.current = () => void updateLayout();
    return () => {
      remeasureRef.current = null;
    };
  }, [remeasureRef, updateLayout]);

  const visible = layout !== null && cardHeight !== null;
  const fade = useAnimatedStyle(() => ({
    opacity: withTiming(visible ? 1 : 0, {
      duration: motion.fast,
      reduceMotion: ReduceMotion.System,
    }),
  }));

  useEffect(() => {
    if (!visible) {
      return;
    }
    if (Platform.OS === "web") {
      buttonRef.current?.focus();
    } else if (messageRef.current) {
      AccessibilityInfo.sendAccessibilityEvent(messageRef.current, "focus");
    }
  }, [visible]);

  useEffect(() => {
    if (Platform.OS === "web") {
      const onKeyDown = (event: KeyboardEvent) => {
        if (event.key === "Escape") {
          onClose();
        }
      };
      document.addEventListener("keydown", onKeyDown);
      return () => document.removeEventListener("keydown", onKeyDown);
    }
    const subscription = BackHandler.addEventListener(
      "hardwareBackPress",
      () => {
        onClose();
        return true;
      },
    );
    return () => subscription.remove();
  }, [onClose]);

  const hole = layout?.hole ?? null;
  const message = t.tips[tip.id];

  return (
    <Animated.View
      ref={rootRef}
      onLayout={() => void updateLayout()}
      style={[StyleSheet.absoluteFill, fade]}
      role="dialog"
      aria-modal
      aria-label={message}
    >
      <Pressable
        style={StyleSheet.absoluteFill}
        onPress={onClose}
        accessibilityRole="button"
        accessibilityLabel={t.common.close}
      />
      {layout ? (
        <>
          <Svg
            width={layout.width}
            height={layout.height}
            style={styles.dimmer}
            aria-hidden
          >
            <Path
              d={
                `M0 0h${layout.width}v${layout.height}h${-layout.width}z` +
                (hole ? roundedRect(hole, HOLE_RADIUS) : "")
              }
              fill={color.scrim}
              fillRule="evenodd"
            />
          </Svg>
          {hole ? (
            <Pressable
              onPress={() => {
                onClose();
                tip.onPressTarget();
              }}
              accessibilityRole="button"
              accessibilityLabel={t.tips.actions[tip.id]}
              style={[
                styles.hole,
                {
                  left: hole.x,
                  top: hole.y,
                  width: hole.width,
                  height: hole.height,
                },
              ]}
            />
          ) : null}
          <View
            onLayout={(event) => setCardHeight(event.nativeEvent.layout.height)}
            style={[
              styles.card,
              cardPosition({
                width: layout.width,
                height: layout.height,
                hole,
                cardHeight: cardHeight ?? 0,
                insets,
              }),
            ]}
          >
            <View style={tip.id === "pantry" && styles.peeking}>
              {mascots[tip.id]}
            </View>
            <View style={styles.cardBody}>
              <Text ref={messageRef} style={styles.message}>
                {message}
              </Text>
              <Pressable
                ref={buttonRef}
                onPress={onClose}
                accessibilityRole="button"
                style={({ pressed }) => [
                  styles.button,
                  pressed && styles.buttonPressed,
                ]}
              >
                <Text style={styles.buttonText}>{t.tips.gotIt}</Text>
              </Pressable>
            </View>
          </View>
        </>
      ) : null}
    </Animated.View>
  );
}

/** Under the bright spot, or above it when there's no room; alone, centred. */
function cardPosition({
  width,
  height,
  hole,
  cardHeight,
  insets,
}: {
  width: number;
  height: number;
  hole: Box | null;
  cardHeight: number;
  insets: { top: number; bottom: number };
}) {
  const cardWidth = Math.min(width - space.lg * 2, CARD_MAX_WIDTH);
  const minTop = insets.top + space.lg;
  const maxTop = height - insets.bottom - space.lg - cardHeight;
  const center = hole ? hole.x + hole.width / 2 : width / 2;
  const left = Math.min(
    Math.max(center - cardWidth / 2, space.lg),
    width - space.lg - cardWidth,
  );

  let top = (height - cardHeight) / 2;
  if (hole) {
    const below = hole.y + hole.height + space.md;
    top = below <= maxTop ? below : hole.y - space.md - cardHeight;
  }
  return { left, top: Math.max(top, minTop), width: cardWidth };
}

const useStyles = makeStyles((color) => ({
  // Clicks go through to the full-screen close button behind it.
  dimmer: {
    position: "absolute",
    top: 0,
    left: 0,
    pointerEvents: "none",
  },
  hole: {
    position: "absolute",
    borderRadius: HOLE_RADIUS,
    borderWidth: size.border,
    borderColor: color.onBand,
  },
  card: {
    position: "absolute",
    flexDirection: "row",
    alignItems: "center",
    gap: space.md,
    padding: space.lg,
    borderRadius: radius.lg,
    backgroundColor: color.raised,
  },
  // This pose is cut off flat, so it leans over the card's bottom edge.
  peeking: {
    alignSelf: "flex-end",
    marginBottom: -space.lg,
  },
  cardBody: {
    flex: 1,
    gap: space.md,
  },
  message: {
    ...text.bodyStrong,
    color: color.ink,
  },
  button: {
    alignSelf: "flex-end",
    minHeight: size.touch,
    justifyContent: "center",
    paddingHorizontal: space.lg,
    borderRadius: radius.md,
    backgroundColor: color.fill,
  },
  buttonPressed: {
    backgroundColor: color.fillPressed,
  },
  buttonText: {
    ...text.button,
    color: color.onFill,
  },
}));
