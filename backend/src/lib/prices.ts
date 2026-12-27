import type { Prisma, PrismaClient } from "@prisma/client";
import { PURCHASE_UNITS, toBaseQuantity } from "./units.js";

// Shared price-observation helpers. This file is the single source of truth
// for "current price" (latest observation per tuple) and for insert-only
// writes with same-day dedupe — no consumer re-derives either.

type PriceObservationInput = {
  ingredientId: string;
  supermarketId: string;
  priceMinor: number;
  currency: string;
  packQty: number | null;
  packUnit: string | null;
  brand: string | null;
  isPromo: boolean | null;
};

type Db = PrismaClient | Prisma.TransactionClient;

// A price observation key: latest observation per (ingredient, supermarket,
// pack, brand). Pack units are enum-validated at the route, so no further
// normalization is needed here; null always matches only null.
export const currentPriceGroupKey = (entry: {
  supermarketId: string;
  packQty: number | null;
  packUnit: string | null;
  brand: string | null;
}): string =>
  [
    entry.supermarketId,
    entry.packQty ?? "",
    entry.packUnit ?? "",
    entry.brand ?? "",
  ].join("|");

// Brand is an observable, not identity: empty string becomes null at the
// route boundary. When filtering in Prisma, always pass an explicit null
// (never `undefined`, which Prisma treats as "any brand").
export const normalizeBrand = (
  brand: string | null | undefined,
): string | null => {
  if (brand === undefined || brand === null) return null;
  const trimmed = brand.trim();
  return trimmed ? trimmed : null;
};

// Pack size both-or-neither: packUnit requires packQty (same rule as entry
// quantity/unit).
export const packQuantityUnitRefine = (value: {
  packQty?: number | null;
  packUnit?: string | null;
}) => !(value.packUnit != null && value.packQty == null);

// Start of the UTC day. The server cannot see the client's local day; the
// dedupe is a same-trip safety net, so a UTC-day boundary is a good enough
// approximation (Portugal sits within UTC±1).
export const startOfUtcDay = (date: Date): Date => {
  const start = new Date(date);
  start.setUTCHours(0, 0, 0, 0);
  return start;
};

// Everything logged since `observedAfter` that competes for the same "current
// price" slot (see currentPriceGroupKey).
const sameGroupWhere = (
  input: PriceObservationInput,
  observedAfter: Date,
): Prisma.IngredientPriceWhereInput => ({
  ingredientId: input.ingredientId,
  supermarketId: input.supermarketId,
  packQty: input.packQty ?? null,
  packUnit: input.packUnit ?? null,
  brand: normalizeBrand(input.brand),
  observedAt: { gte: observedAfter },
});

// Insert-only write. If today's latest observation for this ingredient +
// supermarket + pack + brand already says the same thing (price, currency,
// promo), return it instead of creating a duplicate. Only the latest counts:
// 3.49, then a mistyped 3.94, then 3.49 again must make 3.49 current.
//
// Call it inside `prisma.$transaction`: a transaction-scoped advisory lock on
// (ingredient, supermarket) makes the check-then-insert atomic, so two
// identical requests at once (a retry after a timeout, two devices) can't both
// insert. Outside a transaction the lock is released straight away.
export const logPriceObservation = async (
  db: Prisma.TransactionClient,
  input: PriceObservationInput,
  now: Date,
) => {
  const lockKey = `price:${input.ingredientId}|${input.supermarketId}`;
  await db.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${lockKey}))`;

  const latest = await db.ingredientPrice.findFirst({
    where: sameGroupWhere(input, startOfUtcDay(now)),
    orderBy: { observedAt: "desc" },
  });
  if (
    latest &&
    latest.priceMinor === input.priceMinor &&
    latest.currency === input.currency &&
    (latest.isPromo ?? false) === (input.isPromo ?? false)
  ) {
    return latest;
  }

  return db.ingredientPrice.create({
    data: {
      ingredientId: input.ingredientId,
      supermarketId: input.supermarketId,
      priceMinor: input.priceMinor,
      currency: input.currency,
      observedAt: now,
      packQty: input.packQty ?? null,
      packUnit: input.packUnit ?? null,
      brand: normalizeBrand(input.brand),
      isPromo: input.isPromo ?? null,
    },
  });
};

// "Current price" for a set of ingredients: the latest observation per
// (ingredient, supermarket, pack, brand). Read-side only; one query for the
// whole set (shopping-list estimator), ordered by the DB index and deduped in
// memory. Callers group the result by `ingredientId`.
export const getCurrentPricesForIngredients = (
  db: Db,
  ingredientIds: string[],
) => {
  if (ingredientIds.length === 0) {
    return Promise.resolve<CurrentPriceObservation[]>([]);
  }

  return db.ingredientPrice
    .findMany({
      where: { ingredientId: { in: ingredientIds } },
      orderBy: { observedAt: "desc" },
      include: { supermarket: true },
    })
    .then((observations) => {
      const seen = new Set<string>();
      return observations.filter((entry) => {
        const key = `${entry.ingredientId}|${currentPriceGroupKey(entry)}`;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
    });
};

// Newest observation per ingredient for one user (the Products list marker).
// The newest observation is always the current price of its own group, so
// this agrees with the rule above.
export const getLatestPricePerIngredient = (db: Db, householdId: string) =>
  db.ingredientPrice.findMany({
    where: { ingredient: { householdId } },
    orderBy: [{ ingredientId: "asc" }, { observedAt: "desc" }],
    distinct: ["ingredientId"],
    select: { ingredientId: true, priceMinor: true, currency: true },
  });

// "Current price" for one ingredient: same rule as above, single-id wrapper.
export const getCurrentPricesForIngredient = (db: Db, ingredientId: string) =>
  getCurrentPricesForIngredients(db, [ingredientId]);

export type CurrentPriceObservation = Prisma.IngredientPriceGetPayload<{
  include: { supermarket: true };
}>;

export type NeededAmount = {
  quantity: number | null;
  unit: string | null;
};

// How many of the observed product cover what the list entry asks for.
// Whole packs only (you can't buy 1.5 packs), so this rounds up.
// - untracked entry (no quantity) → 1
// - bare count ("3x") → 3 of whatever was priced
// - "1 kg" vs a 500 g pack → 2; same family only (g/kg, ml/L, or same unit)
// - no pack size on the observation: purchase units ("2 can") multiply,
//   anything else (e.g. "300 g" vs an unsized price) counts as 1 — the price
//   is assumed to cover one purchase
// - different families ("6 pc" vs a 500 g pack) → 1
export const estimatePackCount = (
  needed: NeededAmount | undefined,
  observation: { packQty: number | null; packUnit: string | null },
): number => {
  if (!needed || needed.quantity == null) return 1;
  if (needed.unit == null) return Math.max(1, Math.ceil(needed.quantity));

  if (observation.packQty != null && observation.packUnit != null) {
    const need = toBaseQuantity(needed.quantity, needed.unit);
    const pack = toBaseQuantity(observation.packQty, observation.packUnit);
    if (need.family !== pack.family || pack.amount <= 0) return 1;
    // Epsilon keeps float noise (0.3 kg / 100 g = 3.0000000004) from adding a pack.
    return Math.max(1, Math.ceil(need.amount / pack.amount - 1e-9));
  }

  return PURCHASE_UNITS.has(needed.unit)
    ? Math.max(1, Math.ceil(needed.quantity))
    : 1;
};

// Cheapest current observation for the needed amount (price × packs needed,
// so a cheap small pack doesn't win when you need a kilo): prefer the given
// store, fall back to any store when the preferred one has no current price
// for that ingredient. Ties go to the most recently observed row.
export const pickCheapestPriceObservation = (
  observations: CurrentPriceObservation[],
  preferredSupermarketId?: string | null,
  needed?: NeededAmount,
): CurrentPriceObservation | null => {
  const preferred = preferredSupermarketId
    ? observations.filter(
        (entry) => entry.supermarketId === preferredSupermarketId,
      )
    : [];
  const candidates = preferred.length > 0 ? preferred : observations;
  const cost = (entry: CurrentPriceObservation) =>
    entry.priceMinor * estimatePackCount(needed, entry);

  return candidates.reduce<CurrentPriceObservation | null>(
    (cheapest, entry) => {
      if (!cheapest) return entry;
      if (cost(entry) < cost(cheapest)) return entry;
      if (
        cost(entry) === cost(cheapest) &&
        entry.observedAt > cheapest.observedAt
      ) {
        return entry;
      }
      return cheapest;
    },
    null,
  );
};

// Latest current observation: same store preference, then newest observedAt.
// The DB query already orders by observedAt desc, so the first match is the
// newest.
export const pickLatestPriceObservation = (
  observations: CurrentPriceObservation[],
  preferredSupermarketId?: string | null,
): CurrentPriceObservation | null => {
  const preferred = preferredSupermarketId
    ? observations.filter(
        (entry) => entry.supermarketId === preferredSupermarketId,
      )
    : [];
  return (preferred.length > 0 ? preferred : observations)[0] ?? null;
};
