import type * as DemoDataDatabaseModule from "../src/interface/demo/demo-data-database.ts";
import { loadRootEnvironmentFile } from "../src/interface/configuration/root-environment-file.ts";
import { createTestDatabaseIfMissing } from "../test/integration/create-test-database.ts";
import { applyMigrations } from "./apply-migrations.ts";
import { askForDatabaseName } from "./ask-for-database-name.ts";
import { announceDatabaseTarget } from "./database-target.ts";
import {
  formatDemoSummary,
  planDemoSeed,
  replacementQuestion,
} from "./demo-seed.ts";

const COMPILED_DEMO_DATA_DATABASE = new URL(
  "../dist/interface/demo/demo-data-database.js",
  import.meta.url,
);

async function loadDemoDataDatabase(): Promise<typeof DemoDataDatabaseModule> {
  return (await import(
    COMPILED_DEMO_DATA_DATABASE.href
  )) as typeof DemoDataDatabaseModule;
}

async function seedDatabase(): Promise<void> {
  loadRootEnvironmentFile();
  const plan = planDemoSeed(process.env, process.argv[2]);
  announceDatabaseTarget(plan.databaseUrl);
  await createTestDatabaseIfMissing(plan.databaseUrl);
  await applyMigrations(plan.databaseUrl);
  const demo = await loadDemoDataDatabase();
  const database = demo.openDemoDataDatabase(plan.databaseUrl);
  try {
    if (await database.seeding.holdsData()) {
      const question = replacementQuestion(plan.databaseName);
      if (!(await askForDatabaseName(question, plan.databaseName))) {
        console.log("Nothing was changed: the name did not match.");
        process.exitCode = 1;
        return;
      }
    }
    const today = demo.defaultEntryDate(database.clock.now());
    const data = demo.generateDemoData(today);
    await database.seeding.replaceEverythingWith(data);
    console.log(
      formatDemoSummary(plan.databaseName, demo.summarizeDemoData(data)),
    );
  } finally {
    await database.close();
  }
}

await seedDatabase();
