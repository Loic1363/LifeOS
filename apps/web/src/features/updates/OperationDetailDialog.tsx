import type { OperationDetail } from "@lifeos/contracts";
import type { ReactElement } from "react";
import {
  Button,
  Dialog,
  type DialogPresentation,
  StepList,
  useWording,
} from "../../ui";
import {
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
  const wording = useWording();
  const { common, updates } = wording.messages;
  const words = updates.dialogs;
  if (detail === null) {
    return (
      <Dialog
        title={words.detailsTitle}
        presentation={presentation}
        onClose={onClose}
        footer={<Button onClick={onClose}>{common.close}</Button>}
      >
        <p className={styles["note"]}>
          {failed ? words.detailsUnreadable : common.loading}
        </p>
      </Dialog>
    );
  }
  const { operation, log } = detail;
  const action = failureAction(operation, wording);
  const originalReason =
    operation.reason === null ? null : updates.originalReason(operation.reason);
  return (
    <Dialog
      title={operationTitle(operation, wording)}
      overline={updates.stateWords[operation.state]}
      presentation={presentation}
      onClose={onClose}
      footer={<Button onClick={onClose}>{common.close}</Button>}
    >
      <div className={styles["meta"]}>
        <span>{historyLine(operation, wording)}</span>
        <span>{words.took(elapsedText(operation, new Date(), wording))}</span>
      </div>
      <p className={styles["notesParagraph"]}>
        {operationSummary(operation, wording)}
      </p>
      {action !== null && <p className={styles["note"]}>{action}</p>}
      {originalReason !== null && (
        <p className={styles["note"]}>{originalReason}</p>
      )}
      {operation.backup !== null && (
        <p className={styles["note"]}>
          {words.backupBefore(operation.backup.name)}
        </p>
      )}
      {operation.restored !== null && (
        <p className={styles["note"]}>
          {words.backupRestored(operation.restored.name)}
        </p>
      )}
      <StepList
        label={updates.stepsLabel}
        steps={stepItems(operation, wording)}
      />
      {log !== null && (
        <pre className={styles["log"]} aria-label={words.logs}>
          {log}
        </pre>
      )}
    </Dialog>
  );
}
