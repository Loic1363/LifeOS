import { FILES_UPLOAD_MAX_BYTES } from "@lifeos/contracts";
import { ApiError, apiErrorCodeOf } from "../../data";
import { formatBytes, formatRetryDelay } from "../../style";

export const DRIVE_UNREACHABLE = "The drive can't be reached";
export const FILES_NOT_SET_UP = "Files are not set up";
export const WRONG_PASSWORD = "Wrong password";
export const LOCAL_ONLY =
  "Set the Files password on the computer running LifeOS, or with npm run files:reset-password";
export const SOMETHING_WENT_WRONG = "Something went wrong. Try again.";
export const TOO_LARGE = `Too large: the limit is ${formatBytes(FILES_UPLOAD_MAX_BYTES)} per file`;

export function tooManyAttemptsText(retryAfterSeconds: number | null): string {
  return retryAfterSeconds === null
    ? "Too many wrong passwords. Try again later."
    : `Too many wrong passwords. Try again in ${formatRetryDelay(retryAfterSeconds)}.`;
}

export function messageOfFilesError(error: unknown): string {
  const code = apiErrorCodeOf(error);
  if (code === "conflict" && error instanceof ApiError) {
    return error.message;
  }
  if (code === "validation_failed" && error instanceof ApiError) {
    const reason = error.issues[0]?.message;
    return reason === undefined
      ? error.message
      : `That can't be done: ${reason}`;
  }
  switch (code) {
    case "too_large":
      return TOO_LARGE;
    case "no_space":
      return "The drive is full";
    case "files_unreachable":
      return DRIVE_UNREACHABLE;
    case "files_not_set_up":
      return FILES_NOT_SET_UP;
    case "files_locked":
      return "Files are locked";
    case "not_found":
      return "It is no longer there";
    default:
      return SOMETHING_WENT_WRONG;
  }
}
