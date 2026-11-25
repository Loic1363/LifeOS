export const PACKAGE_FILES = [
  "package.json",
  "packages/contracts/package.json",
  "apps/api/package.json",
  "apps/web/package.json",
  "apps/updater/package.json",
  "tools/release/package.json",
] as const;

export const LOCK_FILE = "package-lock.json";

const INTERNAL_SCOPE = "@lifeos/";
const DEPENDENCY_FIELDS = [
  "dependencies",
  "devDependencies",
  "optionalDependencies",
  "peerDependencies",
] as const;

type JsonObject = Record<string, unknown>;

function isObject(value: unknown): value is JsonObject {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function withInternalDependencies(manifest: JsonObject, version: string): void {
  for (const field of DEPENDENCY_FIELDS) {
    const dependencies = manifest[field];
    if (!isObject(dependencies)) {
      continue;
    }
    for (const name of Object.keys(dependencies)) {
      if (name.startsWith(INTERNAL_SCOPE)) {
        dependencies[name] = version;
      }
    }
  }
}

export function versionedManifest(text: string, version: string): string {
  const manifest: unknown = JSON.parse(text);
  if (!isObject(manifest)) {
    throw new Error("A package.json must hold an object");
  }
  manifest["version"] = version;
  withInternalDependencies(manifest, version);
  return `${JSON.stringify(manifest, null, 2)}\n`;
}

export function versionedLock(text: string, version: string): string {
  const lock: unknown = JSON.parse(text);
  if (!isObject(lock) || !isObject(lock["packages"])) {
    throw new Error("package-lock.json has no packages");
  }
  lock["version"] = version;
  for (const [location, entry] of Object.entries(lock["packages"])) {
    if (!isObject(entry) || location.startsWith("node_modules/")) {
      continue;
    }
    const isWorkspace =
      location === "" ||
      (typeof entry["name"] === "string" &&
        entry["name"].startsWith(INTERNAL_SCOPE));
    if (isWorkspace) {
      entry["version"] = version;
      withInternalDependencies(entry, version);
    }
  }
  return `${JSON.stringify(lock, null, 2)}\n`;
}

export function versionOfManifest(text: string): string {
  const manifest: unknown = JSON.parse(text);
  if (!isObject(manifest) || typeof manifest["version"] !== "string") {
    throw new Error("The root package.json has no version");
  }
  return manifest["version"];
}
