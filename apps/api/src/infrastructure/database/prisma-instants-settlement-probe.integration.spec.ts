import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { applyMigrations } from "../../../scripts/apply-migrations.js";
import type { InstantsSettlement } from "../../application/instants/settled-instants.js";
import {
  createScratchDatabase,
  dropScratchDatabase,
  rowsInUtc,
} from "../../../test/integration/scratch-database.js";
import { createPrismaClient } from "./create-prisma-client.js";
import { PrismaInstantsSettlementProbe } from "./prisma-instants-settlement-probe.js";

const SCRATCH = "lifeos_instants_probe_test";
const UNREACHABLE_DATABASE_URL =
  "postgresql://lifeos:unused@127.0.0.1:1/lifeos";
const LIMIT_MS = 120_000;

let databaseUrl = "";

async function settlementOf(url: string): Promise<InstantsSettlement> {
  const prisma = createPrismaClient(url);
  try {
    return await new PrismaInstantsSettlementProbe(prisma).settlement();
  } finally {
    await prisma.$disconnect();
  }
}

beforeAll(async () => {
  databaseUrl = await createScratchDatabase(SCRATCH);
}, LIMIT_MS);

afterAll(async () => {
  await dropScratchDatabase(SCRATCH);
}, LIMIT_MS);

describe("the probe of settled instants", () => {
  it(
    "reads a database from before this version, without the table, as unsettled",
    async () => {
      expect(await settlementOf(databaseUrl)).toBe("unsettled");
    },
    LIMIT_MS,
  );

  it(
    "reads a table that holds no decision as unsettled",
    async () => {
      await applyMigrations(databaseUrl);
      expect(await settlementOf(databaseUrl)).toBe("unsettled");
    },
    LIMIT_MS,
  );

  it(
    "reads a recorded decision as settled",
    async () => {
      await rowsInUtc(
        databaseUrl,
        `INSERT INTO instant_correction (id, decided_at, outcome, session_time_zone, values_changed) VALUES (1, now(), 'not_needed', 'UTC', '{}'::jsonb)`,
      );
      expect(await settlementOf(databaseUrl)).toBe("settled");
    },
    LIMIT_MS,
  );

  it(
    "says that a database that does not answer could not be read",
    async () => {
      expect(await settlementOf(UNREACHABLE_DATABASE_URL)).toBe("unreadable");
    },
    LIMIT_MS,
  );
});
