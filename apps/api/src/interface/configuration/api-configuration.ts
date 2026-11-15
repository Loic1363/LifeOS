export interface ApiConfiguration {
  readonly port: number;
  readonly databaseUrl: string;
}

export const API_CONFIGURATION = Symbol("ApiConfiguration");

type Environment = Readonly<Record<string, string | undefined>>;

const HIGHEST_PORT = 65535;

function readRequired(environment: Environment, name: string): string {
  const value = environment[name]?.trim();
  if (!value) {
    throw new Error(`${name} must be set in the environment`);
  }
  return value;
}

function readPort(environment: Environment, name: string): number {
  const port = Number(readRequired(environment, name));
  if (!Number.isInteger(port) || port < 1 || port > HIGHEST_PORT) {
    throw new Error(
      `${name} must be an integer between 1 and ${String(HIGHEST_PORT)}`,
    );
  }
  return port;
}

export function loadApiConfiguration(
  environment: Environment,
): ApiConfiguration {
  return {
    port: readPort(environment, "API_PORT"),
    databaseUrl: readRequired(environment, "DATABASE_URL"),
  };
}
