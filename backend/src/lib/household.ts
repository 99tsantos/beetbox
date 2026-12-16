import { randomInt } from "node:crypto";
import type { Prisma } from "@prisma/client";

import { prisma } from "./prisma.js";

const isUniqueViolation = (error: unknown): boolean =>
  error instanceof Error &&
  "code" in error &&
  (error as { code?: unknown }).code === "P2002";

// Every request runs as a member of exactly one household. A user without a
// membership (an account made by hand in Supabase, or the demo user on a fresh
// database) gets a household of one on their first request.
export const resolveHouseholdId = async (
  userId: string,
  email: string | null,
): Promise<string> => {
  const member = await prisma.householdMember.findUnique({
    where: { userId },
    select: { householdId: true, email: true },
  });
  if (member) {
    // Members backfilled by the migration have no email yet.
    if (!member.email && email) {
      await prisma.householdMember.update({
        where: { userId },
        data: { email },
      });
    }
    return member.householdId;
  }

  try {
    const household = await prisma.household.create({
      data: { members: { create: { userId, email } } },
      select: { id: true },
    });
    return household.id;
  } catch (error) {
    // Two first requests at once: the other one created the membership.
    if (!isUniqueViolation(error)) {
      throw error;
    }
    const existing = await prisma.householdMember.findUniqueOrThrow({
      where: { userId },
      select: { householdId: true },
    });
    return existing.householdId;
  }
};

// No 0/O, 1/I/L: the code is read off one phone and typed into another.
const INVITE_ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";

export const generateInviteCode = (): string =>
  Array.from(
    { length: 8 },
    () => INVITE_ALPHABET[randomInt(INVITE_ALPHABET.length)],
  ).join("");

export const INVITE_TTL_MS = 48 * 60 * 60 * 1000;

// Joining is only allowed from an empty household, so nobody's data is merged
// or dropped. Empty shopping lists don't count: one is made on first open.
export const isHouseholdEmpty = async (
  tx: Prisma.TransactionClient,
  householdId: string,
): Promise<boolean> => {
  const where = { householdId };
  const counts = await Promise.all([
    tx.ingredient.count({ where }),
    tx.recipe.count({ where }),
    tx.pantryEntry.count({ where }),
    tx.expense.count({ where }),
    tx.supermarket.count({ where }),
    tx.category.count({ where }),
    tx.shoppingList.count({ where: { householdId, entries: { some: {} } } }),
  ]);
  return counts.every((count) => count === 0);
};
