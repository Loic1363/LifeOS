import { Module } from "@nestjs/common";
import { CheckHealth } from "../../application/health/check-health.js";
import {
  DATABASE_PROBE,
  type DatabaseProbe,
} from "../../application/health/database-probe.js";
import type { PrismaClient } from "../../infrastructure/database/generated/prisma/client.js";
import { PrismaDatabaseProbe } from "../../infrastructure/database/prisma-database-probe.js";
import { DatabaseModule, PRISMA_CLIENT } from "../database/database.module.js";
import { HealthController } from "./health.controller.js";

@Module({
  imports: [DatabaseModule],
  controllers: [HealthController],
  providers: [
    {
      provide: DATABASE_PROBE,
      useFactory: (prisma: PrismaClient) => new PrismaDatabaseProbe(prisma),
      inject: [PRISMA_CLIENT],
    },
    {
      provide: CheckHealth,
      useFactory: (databaseProbe: DatabaseProbe) =>
        new CheckHealth(databaseProbe),
      inject: [DATABASE_PROBE],
    },
  ],
})
export class HealthModule {}
