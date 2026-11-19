import {
  FILES_PASSWORD_MAX_LENGTH,
  FILES_PASSWORD_MIN_LENGTH,
  type FilesLockStatus,
  type FilesPasswordInput,
} from "@lifeos/contracts";

export interface PasswordDraft {
  readonly current: string;
  readonly next: string;
  readonly repeat: string;
}

export interface PasswordDraftErrors {
  readonly current?: string;
  readonly next?: string;
  readonly repeat?: string;
}

export const EMPTY_PASSWORD_DRAFT: PasswordDraft = {
  current: "",
  next: "",
  repeat: "",
};

export const PASSWORD_LENGTH_HINT = `At least ${String(FILES_PASSWORD_MIN_LENGTH)} characters`;
export const PASSWORD_TOO_LONG = `At most ${String(FILES_PASSWORD_MAX_LENGTH)} characters`;
export const PASSWORDS_DIFFER = "The two passwords differ";
export const CURRENT_PASSWORD_MISSING = "Enter the current password";
export const WRONG_CURRENT_PASSWORD = "Wrong current password";
export const PASSWORD_SAVED =
  "Password saved. Files are now locked on every device.";

export function passwordDraftErrors(
  draft: PasswordDraft,
  needsCurrent: boolean,
): PasswordDraftErrors {
  return {
    ...(needsCurrent && draft.current === ""
      ? { current: CURRENT_PASSWORD_MISSING }
      : {}),
    ...(draft.next.length < FILES_PASSWORD_MIN_LENGTH
      ? { next: PASSWORD_LENGTH_HINT }
      : draft.next.length > FILES_PASSWORD_MAX_LENGTH
        ? { next: PASSWORD_TOO_LONG }
        : {}),
    ...(draft.repeat === draft.next ? {} : { repeat: PASSWORDS_DIFFER }),
  };
}

export function hasPasswordErrors(errors: PasswordDraftErrors): boolean {
  return Object.keys(errors).length > 0;
}

export function passwordInputOf(
  draft: PasswordDraft,
  needsCurrent: boolean,
): FilesPasswordInput {
  return {
    currentPassword: needsCurrent ? draft.current : null,
    newPassword: draft.next,
  };
}

export function driveText(status: FilesLockStatus): string {
  return status.configured
    ? "Set up on the server"
    : "Not set up: no FILES_ROOT on the server";
}

export function passwordText(status: FilesLockStatus): string {
  return status.passwordSet ? "Set" : "Not set";
}

export function sessionText(status: FilesLockStatus): string {
  return status.unlocked ? "Unlocked on this browser" : "Locked";
}
