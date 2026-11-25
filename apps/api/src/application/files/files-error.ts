export type FilesRefusal =
  | "locked"
  | "wrong_password"
  | "too_many_attempts"
  | "local_only"
  | "not_set_up"
  | "unreachable"
  | "too_large"
  | "no_space"
  | "not_found"
  | "conflict"
  | "password_not_set";

export const FILES_LOCKED_MESSAGE = "Files are locked";
export const WRONG_PASSWORD_MESSAGE = "The password is not correct";
export const LOCAL_ONLY_MESSAGE =
  "Set the Files password on the computer running LifeOS, or with npm run files:reset-password";
export const FILES_NOT_SET_UP_MESSAGE = "Files are not set up";
export const FILES_UNREACHABLE_MESSAGE = "The drive can't be reached";
export const NO_SPACE_MESSAGE = "The drive does not have enough free space";
export const FILE_NOT_FOUND_MESSAGE = "The file or folder does not exist";
export const NO_PASSWORD_MESSAGE = "No Files password is set";
export const PASSWORD_NOT_SET_MESSAGE =
  "Set the Files password first: updates and their settings are protected by it";

export class FilesError extends Error {
  readonly refusal: FilesRefusal;
  readonly retryAfterSeconds: number | null;

  constructor(
    refusal: FilesRefusal,
    message: string,
    retryAfterSeconds: number | null = null,
  ) {
    super(message);
    this.name = "FilesError";
    this.refusal = refusal;
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

export function isFilesError(error: unknown): error is FilesError {
  return error instanceof FilesError;
}

export function filesLocked(): FilesError {
  return new FilesError("locked", FILES_LOCKED_MESSAGE);
}

export function wrongPassword(): FilesError {
  return new FilesError("wrong_password", WRONG_PASSWORD_MESSAGE);
}

export function tooManyAttempts(retryAfterSeconds: number): FilesError {
  return new FilesError(
    "too_many_attempts",
    `Too many wrong passwords. Try again in ${String(retryAfterSeconds)} seconds`,
    retryAfterSeconds,
  );
}

export function localOnly(): FilesError {
  return new FilesError("local_only", LOCAL_ONLY_MESSAGE);
}

export function filesNotSetUp(): FilesError {
  return new FilesError("not_set_up", FILES_NOT_SET_UP_MESSAGE);
}

export function filesUnreachable(): FilesError {
  return new FilesError("unreachable", FILES_UNREACHABLE_MESSAGE);
}

export function tooLarge(message: string): FilesError {
  return new FilesError("too_large", message);
}

export function noSpace(): FilesError {
  return new FilesError("no_space", NO_SPACE_MESSAGE);
}

export function fileNotFound(): FilesError {
  return new FilesError("not_found", FILE_NOT_FOUND_MESSAGE);
}

export function filesConflict(message: string): FilesError {
  return new FilesError("conflict", message);
}

export function passwordNotSet(): FilesError {
  return new FilesError("password_not_set", PASSWORD_NOT_SET_MESSAGE);
}
