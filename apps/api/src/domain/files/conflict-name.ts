import { ENTRY_NAME_MAX_LENGTH } from "./entry-name.js";

export const CONFLICT_ATTEMPTS_MAX = 1000;

const NUMBERED_STEM = /^(.*) \((\d{1,6})\)$/;

interface NameParts {
  readonly stem: string;
  readonly extension: string;
}

function partsOf(name: string, folder: boolean): NameParts {
  const lastDot = folder ? -1 : name.lastIndexOf(".");
  return lastDot <= 0
    ? { stem: name, extension: "" }
    : { stem: name.slice(0, lastDot), extension: name.slice(lastDot) };
}

export function numberedName(
  name: string,
  attempt: number,
  folder: boolean,
): string {
  if (attempt <= 1) {
    return name;
  }
  const { stem, extension } = partsOf(name, folder);
  const numbered = NUMBERED_STEM.exec(stem);
  const base = numbered?.[1] ?? stem;
  const first = numbered === null ? 1 : Number(numbered[2]);
  const suffix = ` (${String(first + attempt - 1)})${extension}`;
  return `${base.slice(0, ENTRY_NAME_MAX_LENGTH - suffix.length)}${suffix}`;
}
