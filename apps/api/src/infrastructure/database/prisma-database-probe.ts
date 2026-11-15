import type { DatabaseProbe } from "../../application/health/database-probe.js";
import type { PrismaClient } from "./generated/prisma/client.js";

export class PrismaDatabaseProbe implements DatabaseProbe {
  constructor(private readonly prisma: PrismaClient) {}

  async isReachable(): Promise<boolean> {
    try {
      await this.prisma.$queryRaw`SELECT 1`;
      return true;
    } catch {
      return false;
    }
  }
}
