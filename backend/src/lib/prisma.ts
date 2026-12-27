import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient;
};

// Runtime connection (prisma.config.ts DIRECT_URL is only for migrations).
const url = process.env.DATABASE_URL?.trim() || "";

if (!url) {
  throw new Error("DATABASE_URL is required to build the Prisma client");
}

const adapter = new PrismaPg({
  connectionString: url,
  // The default drops a connection after 10 idle seconds, so most taps would
  // log in to the database again first.
  idleTimeoutMillis: 5 * 60_000,
  // Kept open longer, so fewer of them: Supabase's pooler allows 15 in all, and
  // two servers overlap during a deploy.
  max: 5,
  // Fail instead of waiting forever when the database is unreachable.
  connectionTimeoutMillis: 10_000,
});

export const prisma = globalForPrisma.prisma ?? new PrismaClient({ adapter });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
