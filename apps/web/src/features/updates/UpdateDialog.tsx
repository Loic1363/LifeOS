import type { Operation, Release } from "@lifeos/contracts";
import { useState, type ReactElement } from "react";
import {
  Button,
  Dialog,
  type DialogPresentation,
  LinkButton,
  useWording,
} from "../../ui";
import { PasswordStep, errorText } from "./PasswordStep";
import { ReleaseNotes } from "./ReleaseNotes";
import {
  failureAction,
  noticeTitle,
  reasonText,
  releaseDate,
} from "./updates-view";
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
  const wording = useWording();
  const {
    dialogs: words,
    filesPassword,
    install: installText,
  } = wording.messages.updates;
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const install = (password: string): void => {
    setBusy(true);
    setError(null);
    onInstall(password).catch((failure: unknown) => {
      setError(errorText(failure, wording));
      setBusy(false);
    });
  };
  return (
    <Dialog
      title={words.available(release.version)}
      overline={words.installedOverline(installedVersion)}
      presentation={presentation}
      onClose={onLater}
      footer={
        asking ? undefined : (
          <>
            <Button onClick={onSkip}>{words.skip}</Button>
            <Button onClick={onLater}>{words.later}</Button>
            <Button
              variant="primary"
              onClick={() => {
                setAsking(true);
              }}
            >
              {words.updateNow}
            </Button>
          </>
        )
      }
    >
      <div className={styles["meta"]}>
        <span>{words.published(releaseDate(release, wording))}</span>
        {release.title !== "" && <span>{release.title}</span>}
      </div>
      <ReleaseNotes
        notes={release.notes}
        sourceUrl={release.sourceUrl}
        scroll
      />
      {asking && (
        <PasswordStep
          label={filesPassword}
          confirmLabel={installText(release.version)}
          hint={words.installHint(installedVersion, release.version)}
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
  const wording = useWording();
  const words = wording.messages.updates.dialogs;
  const succeeded = operation.state === "succeeded";
  const action = failureAction(operation, wording);
  return (
    <Dialog
      title={noticeTitle(operation, wording)}
      overline={succeeded ? words.automaticUpdate : words.update}
      presentation={presentation}
      onClose={onClose}
      footer={
        <>
          <LinkButton onClick={onDetails}>
            {wording.messages.common.details}
          </LinkButton>
          <Button variant="primary" onClick={onClose}>
            {words.ok}
          </Button>
        </>
      }
    >
      {succeeded ? (
        release === null ? (
          <p className={styles["note"]}>{words.notesUnreadable}</p>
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
          <p className={styles["resultTitle"]}>{words.whatHappened}</p>
          <p className={styles["resultText"]}>
            {operation.reason === null
              ? words.didNotStart
              : reasonText(operation, wording)}
          </p>
          {action !== null && <p className={styles["resultText"]}>{action}</p>}
        </div>
      )}
    </Dialog>
  );
}
