import {
  FILES_PASSWORD_MAX_LENGTH,
  FILES_PASSWORD_MIN_LENGTH,
  type FilesLockStatus,
  type FilesPasswordInput,
} from "@lifeos/contracts";
import type { Wording } from "../../style";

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

export function passwordDraftErrors(
  draft: PasswordDraft,
  needsCurrent: boolean,
  { messages }: Wording,
): PasswordDraftErrors {
  const words = messages.settings.files;
  return {
    ...(needsCurrent && draft.current === ""
      ? { current: words.currentMissing }
      : {}),
    ...(draft.next.length < FILES_PASSWORD_MIN_LENGTH
      ? { next: words.atLeast(FILES_PASSWORD_MIN_LENGTH) }
      : draft.next.length > FILES_PASSWORD_MAX_LENGTH
        ? { next: words.atMost(FILES_PASSWORD_MAX_LENGTH) }
        : {}),
    ...(draft.repeat === draft.next ? {} : { repeat: words.passwordsDiffer }),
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

export function driveText(
  status: FilesLockStatus,
  { messages }: Wording,
): string {
  const { driveNotSetUp, driveSetUp } = messages.settings.files;
  return status.configured ? driveSetUp : driveNotSetUp;
}

export function passwordText(
  status: FilesLockStatus,
  { messages }: Wording,
): string {
  const { passwordNotSet, passwordSet } = messages.settings.files;
  return status.passwordSet ? passwordSet : passwordNotSet;
}

export function sessionText(
  status: FilesLockStatus,
  { messages }: Wording,
): string {
  const { locked, unlocked } = messages.settings.files;
  return status.unlocked ? unlocked : locked;
}
