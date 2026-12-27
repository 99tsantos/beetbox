import { type ReactNode, useEffect, useRef, useState } from "react";
import {
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  Pressable,
  ScrollView,
  type ScrollViewInstance,
  Text,
  View,
} from "react-native";
import { useReducedMotion } from "react-native-reanimated";

import BestBuds from "../components/mascots/BestBuds";
import Herb from "../components/mascots/Herb";
import type { LanguageCode } from "../i18n";
import { useLanguage, useT } from "../i18n/LanguageProvider";
import { makeStyles } from "../theme/ThemeProvider";
import { radius, size, space, text } from "../theme/tokens";

const MASCOT_SIZE = 200;
const CONTENT_MAX_WIDTH = 420;
/** Next ignores presses this long (ms) after a page change. */
const DOUBLE_TAP_GUARD = 400;

const LANGUAGES: LanguageCode[] = ["en", "es", "pt"];

type IntroScreenProps = {
  /** Opened again on purpose, so the last page just closes it. */
  replay: boolean;
  /** Skipped or read to the end. */
  onFinish: () => void;
};

type IntroPage = {
  id: string;
  mascot: ReactNode;
  title: string;
  body: string;
  /** Under the text: a smaller line or a control. */
  extra?: ReactNode;
};

/** What the app does, in three pages: swipe, or press Next (a mouse can't swipe). */
export default function IntroScreen({ replay, onFinish }: IntroScreenProps) {
  const t = useT();
  const styles = useStyles();
  const reduceMotion = useReducedMotion();
  const scrollRef = useRef<ScrollViewInstance>(null);
  const [width, setWidth] = useState(0);
  const [page, setPage] = useState(0);
  const pageRef = useRef(0);
  const pageChangedAtRef = useRef(0);

  const pages: IntroPage[] = [
    {
      id: "welcome",
      mascot: <BestBuds pose="cheekToCheek" size={MASCOT_SIZE} />,
      title: "beetbox",
      body: t.intro.welcomeBody,
      extra: <LanguageSwitch />,
    },
    {
      id: "plan",
      mascot: <BestBuds pose="cart" size={MASCOT_SIZE} />,
      title: t.intro.planTitle,
      body: t.intro.planBody,
    },
    {
      id: "cook",
      mascot: <Herb pose="cooking" size={MASCOT_SIZE} />,
      title: t.intro.cookTitle,
      body: t.intro.cookBody,
      extra: <Text style={styles.secondary}>{t.intro.cookPrices}</Text>,
    },
  ];
  const isLast = page === pages.length - 1;

  // Pages are as wide as the window: keep the same one in view on a resize.
  useEffect(() => {
    scrollRef.current?.scrollTo({
      x: pageRef.current * width,
      animated: false,
    });
  }, [width]);

  const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const { contentOffset, layoutMeasurement } = event.nativeEvent;
    // Mid-resize the offset still belongs to the old width.
    if (width === 0 || Math.abs(layoutMeasurement.width - width) > 1) {
      return;
    }
    const next = Math.min(
      Math.max(Math.round(contentOffset.x / width), 0),
      pages.length - 1,
    );
    if (next !== pageRef.current) {
      pageRef.current = next;
      pageChangedAtRef.current = Date.now();
      setPage(next);
    }
  };

  const handleNext = () => {
    // The second tap of a double tap would act on the page that just arrived,
    // and on the last one that closes the intro unread.
    if (Date.now() - pageChangedAtRef.current < DOUBLE_TAP_GUARD) {
      return;
    }
    if (isLast) {
      onFinish();
      return;
    }
    scrollRef.current?.scrollTo({
      x: (page + 1) * width,
      animated: !reduceMotion,
    });
  };

  return (
    <View style={styles.container}>
      <View style={styles.top}>
        {isLast ? null : (
          <Pressable
            onPress={onFinish}
            accessibilityRole="button"
            style={styles.skip}
          >
            <Text style={styles.skipText}>{t.intro.skip}</Text>
          </Pressable>
        )}
      </View>

      <ScrollView
        ref={scrollRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
        onScroll={handleScroll}
        scrollEventThrottle={16}
        style={styles.pager}
      >
        {pages.map(({ id, mascot, title, body, extra }) => (
          <ScrollView
            key={id}
            style={{ width }}
            contentContainerStyle={styles.page}
            showsVerticalScrollIndicator={false}
          >
            {mascot}
            <View style={styles.copy}>
              <Text style={styles.title} accessibilityRole="header">
                {title}
              </Text>
              <Text style={styles.body}>{body}</Text>
              {extra}
            </View>
          </ScrollView>
        ))}
      </ScrollView>

      <View style={styles.footer}>
        <View
          style={styles.dots}
          accessible
          accessibilityRole="image"
          accessibilityLabel={t.intro.pageOf
            .replace("{page}", String(page + 1))
            .replace("{total}", String(pages.length))}
        >
          {pages.map(({ id }, index) => (
            <View
              key={id}
              style={[styles.dot, index === page && styles.dotActive]}
            />
          ))}
        </View>
        <Pressable
          onPress={handleNext}
          accessibilityRole="button"
          style={({ pressed }) => [
            styles.button,
            pressed && styles.buttonPressed,
          ]}
        >
          <Text style={styles.buttonText}>
            {!isLast ? t.intro.next : replay ? t.intro.done : t.auth.signIn}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

function LanguageSwitch() {
  const t = useT();
  const styles = useStyles();
  const { language, setLanguage } = useLanguage();
  return (
    <View
      style={styles.languages}
      accessibilityRole="radiogroup"
      accessibilityLabel={t.settings.languageLabel}
    >
      {LANGUAGES.map((code) => {
        const selected = code === language;
        return (
          <Pressable
            key={code}
            onPress={() => setLanguage(code)}
            accessibilityRole="radio"
            accessibilityState={{ checked: selected }}
            style={[styles.language, selected && styles.languageSelected]}
          >
            <Text
              style={[
                styles.languageText,
                selected && styles.languageTextSelected,
              ]}
            >
              {t.settings[code]}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const useStyles = makeStyles((color) => ({
  container: {
    flex: 1,
    backgroundColor: color.ground,
  },
  // Keeps its height without the button, so the page doesn't jump.
  top: {
    minHeight: size.touch,
    marginTop: space.sm,
    paddingHorizontal: space.sm,
    alignItems: "flex-end",
  },
  skip: {
    minHeight: size.touch,
    justifyContent: "center",
    paddingHorizontal: space.md,
  },
  skipText: {
    ...text.button,
    color: color.ink,
  },
  pager: {
    flex: 1,
  },
  page: {
    flexGrow: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: space.xl,
    paddingHorizontal: space.xl,
    paddingVertical: space.lg,
  },
  copy: {
    width: "100%",
    maxWidth: CONTENT_MAX_WIDTH,
    alignItems: "center",
    gap: space.md,
  },
  title: {
    ...text.title,
    color: color.ink,
    textAlign: "center",
  },
  body: {
    ...text.body,
    color: color.ink,
    textAlign: "center",
  },
  secondary: {
    ...text.caption,
    color: color.inkMuted,
    textAlign: "center",
  },
  languages: {
    flexDirection: "row",
    gap: space.sm,
    marginTop: space.sm,
  },
  language: {
    minWidth: size.touch,
    minHeight: size.touch,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: space.md,
    borderRadius: radius.sm,
    borderWidth: size.border,
    borderColor: color.controlBorder,
  },
  languageSelected: {
    backgroundColor: color.fill,
    borderColor: color.fill,
  },
  languageText: {
    ...text.label,
    color: color.ink,
  },
  languageTextSelected: {
    color: color.onFill,
  },
  footer: {
    width: "100%",
    maxWidth: CONTENT_MAX_WIDTH,
    alignSelf: "center",
    gap: space.lg,
    paddingHorizontal: space.xl,
    paddingTop: space.md,
    paddingBottom: space.xl,
  },
  dots: {
    flexDirection: "row",
    alignSelf: "center",
    gap: space.sm,
  },
  dot: {
    width: space.sm,
    height: space.sm,
    borderRadius: radius.pill,
    backgroundColor: color.line,
  },
  dotActive: {
    backgroundColor: color.fill,
  },
  button: {
    minHeight: size.touch,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.md,
    backgroundColor: color.accent,
  },
  buttonPressed: {
    backgroundColor: color.accentPressed,
  },
  buttonText: {
    ...text.button,
    color: color.onAccent,
  },
}));
