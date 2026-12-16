import type { FastifyInstance, FastifyRequest } from "fastify";
import { z } from "zod";
import {
  generateInviteCode,
  INVITE_TTL_MS,
  isHouseholdEmpty,
} from "../lib/household.js";
import { householdJoinLimit } from "../lib/importRateLimit.js";
import { prisma } from "../lib/prisma.js";

const joinSchema = z.object({
  code: z.string().trim().min(1).max(32),
});

// The demo credentials are public: a visitor must not hand out codes to the
// demo kitchen or pull it into a real one.
const isDemoUser = (request: FastifyRequest): boolean => {
  const demoUserId = process.env.DEMO_USER_ID?.trim();
  return Boolean(demoUserId) && request.userId === demoUserId;
};

const loadHousehold = async (householdId: string, userId: string) => {
  const household = await prisma.household.findUniqueOrThrow({
    where: { id: householdId },
    include: { members: { orderBy: { joinedAt: "asc" } } },
  });
  const inviteOpen =
    household.inviteCode !== null &&
    household.inviteExpiresAt !== null &&
    household.inviteExpiresAt > new Date();
  return {
    id: household.id,
    members: household.members.map((member) => ({
      email: member.email,
      isYou: member.userId === userId,
      joinedAt: member.joinedAt,
    })),
    invite: inviteOpen
      ? { code: household.inviteCode, expiresAt: household.inviteExpiresAt }
      : null,
  };
};

export async function householdRoutes(server: FastifyInstance) {
  server.get("/household", async (request) =>
    loadHousehold(request.householdId, request.userId),
  );

  // Creates the invite code, or replaces the open one. Any member can.
  server.post("/household/invite", async (request, reply) => {
    if (isDemoUser(request)) {
      return reply.code(403).send({ error: "Not available for the demo" });
    }
    const household = await prisma.household.update({
      where: { id: request.householdId },
      data: {
        inviteCode: generateInviteCode(),
        inviteExpiresAt: new Date(Date.now() + INVITE_TTL_MS),
      },
    });
    return { code: household.inviteCode, expiresAt: household.inviteExpiresAt };
  });

  server.delete("/household/invite", async (request, reply) => {
    await prisma.household.update({
      where: { id: request.householdId },
      data: { inviteCode: null, inviteExpiresAt: null },
    });
    return reply.code(204).send();
  });

  server.post("/household/join", async (request, reply) => {
    const { code } = joinSchema.parse(request.body ?? {});
    if (isDemoUser(request)) {
      return reply.code(403).send({ error: "Not available for the demo" });
    }

    const check = householdJoinLimit(request.userId, Date.now());
    if (!check.allowed) {
      return reply
        .code(429)
        .header("retry-after", String(check.retryAfterSeconds))
        .send({ error: "Too many requests" });
    }

    const normalizedCode = code.toUpperCase();
    const target = await prisma.household.findFirst({
      where: {
        inviteCode: normalizedCode,
        inviteExpiresAt: { gt: new Date() },
      },
      select: { id: true },
    });
    if (!target) {
      return reply.code(404).send({ error: "Invalid code" });
    }
    if (target.id === request.householdId) {
      return reply.code(409).send({ error: "Already a member" });
    }

    const oldHouseholdId = request.householdId;
    const outcome = await prisma.$transaction(async (tx) => {
      if (!(await isHouseholdEmpty(tx, oldHouseholdId))) {
        return "not-empty" as const;
      }

      // Single use: only the first join with this code clears it.
      const claimed = await tx.household.updateMany({
        where: { id: target.id, inviteCode: normalizedCode },
        data: { inviteCode: null, inviteExpiresAt: null },
      });
      if (claimed.count === 0) {
        return "invalid" as const;
      }

      await tx.householdMember.update({
        where: { userId: request.userId },
        data: { householdId: target.id, joinedAt: new Date() },
      });

      // The old household is dropped once nobody is left in it. It is empty
      // apart from blank shopping lists, which go with it.
      const remaining = await tx.householdMember.count({
        where: { householdId: oldHouseholdId },
      });
      if (remaining === 0) {
        await tx.shoppingList.deleteMany({
          where: { householdId: oldHouseholdId },
        });
        await tx.household.delete({ where: { id: oldHouseholdId } });
      }
      return "joined" as const;
    });

    if (outcome === "not-empty") {
      return reply.code(409).send({ error: "Household not empty" });
    }
    if (outcome === "invalid") {
      return reply.code(404).send({ error: "Invalid code" });
    }
    return loadHousehold(target.id, request.userId);
  });
}
