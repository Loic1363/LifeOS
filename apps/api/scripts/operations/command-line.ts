import { loadRootEnvironmentFile } from "../../src/interface/configuration/root-environment-file.ts";
import {
  type OperationsEnvironment,
  REPOSITORY_ROOT,
  readOperationsEnvironment,
} from "./operations-environment.ts";
import { type PostgresClient, postgresClientFor } from "./postgres-client.ts";

export interface OperationsContext {
  readonly environment: OperationsEnvironment;
  readonly client: PostgresClient;
}

export interface ParsedArguments {
  readonly positional: readonly string[];
  readonly flags: ReadonlySet<string>;
  readonly values: ReadonlyMap<string, string>;
}

export function parseArguments(
  args: readonly string[],
  knownFlags: readonly string[],
  knownValueOptions: readonly string[] = [],
): ParsedArguments {
  const positional: string[] = [];
  const flags = new Set<string>();
  const values = new Map<string, string>();
  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index] ?? "";
    if (!arg.startsWith("--")) {
      positional.push(arg);
    } else if (knownFlags.includes(arg)) {
      flags.add(arg);
    } else if (knownValueOptions.includes(arg)) {
      const value = args[index + 1];
      if (value === undefined || value.startsWith("--")) {
        throw new Error(`The option ${arg} needs a value`);
      }
      if (values.has(arg)) {
        throw new Error(`The option ${arg} is given twice`);
      }
      values.set(arg, value);
      index += 1;
    } else {
      throw new Error(`Unknown option ${arg}`);
    }
  }
  return { positional, flags, values };
}

export interface CommandOutput {
  readonly say: (message: string) => void;
  readonly result: (value: unknown) => void;
}

export function commandOutput(json: boolean): CommandOutput {
  return json
    ? {
        say: (message) => {
          console.error(message);
        },
        result: (value) => {
          console.log(JSON.stringify(value));
        },
      }
    : {
        say: (message) => {
          console.log(message);
        },
        result: () => undefined,
      };
}

export function operationsContext(): OperationsContext {
  loadRootEnvironmentFile();
  const environment = readOperationsEnvironment(process.env);
  return {
    environment,
    client: postgresClientFor(
      environment.client,
      environment.databaseUrl,
      REPOSITORY_ROOT,
    ),
  };
}

export async function runCommand(command: () => Promise<void>): Promise<void> {
  try {
    await command();
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  }
}

const MEGABYTE = 1024 * 1024;

export function sizeText(bytes: number): string {
  return bytes < MEGABYTE
    ? `${String(Math.max(1, Math.round(bytes / 1024)))} kB`
    : `${(bytes / MEGABYTE).toFixed(1)} MB`;
}

export function localTimeText(instant: Date, timeZone: string): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  })
    .format(instant)
    .replace(",", "");
}
