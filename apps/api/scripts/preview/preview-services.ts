import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import {
  type PreviewSettings,
  apiEnvironment,
  webEnvironment,
} from "./preview-environment.ts";

type Environment = Readonly<Record<string, string | undefined>>;

export type ServiceName = "api" | "web";

export interface ServiceCommand {
  readonly name: ServiceName;
  readonly directory: string;
  readonly script: string;
  readonly args: readonly string[];
  readonly environment: Readonly<Record<string, string>>;
}

interface PackageManifest {
  readonly bin?: string | Readonly<Record<string, string>>;
}

export function binaryOf(
  packageName: string,
  binaryName: string,
  fromDirectory: string,
): string {
  const resolve = createRequire(join(fromDirectory, "package.json")).resolve;
  const manifestPath = resolve(`${packageName}/package.json`);
  const manifest = JSON.parse(
    readFileSync(manifestPath, "utf8"),
  ) as PackageManifest;
  const relative =
    typeof manifest.bin === "string"
      ? manifest.bin
      : manifest.bin?.[binaryName];
  if (relative === undefined) {
    throw new Error(`${packageName} has no command named ${binaryName}`);
  }
  return join(dirname(manifestPath), relative);
}

export function serviceCommands(
  repositoryRoot: string,
  settings: PreviewSettings,
  base: Environment,
): readonly ServiceCommand[] {
  const apiDirectory = join(repositoryRoot, "apps", "api");
  const webDirectory = join(repositoryRoot, "apps", "web");
  return [
    {
      name: "api",
      directory: apiDirectory,
      script: binaryOf("@nestjs/cli", "nest", apiDirectory),
      args: ["start", "--watch", "--preserveWatchOutput"],
      environment: apiEnvironment(base, settings),
    },
    {
      name: "web",
      directory: webDirectory,
      script: binaryOf("vite", "vite", webDirectory),
      args: ["--port", String(settings.webPort), "--strictPort"],
      environment: webEnvironment(base, settings),
    },
  ];
}

export function apiHealthUrl(settings: PreviewSettings): string {
  return `http://localhost:${String(settings.apiPort)}/api/health`;
}

export function webUrl(settings: PreviewSettings): string {
  return `http://localhost:${String(settings.webPort)}`;
}
