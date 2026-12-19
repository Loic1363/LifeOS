import type { Operation } from "@lifeos/contracts";
import { useEffect, useState, type ReactElement } from "react";
import {
  Button,
  Dialog,
  type DialogPresentation,
  LinkButton,
  StatusNote,
  StepList,
  useWording,
} from "../../ui";
import {
  elapsedText,
  failureAction,
  operationOverline,
  operationSummary,
  operationTitle,
  resultLine,
  stepItems,
  stepsLabel,
} from "./updates-view";
import styles from "./updates.module.css";

export interface OperationProgressProps {
  operation: Operation;
  reconnecting: boolean;
  presentation?: DialogPresentation;
  now?: Date;
  onDetails: () => void;
  onReload: () => void;
  onClose: () => void;
}

const TICK_MS = 1000;

function useTickingNow(running: boolean, fixed: Date | undefined): Date {
  const [now, setNow] = useState(() => fixed ?? new Date());
  useEffect(() => {
    if (!running || fixed !== undefined) {
      return;
    }
    const timer = setInterval(() => {
      setNow(new Date());
    }, TICK_MS);
    return () => {
      clearInterval(timer);
    };
  }, [running, fixed]);
  return fixed ?? now;
}

function resultTone(operation: Operation): "ok" | "warning" | "problem" {
  if (operation.state === "succeeded") {
    return operation.failure === null ? "ok" : "warning";
  }
  return operation.state === "failed" ? "problem" : "warning";
}

export function OperationProgress({
  operation,
  reconnecting,
  presentation = "modal",
  now,
  onDetails,
  onReload,
  onClose,
}: OperationProgressProps): ReactElement {
  const wording = useWording();
  const { common, updates } = wording.messages;
  const words = updates.dialogs;
  const running = operation.state === "running";
  const ticking = useTickingNow(running, now);
  const action = failureAction(operation, wording);
  return (
    <Dialog
      title={operationTitle(operation, wording)}
      overline={operationOverline(operation, wording)}
      presentation={presentation}
      onClose={running ? () => undefined : onClose}
      footer={
        running ? undefined : (
          <>
            <LinkButton onClick={onDetails}>{common.details}</LinkButton>
            {operation.state === "succeeded" ? (
              <Button variant="primary" onClick={onReload}>
                {words.reload}
              </Button>
            ) : (
              <Button variant="primary" onClick={onClose}>
                {common.close}
              </Button>
            )}
          </>
        )
      }
    >
      <div className={styles["progress"]}>
        <div className={styles["progressFacts"]}>
          <span className={styles["current"]}>
            {resultLine(operation, wording)}
          </span>
          <span className={styles["elapsed"]} aria-label={words.elapsed}>
            {elapsedText(operation, ticking, wording)}
          </span>
        </div>
        {running && reconnecting && (
          <StatusNote tone="progress" text={words.restarting} />
        )}
        {!running && (
          <div className={styles["result"]} data-state={resultTone(operation)}>
            <p className={styles["resultTitle"]}>
              {operation.state === "succeeded"
                ? words.done
                : words.whatHappened}
            </p>
            <p className={styles["resultText"]}>
              {operationSummary(operation, wording)}
            </p>
            {action !== null && (
              <p className={styles["resultText"]}>{action}</p>
            )}
          </div>
        )}
        <StepList
          label={stepsLabel(operation, wording)}
          steps={stepItems(operation, wording)}
        />
        {running && (
          <p className={styles["note"]}>
            {words.keepOpen(operationSummary(operation, wording))}
          </p>
        )}
      </div>
    </Dialog>
  );
}
