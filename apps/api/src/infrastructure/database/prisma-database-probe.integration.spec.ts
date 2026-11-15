import { describe, expect, it } from "vitest";
import { testDatabaseUrl } from "../../../test/integration/test-database.js";
import { createPrismaClient } from "./create-prisma-client.js";
import { PrismaDatabaseProbe } from "./prisma-database-probe.js";

const UNREACHABLE_DATABASE_URL =
  "postgresql://lifeos:unused@127.0.0.1:1/lifeos";

async function probe(databaseUrl: string): Promise<boolean> {
  const prisma = createPrismaClient(databaseUrl);
  try {
    return await new PrismaDatabaseProbe(prisma).isReachable();
  } finally {
    await prisma.$disconnect();
  }
}

describe("PrismaDatabaseProbe against PostgreSQL", () => {
  it("reaches the test database", async () => {
    await expect(probe(testDatabaseUrl())).resolves.toBe(true);
  });

  it("reports a database that does not answer as unreachable", async () => {
    await expect(probe(UNREACHABLE_DATABASE_URL)).resolves.toBe(false);
  });
});
