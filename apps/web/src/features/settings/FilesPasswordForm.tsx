import {
  FILES_PASSWORD_MIN_LENGTH,
  type FilesLockStatus,
} from "@lifeos/contracts";
import { useState, type ReactElement } from "react";
import { apiErrorCodeOf, useFilesLockActions } from "../../data";
import { Button, PasswordField, useWording } from "../../ui";
import {
  EMPTY_PASSWORD_DRAFT,
  hasPasswordErrors,
  type PasswordDraft,
  type PasswordDraftErrors,
  passwordDraftErrors,
  passwordInputOf,
} from "./files-password-draft";
import styles from "./settings.module.css";
import type { Wording } from "../../style";

export interface FilesPasswordFormProps {
  status: FilesLockStatus;
}

interface Refusal {
  readonly errors: PasswordDraftErrors;
  readonly message: string | null;
}

const NO_REFUSAL: Refusal = { errors: {}, message: null };

function refusalOf(
  error: unknown,
  status: FilesLockStatus,
  { messages, formats }: Wording,
): Refusal {
  const words = messages.settings.files;
  switch (apiErrorCodeOf(error)) {
    case "wrong_password":
      return { errors: { current: words.wrongCurrent }, message: null };
    case "too_many_attempts":
      return {
        errors: {},
        message:
          status.retryAfterSeconds === null
            ? words.tooManyAttempts
            : words.tooManyAttemptsFor(
                formats.formatRetryDelay(status.retryAfterSeconds),
              ),
      };
    case "local_only":
      return { errors: {}, message: words.localOnly };
    case "validation_failed":
      return {
        errors: { next: words.atLeast(FILES_PASSWORD_MIN_LENGTH) },
        message: null,
      };
    default:
      return { errors: {}, message: words.somethingWentWrong };
  }
}

export function FilesPasswordForm({
  status,
}: FilesPasswordFormProps): ReactElement {
  const wording = useWording();
  const words = wording.messages.settings.files;
  const { setPassword } = useFilesLockActions();
  const [draft, setDraft] = useState<PasswordDraft>(EMPTY_PASSWORD_DRAFT);
  const [refusal, setRefusal] = useState<Refusal>(NO_REFUSAL);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const needsCurrent = status.passwordSet;

  if (!status.passwordSet && !status.firstPasswordAllowed) {
    return <p className={styles["note"]}>{words.localOnly}</p>;
  }

  const change = (field: keyof PasswordDraft) => (value: string) => {
    setDraft({ ...draft, [field]: value });
    setRefusal(NO_REFUSAL);
    setSaved(false);
  };

  const submit = (): void => {
    const errors = passwordDraftErrors(draft, needsCurrent, wording);
    if (hasPasswordErrors(errors)) {
      setRefusal({ errors, message: null });
      return;
    }
    setBusy(true);
    setPassword(passwordInputOf(draft, needsCurrent))
      .then(() => {
        setDraft(EMPTY_PASSWORD_DRAFT);
        setRefusal(NO_REFUSAL);
        setSaved(true);
      })
      .catch((error: unknown) => {
        setRefusal(refusalOf(error, status, wording));
      })
      .finally(() => {
        setBusy(false);
      });
  };

  const errorOf = (field: keyof PasswordDraft): { error?: string } => {
    const error = refusal.errors[field];
    return error === undefined ? {} : { error };
  };

  return (
    <div className={styles["passwordForm"]}>
      {needsCurrent && (
        <PasswordField
          label={words.currentPassword}
          value={draft.current}
          purpose="current"
          disabled={busy}
          {...errorOf("current")}
          onChange={change("current")}
          onEnter={submit}
        />
      )}
      <PasswordField
        label={words.newPassword}
        value={draft.next}
        purpose="new"
        hint={words.atLeast(FILES_PASSWORD_MIN_LENGTH)}
        disabled={busy}
        {...errorOf("next")}
        onChange={change("next")}
        onEnter={submit}
      />
      <PasswordField
        label={words.newPasswordAgain}
        value={draft.repeat}
        purpose="new"
        disabled={busy}
        {...errorOf("repeat")}
        onChange={change("repeat")}
        onEnter={submit}
      />
      <div className={styles["passwordActions"]}>
        <Button variant="primary" disabled={busy} onClick={submit}>
          {needsCurrent ? words.changePassword : words.setPassword}
        </Button>
        {refusal.message !== null && (
          <p className={styles["error"]} role="alert">
            {refusal.message}
          </p>
        )}
        {saved && (
          <p className={styles["note"]} role="status">
            {words.passwordSaved}
          </p>
        )}
      </div>
    </div>
  );
}
