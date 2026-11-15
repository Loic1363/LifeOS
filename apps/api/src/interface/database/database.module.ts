import { Inject, Module, type OnModuleDestroy } from "@nestjs/common";
import { createPrismaClient } from "../../infrastructure/database/create-prisma-client.js";
import type { PrismaClient } from "../../infrastructure/database/generated/prisma/client.js";
import {
  API_CONFIGURATION,
  type ApiConfiguration,
} from "../configuration/api-configuration.js";

export const PRISMA_CLIENT = Symbol("PrismaClient");

@Module({
  providers: [
    {
      provide: PRISMA_CLIENT,
      useFactory: (configuration: ApiConfiguration) =>
        createPrismaClient(configuration.databaseUrl),
      inject: [API_CONFIGURATION],
    },
  ],
  exports: [PRISMA_CLIENT],
})
export class DatabaseModule implements OnModuleDestroy {
  constructor(@Inject(PRISMA_CLIENT) private readonly prisma: PrismaClient) {}

  async onModuleDestroy(): Promise<void> {
    await this.prisma.$disconnect();
  }
}
