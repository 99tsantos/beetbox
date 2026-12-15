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
    select: { householdId: true },
  });
  if (member) {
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
