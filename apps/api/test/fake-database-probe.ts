import type { DatabaseProbe } from "../src/application/health/database-probe.js";

export class FakeDatabaseProbe implements DatabaseProbe {
  constructor(private readonly reachable: boolean) {}

  isReachable(): Promise<boolean> {
    return Promise.resolve(this.reachable);
  }
}
