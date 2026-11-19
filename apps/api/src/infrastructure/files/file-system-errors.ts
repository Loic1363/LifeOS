import {
  fileNotFound,
  filesConflict,
  noSpace,
} from "../../application/files/files-error.js";

export const DRIVE_REFUSED_MESSAGE = "The drive refused this change";

const UNREACHABLE_CODES: readonly string[] = [
  "ETIMEDOUT",
  "EHOSTUNREACH",
  "EHOSTDOWN",
  "ENETUNREACH",
  "ENETDOWN",
  "ENOTCONN",
  "ECONNRESET",
  "EIO",
  "ENXIO",
  "ENODEV",
  "UNKNOWN",
];
const MISSING_CODES: readonly string[] = ["ENOENT", "ENOTDIR"];
const FULL_CODES: readonly string[] = ["ENOSPC", "EDQUOT"];
const REFUSED_CODES: readonly string[] = [
  "EACCES",
  "EPERM",
  "EBUSY",
  "EROFS",
  "ENOTEMPTY",
  "EISDIR",
];

export function codeOf(error: unknown): string {
  if (typeof error !== "object" || error === null || !("code" in error)) {
    return "";
  }
  return typeof error.code === "string" ? error.code : "";
}

export function isUnreachableCode(error: unknown): boolean {
  return UNREACHABLE_CODES.includes(codeOf(error));
}

export function isMissing(error: unknown): boolean {
  return MISSING_CODES.includes(codeOf(error));
}

export function isTaken(error: unknown): boolean {
  return codeOf(error) === "EEXIST";
}

function asError(error: unknown): Error {
  return error instanceof Error ? error : new Error(String(error));
}

export function translated(error: unknown): Error {
  if (isMissing(error)) {
    return fileNotFound();
  }
  if (FULL_CODES.includes(codeOf(error))) {
    return noSpace();
  }
  return REFUSED_CODES.includes(codeOf(error))
    ? filesConflict(DRIVE_REFUSED_MESSAGE)
    : asError(error);
}
