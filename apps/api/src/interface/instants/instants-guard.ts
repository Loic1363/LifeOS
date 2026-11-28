import {
  type AcceptedSettlement,
  type InstantsSettlementProbe,
  requireSettledInstants,
} from "../../application/instants/settled-instants.js";
import { createPrismaClient } from "../../infrastructure/database/create-prisma-client.js";
import { PrismaInstantsSettlementProbe } from "../../infrastructure/database/prisma-instants-settlement-probe.js";
import { loadApiConfiguration } from "../configuration/api-configuration.js";

type Environment = Readonly<Record<string, string | undefined>>;

export interface OpenedProbe {
  readonly probe: InstantsSettlementProbe;
  readonly close: () => Promise<void>;
}

export type ProbeOpener = (databaseUrl: string) => OpenedProbe;

export type GuardOutcome = AcceptedSettlement | "not-guarded";

const PRODUCTION = "production";

export function openPrismaProbe(databaseUrl: string): OpenedProbe {
  const prisma = createPrismaClient(databaseUrl);
  return {
    probe: new PrismaInstantsSettlementProbe(prisma),
    close: () => prisma.$disconnect(),
  };
}

export function guardsInstants(environment: Environment): boolean {
  return environment["NODE_ENV"] === PRODUCTION;
}

export async function guardSettledInstants(
  environment: Environment,
  open: ProbeOpener = openPrismaProbe,
): Promise<GuardOutcome> {
  if (!guardsInstants(environment)) {
    return "not-guarded";
  }
  const opened = open(loadApiConfiguration(environment).databaseUrl);
  try {
    return await requireSettledInstants(opened.probe);
  } finally {
    await opened.close().catch(() => undefined);
  }
}
