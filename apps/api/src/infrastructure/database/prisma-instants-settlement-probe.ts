import type {
  InstantsSettlement,
  InstantsSettlementProbe,
} from "../../application/instants/settled-instants.js";
import type { PrismaClient } from "./generated/prisma/client.js";

interface PresenceRow {
  readonly present: boolean;
}

export class PrismaInstantsSettlementProbe implements InstantsSettlementProbe {
  constructor(private readonly prisma: PrismaClient) {}

  private async decisionIsRecorded(): Promise<boolean> {
    const rows = await this.prisma.$queryRaw<PresenceRow[]>`
      SELECT to_regclass('public.instant_correction') IS NOT NULL AS "present"`;
    if (rows[0]?.present !== true) {
      return false;
    }
    return (await this.prisma.instantCorrection.count()) > 0;
  }

  async settlement(): Promise<InstantsSettlement> {
    try {
      return (await this.decisionIsRecorded()) ? "settled" : "unsettled";
    } catch {
      return "unreadable";
    }
  }
}
