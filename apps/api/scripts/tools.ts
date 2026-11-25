const COMMANDS: Readonly<Record<string, string>> = {
  migrate: "./migrate-on-start.ts",
  "backup:service": "./backup-service.ts",
  "backup:now": "./backup-now.ts",
  "backup:list": "./list-backups.ts",
  "backup:restore": "./restore-backup.ts",
  "backup:verify": "./verify-backup.ts",
  "data:import": "./import-data.ts",
  "files:reset-password": "./reset-files-password.ts",
  "migration:level": "./migration-level.ts",
  "database:drop-replaced": "./drop-replaced-database.ts",
};

interface CommandModule {
  readonly run: (args: readonly string[]) => Promise<void>;
}

const [command = "", ...args] = process.argv.slice(2);
const modulePath = COMMANDS[command];

if (modulePath === undefined) {
  console.error(
    `Unknown command "${command}". Commands: ${Object.keys(COMMANDS).join(", ")}`,
  );
  process.exitCode = 1;
} else {
  const loaded = (await import(modulePath)) as Partial<CommandModule>;
  await loaded.run?.(args);
}
