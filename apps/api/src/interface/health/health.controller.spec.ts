import type { NestExpressApplication } from "@nestjs/platform-express";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { afterEach, describe, it } from "vitest";
import { FakeDatabaseProbe } from "../../../test/fake-database-probe.js";
import { FakeGarminSyncLog } from "../../../test/fake-garmin-sync-log.js";
import { TEST_GARMIN_CONFIGURATION } from "../../../test/start-test-api.js";
import { GARMIN_SYNC_LOG } from "../../application/garmin/garmin-sync-log.js";
import { DATABASE_PROBE } from "../../application/health/database-probe.js";
import { RunMilestones } from "../../application/milestones/run-milestones.js";
import { NO_MILESTONE_RECORDS } from "../../domain/milestones/milestone-records.js";
import { AppModule } from "../app.module.js";
import {
  API_CONFIGURATION,
  type ApiConfiguration,
} from "../configuration/api-configuration.js";
import { GARMIN_CONFIGURATION } from "../configuration/garmin-configuration.js";
import { BUILD_CONFIGURATION } from "../configuration/build-configuration.js";
import { configureApp } from "../configure-app.js";

const TEST_CONFIGURATION: ApiConfiguration = {
  port: 0,
  databaseUrl: "postgresql://lifeos:unused@127.0.0.1:1/lifeos",
};

describe("GET /api/health", () => {
  let app: NestExpressApplication | undefined;

  async function startAppWithDatabaseReachable(
    reachable: boolean,
  ): Promise<NestExpressApplication> {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(API_CONFIGURATION)
      .useValue(TEST_CONFIGURATION)
      .overrideProvider(DATABASE_PROBE)
      .useValue(new FakeDatabaseProbe(reachable))
      .overrideProvider(BUILD_CONFIGURATION)
      .useValue({ version: "0.2.0-rc.1", releaseDate: null, commit: null })
      .overrideProvider(GARMIN_CONFIGURATION)
      .useValue(TEST_GARMIN_CONFIGURATION)
      .overrideProvider(GARMIN_SYNC_LOG)
      .useValue(new FakeGarminSyncLog())
      .overrideProvider(RunMilestones)
      .useValue({ execute: () => Promise.resolve(NO_MILESTONE_RECORDS) })
      .compile();
    const startedApp =
      moduleRef.createNestApplication<NestExpressApplication>();
    configureApp(startedApp);
    await startedApp.init();
    app = startedApp;
    return startedApp;
  }

  afterEach(async () => {
    await app?.close();
    app = undefined;
  });

  it("answers 200 with the version and the database up when the probe reaches it", async () => {
    const startedApp = await startAppWithDatabaseReachable(true);

    await request(startedApp.getHttpServer())
      .get("/api/health")
      .expect(200)
      .expect("Content-Type", /json/)
      .expect({ status: "ok", version: "0.2.0-rc.1", database: "up" });
  });

  it("answers 200 with the database down when the probe cannot reach it", async () => {
    const startedApp = await startAppWithDatabaseReachable(false);

    await request(startedApp.getHttpServer())
      .get("/api/health")
      .expect(200)
      .expect("Content-Type", /json/)
      .expect({ status: "ok", version: "0.2.0-rc.1", database: "down" });
  });
});
