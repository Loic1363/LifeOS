import type { ReactElement, ReactNode } from "react";
import { apiErrorCodeOf } from "../../data";
import { Button } from "../../ui";
import {
  DRIVE_UNREACHABLE,
  FILES_NOT_SET_UP,
  messageOfFilesError,
} from "./files-messages";
import styles from "./files.module.css";

export interface ProblemProps {
  title: string;
  message: string;
  action?: ReactNode;
}

export const LOADING = "Loading…";

export function Problem({
  title,
  message,
  action,
}: ProblemProps): ReactElement {
  return (
    <div className={styles["problem"]} role="alert">
      <h2 className={styles["problemTitle"]}>{title}</h2>
      <p className={styles["quietNote"]}>{message}</p>
      {action !== undefined && (
        <span className={styles["problemActions"]}>{action}</span>
      )}
    </div>
  );
}

export interface FilesProblemProps {
  error: unknown;
  pinned: boolean;
  onRetry: () => void;
  onBackToRoot: () => void;
  onUnpin: () => void;
}

export function FilesProblem({
  error,
  pinned,
  onRetry,
  onBackToRoot,
  onUnpin,
}: FilesProblemProps): ReactElement {
  const code = apiErrorCodeOf(error);
  if (code === "files_locked") {
    return <p className={styles["quietNote"]}>{LOADING}</p>;
  }
  if (code === "files_unreachable") {
    return (
      <Problem
        title={DRIVE_UNREACHABLE}
        message="The drive did not answer. Check that it is switched on and connected, then try again."
        action={<Button onClick={onRetry}>Try again</Button>}
      />
    );
  }
  if (code === "files_not_set_up") {
    return (
      <Problem
        title={FILES_NOT_SET_UP}
        message="FILES_ROOT is not set on the server."
      />
    );
  }
  if (code === "not_found") {
    return (
      <Problem
        title="This folder doesn't exist"
        message="It may have been moved, renamed or deleted."
        action={
          <>
            <Button onClick={onBackToRoot}>Back to Files</Button>
            {pinned && <Button onClick={onUnpin}>Unpin</Button>}
          </>
        }
      />
    );
  }
  return (
    <Problem
      title="Files can't be shown"
      message={messageOfFilesError(error)}
    />
  );
}
