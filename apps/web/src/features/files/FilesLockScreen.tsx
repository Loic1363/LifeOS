import type { FilesLockStatus } from "@lifeos/contracts";
import { LockKeyholeIcon } from "@solar-icons/react/linear/lock-keyhole";
import { useId, useState, type ReactElement } from "react";
import { apiErrorCodeOf, useFilesLockActions } from "../../data";
import { Button, Icon, PasswordField } from "../../ui";
import {
  SOMETHING_WENT_WRONG,
  tooManyAttemptsText,
  WRONG_PASSWORD,
} from "./files-messages";
import styles from "./files.module.css";

export interface FilesLockScreenProps {
  status: FilesLockStatus;
}

type Failure = "wrong" | "refused" | "other";

function failureOf(error: unknown): Failure {
  const code = apiErrorCodeOf(error);
  if (code === "wrong_password") {
    return "wrong";
  }
  return code === "too_many_attempts" ? "refused" : "other";
}

function errorText(
  failure: Failure | null,
  status: FilesLockStatus,
): string | undefined {
  if (failure === "refused" || status.retryAfterSeconds !== null) {
    return tooManyAttemptsText(status.retryAfterSeconds);
  }
  if (failure === "wrong") {
    return WRONG_PASSWORD;
  }
  return failure === "other" ? SOMETHING_WENT_WRONG : undefined;
}

export function FilesLockScreen({
  status,
}: FilesLockScreenProps): ReactElement {
  const { unlock } = useFilesLockActions();
  const titleId = useId();
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<Failure | null>(null);
  const error = errorText(failure, status);

  const submit = (): void => {
    if (password === "" || busy) {
      return;
    }
    setBusy(true);
    unlock(password)
      .catch((reason: unknown) => {
        setFailure(failureOf(reason));
        setPassword("");
      })
      .finally(() => {
        setBusy(false);
      });
  };

  return (
    <section className={styles["lock"]} aria-labelledby={titleId}>
      <span className={styles["lockGlyph"]} aria-hidden="true">
        <Icon glyph={LockKeyholeIcon} />
      </span>
      <h1 id={titleId} className={styles["lockTitle"]}>
        Files are locked
      </h1>
      <p className={styles["lockMessage"]}>
        Enter the Files password to open the drive.
      </p>
      <div className={styles["lockForm"]}>
        <PasswordField
          label="Files password"
          value={password}
          purpose="current"
          autoFocus
          disabled={busy}
          {...(error === undefined ? {} : { error })}
          onChange={(value) => {
            setPassword(value);
            setFailure(null);
          }}
          onEnter={submit}
        />
        <Button
          variant="primary"
          disabled={password === "" || busy}
          onClick={submit}
        >
          {busy ? "Checking…" : "Unlock"}
        </Button>
      </div>
    </section>
  );
}
