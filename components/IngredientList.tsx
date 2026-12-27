import type { ReactNode } from "react";
import { ActivityIndicator, ScrollView, Text, View } from "react-native";

import { makeStyles, useTheme } from "../theme/ThemeProvider";
import { size, space, text } from "../theme/tokens";

type IngredientListProps<T extends { id: string }> = {
  title: string;
  items: T[];
  loading: boolean;
  /** Shown instead of the title and rows when there are none. */
  empty: ReactNode;
  renderItem: (item: T) => ReactNode;
};

export default function IngredientList<T extends { id: string }>({
  title,
  items,
  loading,
  empty,
  renderItem,
}: IngredientListProps<T>) {
  const styles = useStyles();
  const { color } = useTheme();

  if (!loading && items.length === 0) {
    return (
      <ScrollView
        style={styles.listContainer}
        contentContainerStyle={styles.emptyContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {empty}
      </ScrollView>
    );
  }

  return (
    <View style={styles.listContainer}>
      <Text style={styles.sectionTitle}>{title}</Text>

      {loading ? (
        <View style={styles.loading}>
          <ActivityIndicator size="small" color={color.ink} />
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.listContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {items.map((item) => (
            <View key={item.id} style={styles.row}>
              {renderItem(item)}
            </View>
          ))}
        </ScrollView>
      )}
    </View>
  );
}

const useStyles = makeStyles((color) => ({
  listContainer: {
    flex: 1,
  },
  sectionTitle: {
    ...text.heading,
    color: color.ink,
    marginBottom: space.xs,
  },
  listContent: {
    paddingBottom: space.sm,
  },
  row: {
    borderBottomWidth: size.hairline,
    borderBottomColor: color.line,
    paddingVertical: space.xs,
  },
  emptyContent: {
    flexGrow: 1,
  },
  loading: {
    paddingVertical: space.lg,
    alignItems: "center",
    justifyContent: "center",
  },
}));
