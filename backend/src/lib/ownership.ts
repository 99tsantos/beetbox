import type { CategoryType, Prisma } from "@prisma/client";

import { prisma } from "./prisma.js";

// Ownership checks for ids the client sends. Routes keep their own status
// codes: a referenced id outside the household is a 400 ("invalid …"), the
// resource in the URL not being found is a 404. Every check is scoped by the
// caller's household.

export const ownsIngredient = async (
  householdId: string,
  id: string,
): Promise<boolean> =>
  (await prisma.ingredient.count({ where: { id, householdId } })) > 0;

export const ownsSupermarket = async (
  householdId: string,
  id: string,
): Promise<boolean> =>
  (await prisma.supermarket.count({ where: { id, householdId } })) > 0;

// True when every id belongs to the household (duplicates allowed, empty = true).
export const ownsSupermarkets = async (
  householdId: string,
  ids: string[],
): Promise<boolean> => {
  const uniqueIds = [...new Set(ids)];
  if (uniqueIds.length === 0) {
    return true;
  }
  const owned = await prisma.supermarket.count({
    where: { householdId, id: { in: uniqueIds } },
  });
  return owned === uniqueIds.length;
};

// A category is only valid for the kind of row it is attached to.
export const ownsCategory = async (
  householdId: string,
  id: string,
  type: CategoryType,
): Promise<boolean> =>
  (await prisma.category.count({ where: { id, householdId, type } })) > 0;

export const findOwnedShoppingList = <
  Include extends Prisma.ShoppingListInclude = Record<string, never>,
>(
  householdId: string,
  id: string,
  include?: Include,
) =>
  prisma.shoppingList.findFirst({
    where: { id, householdId },
    include,
  }) as Promise<Prisma.ShoppingListGetPayload<{ include: Include }> | null>;
