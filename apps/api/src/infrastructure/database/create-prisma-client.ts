import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "./generated/prisma/client.js";
import { withUtcSession } from "./utc-session.js";

const CONNECTION_TIMEOUT_MILLISECONDS = 2000;

export function createPrismaClient(databaseUrl: string): PrismaClient {
  const adapter = new PrismaPg({
    connectionString: withUtcSession(databaseUrl),
    connectionTimeoutMillis: CONNECTION_TIMEOUT_MILLISECONDS,
  });
  return new PrismaClient({ adapter });
}
