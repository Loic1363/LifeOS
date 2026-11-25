import { parseSemanticVersion } from "@lifeos/contracts";
import { isRegistry } from "../domain/images.ts";

export const DEFAULT_PROJECT = "lifeos-production";
export const DEFAULT_PORT = 8080;
export const API_HOST = "api";

export interface UpdaterConfiguration {
  readonly dataDir: string;
  readonly project: string;
  readonly registry: string;
  readonly port: number;
  readonly secretFile: string;
  readonly apiHost: string;
  readonly apiHealthUrl: string;
  readonly updaterVersion: string;
}

type Environment = Readonly<Record<string, string | undefined>>;

function textOf(environment: Environment, name: string): string {
  return environment[name]?.trim() ?? "";
}

function required(environment: Environment, name: string): string {
  const value = textOf(environment, name);
  if (value === "") {
    throw new Error(`${name} must be set`);
  }
  return value;
}

export function readUpdaterConfiguration(
  environment: Environment,
): UpdaterConfiguration {
  const dataDir = required(environment, "LIFEOS_DATA_DIR").replace(/\/+$/, "");
  if (!dataDir.startsWith("/") || dataDir.split("/").includes("..")) {
    throw new Error(
      `LIFEOS_DATA_DIR must be an absolute path without "..", not "${dataDir}"`,
    );
  }
  const project = textOf(environment, "LIFEOS_PROJECT") || DEFAULT_PROJECT;
  if (!/^[a-z0-9][a-z0-9_-]{0,62}$/.test(project)) {
    throw new Error(
      `LIFEOS_PROJECT is not a Compose project name: "${project}"`,
    );
  }
  const registry = required(environment, "LIFEOS_REGISTRY");
  if (!isRegistry(registry)) {
    throw new Error(`LIFEOS_REGISTRY is not a registry name: "${registry}"`);
  }
  const portText = textOf(environment, "UPDATER_PORT");
  const port = portText === "" ? DEFAULT_PORT : Number(portText);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error(`UPDATER_PORT must be a port number, not "${portText}"`);
  }
  const updaterVersion = required(environment, "UPDATER_VERSION");
  if (parseSemanticVersion(updaterVersion) === null) {
    throw new Error(`UPDATER_VERSION is not a version: "${updaterVersion}"`);
  }
  const apiHost = textOf(environment, "UPDATER_API_HOST") || API_HOST;
  return {
    dataDir,
    project,
    registry,
    port,
    secretFile:
      textOf(environment, "UPDATER_SECRET_FILE") ||
      `${dataDir}/updater-secret/secret`,
    apiHost,
    apiHealthUrl: `http://${apiHost}:3000/api/health`,
    updaterVersion,
  };
}
