import { ApiError, apiErrorCodeOf } from "../../data";
import { messageOfFilesError } from "./files-messages";

export const NOT_A_FOLDER_REASON = "is not a folder";

const SEPARATORS = /[\\/]+/;

export function pathOfEntry(typed: string): string {
  return typed
    .split(SEPARATORS)
    .map((segment) => segment.trim())
    .filter((segment) => segment !== "")
    .join("/");
}

export function namesAFile(error: unknown): boolean {
  return (
    apiErrorCodeOf(error) === "validation_failed" &&
    error instanceof ApiError &&
    error.issues.some((issue) => issue.message === NOT_A_FOLDER_REASON)
  );
}

export function pathRefusalText(path: string, error: unknown): string {
  const code = apiErrorCodeOf(error);
  if (code === "not_found") {
    return `No folder at “${path}”`;
  }
  if (code === "validation_failed" && error instanceof ApiError) {
    const reason = error.issues[0]?.message;
    return reason === undefined
      ? "That path can't be used"
      : `That path can't be used: ${reason}`;
  }
  return messageOfFilesError(error);
}
