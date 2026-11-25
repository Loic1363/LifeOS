import type { Operation, Release } from "@lifeos/contracts";
import { useState, type ReactElement } from "react";
import { Button, Dialog, type DialogPresentation, LinkButton } from "../../ui";
import { PasswordStep, errorText } from "./PasswordStep";
import { ReleaseNotes } from "./ReleaseNotes";
import { failureAction, noticeTitle, releaseDate } from "./updates-view";
import styles from "./updates.module.css";

export interface UpdateDialogProps {
  release: Release;
  installedVersion: string;
  presentation?: DialogPresentation;
  onInstall: (password: string) => Promise<void>;
  onLater: () => void;
  onSkip: () => void;
}

export function UpdateDialog({
  release,
  installedVersion,
  presentation = "modal",
  onInstall,
  onLater,
  onSkip,
}: UpdateDialogProps): ReactElement {
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const install = (password: string): void => {
    setBusy(true);
    setError(null);
    onInstall(password).catch((failure: unknown) => {
      setError(errorText(failure));
      setBusy(false);
    });
  };
  return (
    <Dialog
      title={`LifeOS ${release.version} is available`}
      overline={`Installed: ${installedVersion}`}
      presentation={presentation}
      onClose={onLater}
      footer={
        asking ? undefined : (
          <>
            <Button onClick={onSkip}>Skip this version</Button>
            <Button onClick={onLater}>Later</Button>
            <Button
              variant="primary"
              onClick={() => {
                setAsking(true);
              }}
            >
              Update now
            </Button>
          </>
        )
      }
    >
      <div className={styles["meta"]}>
        <span>Published {releaseDate(release)}</span>
        {release.title !== "" && <span>{release.title}</span>}
      </div>
      <ReleaseNotes
        notes={release.notes}
        sourceUrl={release.sourceUrl}
        scroll
      />
      {asking && (
        <PasswordStep
          label="Files password"
          confirmLabel={`Install ${release.version}`}
          hint={`LifeOS backs up the database first and goes back to ${installedVersion} by itself if ${release.version} does not start.`}
          busy={busy}
          error={error}
          onConfirm={install}
          onCancel={() => {
            setAsking(false);
            setError(null);
          }}
        />
      )}
    </Dialog>
  );
}

export interface NoticeDialogProps {
  operation: Operation;
  release: Release | null;
  presentation?: DialogPresentation;
  onDetails: () => void;
  onClose: () => void;
}

export function NoticeDialog({
  operation,
  release,
  presentation = "modal",
  onDetails,
  onClose,
}: NoticeDialogProps): ReactElement {
  const succeeded = operation.state === "succeeded";
  const action = failureAction(operation);
  return (
    <Dialog
      title={noticeTitle(operation)}
      overline={succeeded ? "Automatic update" : "Update"}
      presentation={presentation}
      onClose={onClose}
      footer={
        <>
          <LinkButton onClick={onDetails}>Details</LinkButton>
          <Button variant="primary" onClick={onClose}>
            OK
          </Button>
        </>
      }
    >
      {succeeded ? (
        release === null ? (
          <p className={styles["note"]}>
            The notes of this version cannot be read right now.
          </p>
        ) : (
          <ReleaseNotes
            notes={release.notes}
            sourceUrl={release.sourceUrl}
            scroll
          />
        )
      ) : (
        <div
          className={styles["result"]}
          data-state={operation.state === "failed" ? "problem" : "warning"}
        >
          <p className={styles["resultTitle"]}>What happened</p>
          <p className={styles["resultText"]}>
            {operation.reason ?? "The new version did not start."}
          </p>
          {action !== null && <p className={styles["resultText"]}>{action}</p>}
        </div>
      )}
    </Dialog>
  );
}
