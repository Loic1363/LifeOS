import { readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { afterAll, describe, expect, it } from "vitest";
import { createTestPrismaClient } from "../../../test/integration/test-database.js";
import { PrismaMigrationLevelProbe } from "./prisma-migration-level-probe.js";

const prisma = createTestPrismaClient();
const MIGRATIONS = fileURLToPath(
  new URL("../../../prisma/migrations", import.meta.url),
);

afterAll(async () => {
  await prisma.$disconnect();
});

describe("PrismaMigrationLevelProbe", () => {
  it("answers the latest applied migration and how many are applied", async () => {
    const folders = readdirSync(MIGRATIONS, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name)
      .sort();

    expect(await new PrismaMigrationLevelProbe(prisma).current()).toEqual({
      latest: folders.at(-1),
      applied: folders.length,
    });
  });
});
