import { Client } from "pg";
import { withUtcSession } from "../src/infrastructure/database/utc-session.ts";
import { loadRootEnvironmentFile } from "../src/interface/configuration/root-environment-file.ts";
import { applyMigrations } from "./apply-migrations.ts";
import { askForDatabaseName } from "./ask-for-database-name.ts";
import { announceDatabaseTarget } from "./database-target.ts";
import {
  type DatabaseResetPlan,
  confirmationQuestion,
  planDatabaseReset,
  quotedIdentifier,
} from "./database-reset.ts";

async function dropAndCreate(plan: DatabaseResetPlan): Promise<void> {
  const database = quotedIdentifier(plan.databaseName);
  const client = new Client({
    connectionString: withUtcSession(plan.administrativeUrl),
  });
  await client.connect();
  try {
    await client.query(`DROP DATABASE IF EXISTS ${database} WITH (FORCE)`);
    console.log(`Dropped the database ${plan.databaseName}`);
    await client.query(`CREATE DATABASE ${database}`);
    console.log(`Created the database ${plan.databaseName}`);
  } finally {
    await client.end();
  }
}

async function resetDatabase(): Promise<void> {
  loadRootEnvironmentFile();
  const plan = planDatabaseReset(process.env);
  announceDatabaseTarget(plan.databaseUrl);
  const question = confirmationQuestion(plan.databaseName);
  if (!(await askForDatabaseName(question, plan.databaseName))) {
    console.log("Nothing was changed: the name did not match.");
    process.exitCode = 1;
    return;
  }
  await dropAndCreate(plan);
  await applyMigrations(plan.databaseUrl);
  console.log(`The database ${plan.databaseName} is empty and up to date.`);
}

await resetDatabase();
