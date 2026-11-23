import { readdirSync } from "node:fs";

export interface MigrationPlan {
  readonly pending: readonly string[];
  readonly unknown: readonly string[];
}

export function migrationPlan(
  folders: readonly string[],
  applied: readonly string[],
): MigrationPlan {
  const done = new Set(applied);
  const known = new Set(folders);
  return {
    pending: [...folders].sort().filter((name) => !done.has(name)),
    unknown: [...applied].sort().filter((name) => !known.has(name)),
  };
}

export function migrationFoldersIn(folder: string): string[] {
  return readdirSync(folder, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();
}
