import { useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";

import type { PriceCurrency } from "../apis/ingredients";
import type { TranslationDictionary } from "../i18n";
import { formatPriceInput, parsePriceInput } from "../lib/parsePrice";
import { makeStyles, useTheme } from "../theme/ThemeProvider";
import { radius, size, space, text } from "../theme/tokens";
import SupermarketCombobox from "./SupermarketCombobox";
import UnitPicker from "./UnitPicker";

export type PriceCaptureInput = {
  supermarketId: string;
  priceMinor: number;
  currency: PriceCurrency;
  packQty: number | null;
  packUnit: string | null;
  brand: string | null;
  isPromo: boolean;
};

type PriceCaptureInitial = {
  supermarketId?: string | null;
  supermarketName?: string | null;
  priceMinor?: number | null;
  packQty?: number | null;
  packUnit?: string | null;
  brand?: string | null;
  isPromo?: boolean | null;
};

type PriceCaptureEditorProps = {
  t: TranslationDictionary;
  currency: PriceCurrency;
  initial?: PriceCaptureInitial;
  /** True when the host has no fixed store (details modal / list without one). */
  showStorePicker?: boolean;
  saving?: boolean;
  onSave: (input: PriceCaptureInput) => void;
  /** Omitted in the details modal, where the modal's own Close button is used. */
  onCancel?: () => void;
};

// One capture form shared by the shopping-list row and the ingredient details
// modal. Prices are parsed into minor units in exactly one place
// (lib/parsePrice.ts); the backend validates again and dedupes identical
// same-day observations.
export default function PriceCaptureEditor({
  t,
  currency,
  initial,
  showStorePicker = false,
  saving = false,
  onSave,
  onCancel,
}: PriceCaptureEditorProps) {
  const styles = useStyles();
  const { color } = useTheme();
  const [priceText, setPriceText] = useState(
    initial?.priceMinor != null
      ? formatPriceInput(initial.priceMinor, currency, t.locale)
      : "",
  );
  const [packQtyText, setPackQtyText] = useState(
    initial?.packQty != null ? String(initial.packQty) : "",
  );
  const [packUnit, setPackUnit] = useState<string | null>(
    initial?.packUnit ?? null,
  );
  const [brand, setBrand] = useState(initial?.brand ?? "");
  // Starts on when the prefilled price was a promo, so saving it again doesn't
  // record it as the normal price.
  const [isPromo, setIsPromo] = useState(initial?.isPromo === true);
  const [supermarketId, setSupermarketId] = useState<string | null>(
    initial?.supermarketId ?? null,
  );
  const [supermarketName, setSupermarketName] = useState(
    initial?.supermarketName ?? "",
  );

  const priceMinor = parsePriceInput(priceText, currency);
  const priceInvalid = priceText.trim().length > 0 && priceMinor === null;

  const parsedPackQty = packQtyText.trim()
    ? Number(packQtyText.trim().replace(",", "."))
    : null;
  const packQtyValid =
    parsedPackQty === null ||
    (Number.isFinite(parsedPackQty) && parsedPackQty > 0);
  // Same both-or-neither rule as the backend: a unit needs a quantity.
  const packUnitValid = !(packUnit != null && parsedPackQty === null);

  const canSave =
    !saving &&
    priceMinor !== null &&
    supermarketId !== null &&
    packQtyValid &&
    packUnitValid;

  const handleSave = () => {
    if (!canSave || priceMinor === null || supermarketId === null) return;

    onSave({
      supermarketId,
      priceMinor,
      currency,
      packQty: parsedPackQty,
      packUnit: parsedPackQty === null ? null : packUnit,
      brand: brand.trim() || null,
      isPromo,
    });
  };

  return (
    <View style={styles.container}>
      {showStorePicker ? (
        <SupermarketCombobox
          value={supermarketName}
          onChangeText={setSupermarketName}
          selectedId={supermarketId}
          onSelect={(supermarket) => {
            if (!supermarket) {
              // Draft typing clears the selection; keep the typed text.
              setSupermarketId(null);
              return;
            }
            setSupermarketId(supermarket.id);
            setSupermarketName(supermarket.name);
          }}
          placeholder={t.shoppingList.storeChipPlaceholder}
          createLabel={(name) =>
            t.shoppingList.createWithName.replace("{name}", name)
          }
        />
      ) : supermarketName ? (
        <Text style={styles.storeText}>
          {t.common.supermarket}: {supermarketName}
        </Text>
      ) : null}

      <TextInput
        value={priceText}
        onChangeText={setPriceText}
        placeholder={t.common.examples.price}
        placeholderTextColor={color.inkPlaceholder}
        keyboardType="decimal-pad"
        style={[styles.input, priceInvalid && styles.inputError]}
      />
      {priceInvalid ? (
        <Text style={styles.errorText}>{t.common.errors.invalidPrice}</Text>
      ) : null}

      <TextInput
        value={packQtyText}
        onChangeText={setPackQtyText}
        placeholder={t.common.examples.packSize}
        placeholderTextColor={color.inkPlaceholder}
        keyboardType="decimal-pad"
        style={[styles.input, !packQtyValid && styles.inputError]}
      />
      {packQtyValid && parsedPackQty !== null ? (
        <UnitPicker value={packUnit} onSelect={setPackUnit} t={t} />
      ) : null}

      <TextInput
        value={brand}
        onChangeText={setBrand}
        placeholder={t.common.examples.brand}
        placeholderTextColor={color.inkPlaceholder}
        style={styles.input}
      />

      <Pressable
        role="switch"
        aria-checked={isPromo}
        onPress={() => setIsPromo((current) => !current)}
        style={[styles.toggle, isPromo && styles.toggleSelected]}
      >
        <Text style={[styles.toggleText, isPromo && styles.toggleTextSelected]}>
          {t.shoppingList.onPromo}
        </Text>
      </Pressable>

      <View style={styles.actions}>
        {onCancel ? (
          <Pressable
            accessibilityRole="button"
            onPress={onCancel}
            style={styles.cancelButton}
          >
            <Text style={styles.cancelText}>{t.common.cancel}</Text>
          </Pressable>
        ) : null}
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
  storeText: {
    ...text.label,
    color: color.inkMuted,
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
  toggle: {
    alignSelf: "flex-start",
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
    borderRadius: radius.sm,
    backgroundColor: color.ground,
    borderWidth: size.border,
    borderColor: color.controlBorder,
  },
  toggleSelected: {
    backgroundColor: color.fill,
    borderColor: color.fill,
  },
  toggleText: {
    ...text.label,
    color: color.ink,
  },
  toggleTextSelected: {
    color: color.onFill,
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
