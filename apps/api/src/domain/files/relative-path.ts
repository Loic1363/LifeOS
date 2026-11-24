import { type Validated, invalidField, valid } from "../validation/issue.js";
import { entryNameFault, isTrashFolderName } from "./entry-name.js";

export const RELATIVE_PATH_MAX_LENGTH = 4096;
export const PATH_SEPARATOR = "/";

export const LONG_PATH_MESSAGE = `must be at most ${String(RELATIVE_PATH_MAX_LENGTH)} characters`;
export const BACKSLASH_MESSAGE = "must use / between folders, never \\";
export const EMPTY_PART_MESSAGE =
  "must be relative to the root of the drive, without empty parts";
export const INSIDE_TRASH_MESSAGE = "must not be inside the trash folder";
export const OUTSIDE_ROOT_MESSAGE = "must stay inside the drive";

declare const checked: unique symbol;

export interface RelativePath {
  readonly segments: readonly string[];
  readonly [checked]: true;
}

export interface PathFlavour {
  join(...parts: string[]): string;
  relative(from: string, to: string): string;
  isAbsolute(path: string): boolean;
}

const DEFAULT_FIELD: readonly string[] = ["path"];
const PARENT_STEP = "..";

function checkedPath(segments: readonly string[]): RelativePath {
  return { segments } as RelativePath;
}

export const ROOT_PATH: RelativePath = checkedPath([]);

function segmentsFault(segments: readonly string[]): string | null {
  for (const segment of segments) {
    if (segment === "") {
      return EMPTY_PART_MESSAGE;
    }
    const fault = entryNameFault(segment);
    if (fault !== null) {
      return `“${segment}” ${fault}`;
    }
  }
  return null;
}

export function parseRelativePath(
  text: string,
  field: readonly string[] = DEFAULT_FIELD,
): Validated<RelativePath> {
  if (text === "") {
    return valid(ROOT_PATH);
  }
  if (text.length > RELATIVE_PATH_MAX_LENGTH) {
    return invalidField(field, LONG_PATH_MESSAGE);
  }
  if (text.includes("\\")) {
    return invalidField(field, BACKSLASH_MESSAGE);
  }
  const segments = text.split(PATH_SEPARATOR);
  const fault = segmentsFault(segments);
  if (fault !== null) {
    return invalidField(field, fault);
  }
  return isTrashFolderName(segments[0] ?? "")
    ? invalidField(field, INSIDE_TRASH_MESSAGE)
    : valid(checkedPath(segments));
}

export function trashPath(...segments: readonly string[]): RelativePath {
  const fault = segmentsFault(segments);
  if (fault !== null) {
    throw new Error(`A trash path was built from a refused name: ${fault}`);
  }
  return checkedPath(segments);
}

export function formatRelativePath(path: RelativePath): string {
  return path.segments.join(PATH_SEPARATOR);
}

export function isRootPath(path: RelativePath): boolean {
  return path.segments.length === 0;
}

export function childPath(parent: RelativePath, name: string): RelativePath {
  const fault = entryNameFault(name);
  if (fault !== null) {
    throw new Error(`A path was built from a refused name: ${fault}`);
  }
  return checkedPath([...parent.segments, name]);
}

export function parentOf(path: RelativePath): RelativePath {
  return checkedPath(path.segments.slice(0, -1));
}

export function nameOf(path: RelativePath): string {
  return path.segments.at(-1) ?? "";
}

export type NameCase = "ignored" | "significant";

function sameName(first: string, second: string, nameCase: NameCase): boolean {
  return nameCase === "significant"
    ? first === second
    : first.toLowerCase() === second.toLowerCase();
}

export function isSameOrInside(
  ancestor: RelativePath,
  path: RelativePath,
  nameCase: NameCase = "ignored",
): boolean {
  return (
    path.segments.length >= ancestor.segments.length &&
    ancestor.segments.every((segment, index) =>
      sameName(segment, path.segments[index] ?? "", nameCase),
    )
  );
}

export function isSamePath(
  first: RelativePath,
  second: RelativePath,
  nameCase: NameCase = "ignored",
): boolean {
  return (
    first.segments.length === second.segments.length &&
    isSameOrInside(first, second, nameCase)
  );
}

export function staysInside(
  root: string,
  candidate: string,
  flavour: PathFlavour,
): boolean {
  const offset = flavour.relative(root, candidate);
  if (offset === "") {
    return true;
  }
  const firstStep = offset.split(/[\\/]/)[0];
  return firstStep !== PARENT_STEP && !flavour.isAbsolute(offset);
}

export function locate(
  root: string,
  path: RelativePath,
  flavour: PathFlavour,
): string | null {
  const located = flavour.join(root, ...path.segments);
  return staysInside(root, located, flavour) ? located : null;
}
