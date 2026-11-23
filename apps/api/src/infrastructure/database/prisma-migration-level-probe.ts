import type {
  MigrationLevel,
  MigrationLevelProbe,
} from "../../application/about/about-ports.js";
import type { PrismaClient } from "./generated/prisma/client.js";

interface MigrationRow {
  readonly latest: string | null;
  readonly applied: bigint;
}

export class PrismaMigrationLevelProbe implements MigrationLevelProbe {
  constructor(private readonly prisma: PrismaClient) {}

  async current(): Promise<MigrationLevel> {
    const rows = await this.prisma.$queryRaw<MigrationRow[]>`
      SELECT max("migration_name") AS "latest", count(*) AS "applied"
      FROM "_prisma_migrations"
      WHERE "finished_at" IS NOT NULL AND "rolled_back_at" IS NULL`;
    const row = rows[0];
    return {
      latest: row?.latest ?? null,
      applied: Number(row?.applied ?? 0),
    };
  }
}
