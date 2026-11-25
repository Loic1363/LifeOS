import type { OperationDetail } from "@lifeos/contracts";
import type { ReactElement } from "react";
import { Button, Dialog, type DialogPresentation, StepList } from "../../ui";
import {
  STATE_WORDS,
  elapsedText,
  failureAction,
  historyLine,
  operationSummary,
  operationTitle,
  stepItems,
} from "./updates-view";
import styles from "./updates.module.css";

export interface OperationDetailDialogProps {
  detail: OperationDetail | null;
  failed: boolean;
  presentation?: DialogPresentation;
  onClose: () => void;
}

export function OperationDetailDialog({
  detail,
  failed,
  presentation = "modal",
  onClose,
}: OperationDetailDialogProps): ReactElement {
  if (detail === null) {
    return (
      <Dialog
        title="Details of the operation"
        presentation={presentation}
        onClose={onClose}
        footer={<Button onClick={onClose}>Close</Button>}
      >
        <p className={styles["note"]}>
          {failed ? "The details cannot be read right now." : "Loading…"}
        </p>
      </Dialog>
    );
  }
  const { operation, log } = detail;
  const action = failureAction(operation);
  return (
    <Dialog
      title={operationTitle(operation)}
      overline={STATE_WORDS[operation.state]}
      presentation={presentation}
      onClose={onClose}
      footer={<Button onClick={onClose}>Close</Button>}
    >
      <div className={styles["meta"]}>
        <span>{historyLine(operation)}</span>
        <span>Took {elapsedText(operation, new Date())}</span>
      </div>
      <p className={styles["notesParagraph"]}>{operationSummary(operation)}</p>
      {action !== null && <p className={styles["note"]}>{action}</p>}
      {operation.backup !== null && (
        <p className={styles["note"]}>
          Backup taken before: {operation.backup.name}
        </p>
      )}
      {operation.restored !== null && (
        <p className={styles["note"]}>
          Backup restored: {operation.restored.name}
        </p>
      )}
      <StepList label="Steps" steps={stepItems(operation)} />
      {log !== null && (
        <pre className={styles["log"]} aria-label="Logs">
          {log}
        </pre>
      )}
    </Dialog>
  );
}
