import type { FilesLockStatus } from "@lifeos/contracts";
import { useState, type ReactElement } from "react";
import { apiErrorCodeOf, useFilesLockActions } from "../../data";
import { Button, PasswordField } from "../../ui";
import {
  LOCAL_ONLY,
  SOMETHING_WENT_WRONG,
  tooManyAttemptsText,
} from "../files/files-messages";
import {
  EMPTY_PASSWORD_DRAFT,
  hasPasswordErrors,
  PASSWORD_LENGTH_HINT,
  PASSWORD_SAVED,
  type PasswordDraft,
  type PasswordDraftErrors,
  passwordDraftErrors,
  passwordInputOf,
  WRONG_CURRENT_PASSWORD,
} from "./files-password-draft";
import styles from "./settings.module.css";

export interface FilesPasswordFormProps {
  status: FilesLockStatus;
}

interface Refusal {
  readonly errors: PasswordDraftErrors;
  readonly message: string | null;
}

const NO_REFUSAL: Refusal = { errors: {}, message: null };

function refusalOf(error: unknown, status: FilesLockStatus): Refusal {
  switch (apiErrorCodeOf(error)) {
    case "wrong_password":
      return { errors: { current: WRONG_CURRENT_PASSWORD }, message: null };
    case "too_many_attempts":
      return {
        errors: {},
        message: tooManyAttemptsText(status.retryAfterSeconds),
      };
    case "local_only":
      return { errors: {}, message: `${LOCAL_ONLY}.` };
    case "validation_failed":
      return { errors: { next: PASSWORD_LENGTH_HINT }, message: null };
    default:
      return { errors: {}, message: SOMETHING_WENT_WRONG };
  }
}

export function FilesPasswordForm({
  status,
}: FilesPasswordFormProps): ReactElement {
  const { setPassword } = useFilesLockActions();
  const [draft, setDraft] = useState<PasswordDraft>(EMPTY_PASSWORD_DRAFT);
  const [refusal, setRefusal] = useState<Refusal>(NO_REFUSAL);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const needsCurrent = status.passwordSet;

  if (!status.passwordSet && !status.firstPasswordAllowed) {
    return <p className={styles["note"]}>{`${LOCAL_ONLY}.`}</p>;
  }

  const change = (field: keyof PasswordDraft) => (value: string) => {
    setDraft({ ...draft, [field]: value });
    setRefusal(NO_REFUSAL);
    setSaved(false);
  };

  const submit = (): void => {
    const errors = passwordDraftErrors(draft, needsCurrent);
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
        setRefusal(refusalOf(error, status));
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
          label="Current password"
          value={draft.current}
          purpose="current"
          disabled={busy}
          {...errorOf("current")}
          onChange={change("current")}
          onEnter={submit}
        />
      )}
      <PasswordField
        label="New password"
        value={draft.next}
        purpose="new"
        hint={PASSWORD_LENGTH_HINT}
        disabled={busy}
        {...errorOf("next")}
        onChange={change("next")}
        onEnter={submit}
      />
      <PasswordField
        label="New password again"
        value={draft.repeat}
        purpose="new"
        disabled={busy}
        {...errorOf("repeat")}
        onChange={change("repeat")}
        onEnter={submit}
      />
      <div className={styles["passwordActions"]}>
        <Button variant="primary" disabled={busy} onClick={submit}>
          {needsCurrent ? "Change password" : "Set password"}
        </Button>
        {refusal.message !== null && (
          <p className={styles["error"]} role="alert">
            {refusal.message}
          </p>
        )}
        {saved && (
          <p className={styles["note"]} role="status">
            {PASSWORD_SAVED}
          </p>
        )}
      </div>
    </div>
  );
}
