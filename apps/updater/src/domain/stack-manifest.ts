import { z } from "zod";

export const DEFINITION_FOLDER_IN_IMAGE = "/lifeos-stack";
export const COMPOSE_FILE = "compose.prod.yaml";
export const MANIFEST_FILE = "stack.json";
export const VERSION_FILE = "version.env";

const serviceNameSchema = z.string().regex(/^[a-z][a-z0-9-]{0,40}$/);

export const stackManifestSchema = z.strictObject({
  updaterService: serviceNameSchema,
  toolsService: serviceNameSchema,
  healthChecked: z.array(serviceNameSchema).min(1),
  completes: z.array(serviceNameSchema),
  stoppedForRestore: z.array(serviceNameSchema).min(1),
});

export type StackManifest = z.infer<typeof stackManifestSchema>;

export const MANIFEST_OF_VERSIONS_WITHOUT_ONE: StackManifest = {
  updaterService: "updater",
  toolsService: "tools",
  healthChecked: ["api", "proxy"],
  completes: ["migrate"],
  stoppedForRestore: ["proxy", "api", "backup", "migrate"],
};

export function servicesMissingFrom(
  manifest: StackManifest,
  defined: ReadonlySet<string>,
): string[] {
  return [
    manifest.updaterService,
    ...manifest.healthChecked,
    ...manifest.completes,
    ...manifest.stoppedForRestore,
  ].filter((name) => !defined.has(name));
}

export function isServiceName(text: string): boolean {
  return serviceNameSchema.safeParse(text).success;
}

export function versionFileText(version: string): string {
  return `LIFEOS_VERSION=${version}\n`;
}

export function versionOfVersionFile(text: string): string | null {
  const match = /^LIFEOS_VERSION=(\S+)\s*$/m.exec(text);
  return match?.[1] ?? null;
}
