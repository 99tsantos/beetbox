import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import type { ComponentProps, ReactNode } from "react";
import {
  Animated,
  KeyboardAvoidingView,
  Modal,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { useSheetMotion } from "../hooks/useSheetMotion";
import { useSheetNotice } from "../hooks/useSheetNotice";
import { makeStyles, useTheme } from "../theme/ThemeProvider";
import { radius, size, space, text } from "../theme/tokens";
import SheetNotice from "./SheetNotice";

export type EntrySheetAction = {
  key: string;
  label: string;
  icon: ComponentProps<typeof MaterialCommunityIcons>["name"];
  onPress: () => void;
  destructive?: boolean;
};

type EntrySheetProps = {
  visible: boolean;
  title: string;
  subtitle?: string | null;
  onClose: () => void;
  closeLabel: string;
  actions: EntrySheetAction[];
  /** An open editor replaces the action list. */
  children?: ReactNode;
  /** Change it when the content swaps, to slide the sheet in again. */
  contentKey?: string | null;
};

/**
 * Bottom sheet for one list row (shopping list or pantry): the row's less
 * frequent actions live here, so the row itself only shows what it is.
 */
export default function EntrySheet({
  visible,
  title,
  subtitle,
  onClose,
  closeLabel,
  actions,
  children,
  contentKey,
}: EntrySheetProps) {
  const styles = useStyles();
  const { color } = useTheme();
  const sheetMotion = useSheetMotion(visible, onClose, contentKey);
  const notice = useSheetNotice(visible, contentKey);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={onClose}
    >
      {/* Fills the window, so its padding lifts the sheet above the keyboard.
          "height" would shrink it towards the bottom, behind the keyboard. */}
      <KeyboardAvoidingView behavior="padding" style={styles.container}>
        <Pressable
          style={styles.backdrop}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel={closeLabel}
        />
        <Animated.View
          style={[styles.sheet, sheetMotion.style]}
          {...sheetMotion.sheetHandlers}
        >
          <View {...sheetMotion.headerHandlers}>
            <View style={styles.handle} />
            <View style={styles.header}>
              <View style={styles.headerText}>
                <Text style={styles.title} accessibilityRole="header">
                  {title}
                </Text>
                {subtitle ? (
                  <Text style={styles.subtitle}>{subtitle}</Text>
                ) : null}
              </View>
              <Pressable
                onPress={onClose}
                accessibilityRole="button"
                accessibilityLabel={closeLabel}
                style={styles.closeButton}
              >
                <MaterialCommunityIcons
                  name="close"
                  size={22}
                  color={color.ink}
                />
              </Pressable>
            </View>
          </View>

          <SheetNotice notice={notice} />

          {children ? (
            <ScrollView
              keyboardShouldPersistTaps="handled"
              {...sheetMotion.scrollProps}
            >
              {children}
            </ScrollView>
          ) : (
            <View>
              {actions.map((action) => (
                <Pressable
                  key={action.key}
                  onPress={action.onPress}
                  accessibilityRole="button"
                  style={({ pressed }) => [
                    styles.action,
                    pressed && styles.actionPressed,
                  ]}
                >
                  <MaterialCommunityIcons
                    name={action.icon}
                    size={size.icon}
                    color={action.destructive ? color.danger : color.ink}
                  />
                  <Text
                    style={[
                      styles.actionText,
                      action.destructive && styles.actionTextDestructive,
                    ]}
                  >
                    {action.label}
                  </Text>
                </Pressable>
              ))}
            </View>
          )}
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const useStyles = makeStyles((color) => ({
  container: {
    flex: 1,
    justifyContent: "flex-end",
  },
  backdrop: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: color.scrim,
  },
  sheet: {
    // Of the space above the keyboard; longer content scrolls.
    maxHeight: "85%",
    backgroundColor: color.raised,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    paddingHorizontal: space.lg,
    paddingTop: space.md,
    paddingBottom: space.xxl,
  },
  handle: {
    width: 48,
    height: 5,
    borderRadius: radius.pill,
    backgroundColor: color.line,
    alignSelf: "center",
    marginBottom: space.md,
  },
  header: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: space.md,
    marginBottom: space.sm,
  },
  headerText: {
    flex: 1,
  },
  title: {
    ...text.heading,
    color: color.ink,
  },
  subtitle: {
    ...text.caption,
    color: color.inkMuted,
    marginTop: 2,
  },
  closeButton: {
    width: size.touch,
    height: size.touch,
    borderRadius: radius.sm,
    alignItems: "center",
    justifyContent: "center",
    marginTop: -space.sm,
    marginRight: -space.sm,
  },
  action: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.md,
    minHeight: 52,
    borderBottomWidth: size.hairline,
    borderBottomColor: color.line,
  },
  actionPressed: {
    backgroundColor: color.tintPressed,
  },
  actionText: {
    ...text.bodyStrong,
    color: color.ink,
  },
  actionTextDestructive: {
    color: color.danger,
  },
}));
