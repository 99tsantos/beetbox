import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";

import type { Expense } from "../apis/expenses";
import {
  useCreateIngredient,
  useIngredientsQuery,
} from "../hooks/queries/useIngredients";
import type { TranslationDictionary } from "../i18n";
import { formatPriceInput, parsePriceInput } from "../lib/parsePrice";
import { makeStyles, useTheme } from "../theme/ThemeProvider";
import { radius, size, space, text } from "../theme/tokens";
import IngredientTypeahead from "./IngredientTypeahead";
import SupermarketCombobox from "./SupermarketCombobox";

type Picked = { id: string; name: string };

export type ExpenseEdit = {
  amountMinor: number;
  ingredientId: string | null;
  supermarketId: string | null;
  note: string | null;
};

type ExpenseEditorProps = {
  t: TranslationDictionary;
  expense: Expense;
  saving: boolean;
  /** Shown inside the sheet: on a phone, toasts are hidden behind it. */
  error: string | null;
  onSave: (edit: ExpenseEdit) => void;
  onCancel: () => void;
};

const pickedFrom = (
  id: string | null | undefined,
  link: { name: string } | null | undefined,
): Picked | null => (id && link ? { id, name: link.name } : null);

/**
 * Edits one manual expense. The amount stays in the currency it was logged
 * in, whatever the app's currency is now, and the date never changes.
 */
export default function ExpenseEditor({
  t,
  expense,
  saving,
  error,
  onSave,
  onCancel,
}: ExpenseEditorProps) {
  const styles = useStyles();
  const { color } = useTheme();
  const { data: ingredients = [] } = useIngredientsQuery();
  const createIngredientMutation = useCreateIngredient();

  const [amountText, setAmountText] = useState(
    formatPriceInput(expense.amountMinor, expense.currency, t.locale),
  );
  const [ingredient, setIngredient] = useState(
    pickedFrom(expense.ingredientId, expense.ingredient),
  );
  const [ingredientSearch, setIngredientSearch] = useState("");
  const [store, setStore] = useState(
    pickedFrom(expense.supermarketId, expense.supermarket),
  );
  const [storeSearch, setStoreSearch] = useState("");
  const [noteText, setNoteText] = useState(expense.note ?? "");
  const [createError, setCreateError] = useState(false);

  const amountMinor = parsePriceInput(amountText, expense.currency);
  const amountValid = amountMinor !== null && amountMinor > 0;
  const amountInvalid = amountText.trim().length > 0 && !amountValid;
  // A name typed but not picked would be dropped without a word, so Save
  // waits until it is picked, created or cleared.
  const pendingSearch =
    (!ingredient && ingredientSearch.trim() !== "") ||
    (!store && storeSearch.trim() !== "");
  const canSave = !saving && amountValid && !pendingSearch;

  const handleSave = () => {
    if (!canSave || amountMinor === null) return;
    onSave({
      amountMinor,
      ingredientId: ingredient?.id ?? null,
      supermarketId: store?.id ?? null,
      note: noteText.trim() || null,
    });
  };

  const handleCreateIngredient = async (name: string) => {
    setCreateError(false);
    try {
      setIngredient(await createIngredientMutation.mutateAsync({ name }));
      setIngredientSearch("");
    } catch {
      setCreateError(true);
    }
  };

  const renderPicked = (
    picked: Picked,
    clearLabel: string,
    onClear: () => void,
  ) => (
    <View style={styles.picked}>
      <Text style={styles.pickedName} numberOfLines={1}>
        {picked.name}
      </Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={clearLabel}
        hitSlop={space.md}
        onPress={onClear}
      >
        <MaterialCommunityIcons name="close" size={20} color={color.inkMuted} />
      </Pressable>
    </View>
  );

  const errorText = createError ? t.expenses.ingredientCreateError : error;

  return (
    <View style={styles.container}>
      <TextInput
        style={[styles.input, amountInvalid && styles.inputError]}
        value={amountText}
        onChangeText={setAmountText}
        placeholder={t.expenses.amountPlaceholder}
        placeholderTextColor={color.inkPlaceholder}
        accessibilityLabel={t.common.price}
        keyboardType="decimal-pad"
      />
      {amountInvalid ? (
        <Text style={styles.errorText}>{t.common.errors.invalidPrice}</Text>
      ) : null}

      {ingredient ? (
        renderPicked(ingredient, t.expenses.clearProduct, () =>
          setIngredient(null),
        )
      ) : (
        <IngredientTypeahead
          t={t}
          ingredients={ingredients}
          value={ingredientSearch}
          onChangeText={setIngredientSearch}
          onSelect={(selected) => {
            setIngredient(selected);
            setIngredientSearch("");
          }}
          onCreate={handleCreateIngredient}
          maxResults={5}
          context="expense"
          style={styles.inlineField}
        />
      )}

      {store ? (
        renderPicked(store, t.shoppingList.storeClear, () => setStore(null))
      ) : (
        <SupermarketCombobox
          value={storeSearch}
          onChangeText={setStoreSearch}
          onSelect={(selected) => {
            setStore(selected);
            setStoreSearch("");
          }}
          placeholder={t.expenses.storePlaceholder}
          style={styles.inlineField}
        />
      )}

      <TextInput
        style={styles.input}
        value={noteText}
        onChangeText={setNoteText}
        placeholder={t.expenses.notePlaceholder}
        placeholderTextColor={color.inkPlaceholder}
        maxLength={80}
      />

      {errorText ? (
        <Text style={styles.errorText} accessibilityRole="alert">
          {errorText}
        </Text>
      ) : null}

      <View style={styles.actions}>
        <Pressable
          accessibilityRole="button"
          onPress={onCancel}
          style={styles.cancelButton}
        >
          <Text style={styles.cancelText}>{t.common.cancel}</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={handleSave}
          disabled={!canSave}
          style={[styles.saveButton, !canSave && styles.saveButtonDisabled]}
        >
          <Text style={styles.saveText}>
            {saving ? t.common.saving : t.common.saveChanges}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const useStyles = makeStyles((color) => ({
  container: {
    backgroundColor: color.ground,
    borderWidth: size.hairline,
    borderColor: color.line,
    borderRadius: radius.md,
    padding: space.md,
    marginTop: space.sm,
    gap: space.sm,
  },
  input: {
    ...text.body,
    backgroundColor: color.ground,
    borderWidth: size.border,
    borderColor: color.controlBorder,
    borderRadius: radius.md,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
    color: color.ink,
  },
  inputError: {
    borderColor: color.danger,
  },
  errorText: {
    ...text.caption,
    color: color.danger,
  },
  // The card spaces its fields with `gap`; drop the pickers' own margin.
  inlineField: {
    marginBottom: 0,
  },
  picked: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.sm,
    backgroundColor: color.tint,
    borderWidth: size.hairline,
    borderColor: color.line,
    borderRadius: radius.md,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
  },
  pickedName: {
    ...text.bodyStrong,
    flex: 1,
    color: color.ink,
  },
  actions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: space.sm,
  },
  cancelButton: {
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
    borderRadius: radius.md,
    borderWidth: size.border,
    borderColor: color.controlBorder,
  },
  cancelText: {
    ...text.label,
    color: color.ink,
  },
  saveButton: {
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
    borderRadius: radius.md,
    backgroundColor: color.fill,
  },
  saveButtonDisabled: {
    backgroundColor: color.line,
  },
  saveText: {
    ...text.label,
    color: color.onFill,
  },
}));
