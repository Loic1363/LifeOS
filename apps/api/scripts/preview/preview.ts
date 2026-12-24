import { fileURLToPath } from "node:url";
import { loadRootEnvironmentFile } from "../../src/interface/configuration/root-environment-file.ts";
import { askForDatabaseName } from "../ask-for-database-name.ts";
import { announceDatabaseTarget } from "../database-target.ts";
import {
  installStateOf,
  readInstallFacts,
  recordInstall,
} from "./install-state.ts";
import { PREVIEW_DATABASE } from "./preview-database.ts";
import {
  type PreviewSettings,
  previewSettingsFrom,
} from "./preview-environment.ts";
import { busyPortsMessage, portsInUse } from "./preview-ports.ts";

const REPOSITORY_ROOT = fileURLToPath(new URL("../../../../", import.meta.url));

const INSTALL_NEEDED_EXIT_CODE = 3;

const RESET_QUESTION = `This drops the database "${PREVIEW_DATABASE}" with all its demo data, recreates it and loads fresh demo data.\nThe databases lifeos and lifeos_test are not touched.\nType ${PREVIEW_DATABASE} to confirm: `;

type Command = (settings: () => PreviewSettings) => Promise<number>;

async function withApiSources(): Promise<void> {
  await import("../source-imports.ts");
  await import("./compile-api-sources.ts");
}

async function checkPorts(settings: () => PreviewSettings): Promise<number> {
  const { webPort, apiPort } = settings();
  const busy = await portsInUse([webPort, apiPort]);
  if (busy.length > 0) {
    console.error(
      busyPortsMessage(
        busy,
        new Map([
          [webPort, "web app"],
          [apiPort, "API"],
        ]),
      ),
    );
    return 1;
  }
  console.log(
    `Port ${String(webPort)} (web app) and port ${String(apiPort)} (API) are free.`,
  );
  return 0;
}

function checkDependencies(): Promise<number> {
  const facts = readInstallFacts(REPOSITORY_ROOT);
  const state = installStateOf(facts);
  if (state === "current") {
    if (facts.stampText === null) {
      recordInstall(REPOSITORY_ROOT);
    }
    console.log("Dependencies are installed and match package-lock.json.");
    return Promise.resolve(0);
  }
  console.log(
    state === "missing"
      ? "Dependencies are not installed yet."
      : "package-lock.json changed since the last install.",
  );
  return Promise.resolve(INSTALL_NEEDED_EXIT_CODE);
}

function recordDependencies(): Promise<number> {
  recordInstall(REPOSITORY_ROOT);
  return Promise.resolve(0);
}

async function prepareDatabase(
  settings: () => PreviewSettings,
): Promise<number> {
  await withApiSources();
  const admin = await import("./preview-database-admin.ts");
  const { databaseUrl } = settings();
  await admin.waitForDatabaseServer(databaseUrl);
  const created = await admin.createPreviewDatabaseIfMissing(databaseUrl);
  console.log(
    created
      ? `Created the database ${PREVIEW_DATABASE}.`
      : `The database ${PREVIEW_DATABASE} exists.`,
  );
  return 0;
}

async function migrate(settings: () => PreviewSettings): Promise<number> {
  await withApiSources();
  const loader = await import("./preview-data-loader.ts");
  await loader.migratePreviewDatabase(settings().databaseUrl);
  return 0;
}

async function demoData(settings: () => PreviewSettings): Promise<number> {
  await withApiSources();
  const loader = await import("./preview-data-loader.ts");
  const outcome = await loader.loadPreviewData(
    settings().databaseUrl,
    "when-empty-or-old",
  );
  if (outcome === "kept") {
    console.log(
      `${PREVIEW_DATABASE} already holds demo data up to today: it is kept as it is. Run local-reset.cmd for fresh demo data.`,
    );
  }
  if (outcome === "refreshed") {
    console.log(
      `The demo data of ${PREVIEW_DATABASE} ended before today: they were generated again up to today. Your theme, style, language and other settings are kept.`,
    );
  }
  return 0;
}

async function run(settings: () => PreviewSettings): Promise<number> {
  const { runPreview } = await import("./preview-runner.ts");
  return runPreview(REPOSITORY_ROOT, settings(), process.env);
}

async function reset(settings: () => PreviewSettings): Promise<number> {
  const { databaseUrl } = settings();
  if (!(await askForDatabaseName(RESET_QUESTION, PREVIEW_DATABASE))) {
    console.log("Nothing was changed: the name did not match.");
    return 1;
  }
  await withApiSources();
  const admin = await import("./preview-database-admin.ts");
  const loader = await import("./preview-data-loader.ts");
  await admin.waitForDatabaseServer(databaseUrl);
  await admin.recreatePreviewDatabase(databaseUrl);
  console.log(`Dropped and recreated the database ${PREVIEW_DATABASE}.`);
  await loader.migratePreviewDatabase(databaseUrl);
  await loader.loadPreviewData(databaseUrl, "fresh");
  return 0;
}

function announcingItsTarget(command: Command): Command {
  return (settings) => {
    announceDatabaseTarget(settings().databaseUrl);
    return command(settings);
  };
}

const COMMANDS: Readonly<Record<string, Command>> = {
  ports: checkPorts,
  dependencies: checkDependencies,
  "dependencies-installed": recordDependencies,
  database: announcingItsTarget(prepareDatabase),
  migrate: announcingItsTarget(migrate),
  "demo-data": announcingItsTarget(demoData),
  run: announcingItsTarget(run),
  reset: announcingItsTarget(reset),
};

async function main(name: string | undefined): Promise<number> {
  const command = name === undefined ? undefined : COMMANDS[name];
  if (command === undefined) {
    console.error(
      `Usage: node apps/api/scripts/preview/preview.ts <${Object.keys(COMMANDS).join("|")}>`,
    );
    return 2;
  }
  loadRootEnvironmentFile();
  try {
    return await command(() => previewSettingsFrom(process.env));
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    return 1;
  }
}

process.exitCode = await main(process.argv[2]);
