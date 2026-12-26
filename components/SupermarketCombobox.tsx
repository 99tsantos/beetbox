import { useEffect } from "react";
import type { StyleProp, ViewStyle } from "react-native";

import type { Supermarket } from "../apis/types";
import {
  useCreateSupermarket,
  useSupermarketsQuery,
} from "../hooks/queries/useSupermarkets";
import { getActiveTranslations } from "../i18n";
import { showApiError } from "../lib/toast";
import SearchComboboxWithCreate from "./SearchComboboxWithCreate";

type SupermarketComboboxProps = {
  value: string;
  onChangeText: (value: string) => void;
  selectedId?: string | null;
  onSelect: (supermarket: Supermarket | null) => void;
  placeholder?: string;
  createLabel?: (name: string) => string;
  style?: StyleProp<ViewStyle>;
  /** Gets load and create errors instead of a toast, which a sheet covers. */
  onError?: (error: unknown) => void;
};

export default function SupermarketCombobox({
  value,
  onChangeText,
  selectedId,
  onSelect,
  placeholder,
  createLabel,
  style,
  onError,
}: SupermarketComboboxProps) {
  // Shared cache: a store created here shows up in every other picker and
  // in Settings without a reload.
  const { data: supermarkets = [], error } = useSupermarketsQuery();
  const createSupermarketMutation = useCreateSupermarket();

  useEffect(() => {
    if (!error) return;
    if (onError) {
      onError(error);
      return;
    }
    showApiError(error, getActiveTranslations().common.errors.requestFailed);
  }, [error, onError]);

  const handleCreate = async (name: string) => {
    try {
      const created = await createSupermarketMutation.mutateAsync({
        name: name.trim(),
      });
      onSelect(created);
    } catch (createError) {
      // Without onError, SearchComboboxWithCreate catches it and shows a toast.
      if (!onError) throw createError;
      onError(createError);
    }
  };

  return (
    <SearchComboboxWithCreate<Supermarket>
      value={value}
      onChangeText={(text) => {
        onChangeText(text);
        if (selectedId) {
          onSelect(null);
        }
      }}
      items={supermarkets}
      onSelect={onSelect}
      onCreate={handleCreate}
      placeholder={placeholder}
      createLabel={createLabel}
      excludeIds={[]}
      style={style}
    />
  );
}
