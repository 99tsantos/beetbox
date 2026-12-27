import { currencyExponent, majorFromMinor, minorFromMajor } from "./money";

// Parsing a typed price is exactly one function here: input -> minor units.
// If the text carries more decimal places than the currency allows, it is
// rejected outright — the parser never guesses (see TODO: "reject more
// decimal places than the currency exponent").
// Returns null for anything that is not a valid non-negative price.
export const parsePriceInput = (
  value: unknown,
  currency: string,
): number | null => {
  if (typeof value !== "string" && typeof value !== "number") return null;

  const normalized = String(value).trim().replace(",", ".");
  if (!normalized) return null;
  if (!/^\d+(\.\d*)?$/.test(normalized)) return null;

  const decimalCount = normalized.includes(".")
    ? normalized.length - normalized.indexOf(".") - 1
    : 0;
  if (decimalCount > currencyExponent(currency)) return null;

  return minorFromMajor(Number(normalized), currency);
};

// Editable prefill text: the currency's fixed decimals and the app locale's
// separator ("1,10" in pt, not "1.1"), no grouping, so parsePriceInput reads
// it straight back.
export const formatPriceInput = (
  priceMinor: number,
  currency: string,
  locale: string,
): string => {
  const digits = currencyExponent(currency);
  return new Intl.NumberFormat(locale, {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
    useGrouping: false,
  }).format(majorFromMinor(priceMinor, currency));
};
