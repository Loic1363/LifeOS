import type { Operation } from "@lifeos/contracts";
import { useEffect, useState, type ReactElement } from "react";
import {
  Button,
  Dialog,
  type DialogPresentation,
  LinkButton,
  StatusNote,
  StepList,
} from "../../ui";
import {
  elapsedText,
  failureAction,
  operationSummary,
  operationTitle,
  resultLine,
  stepItems,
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
  const running = operation.state === "running";
  const ticking = useTickingNow(running, now);
  const action = failureAction(operation);
  return (
    <Dialog
      title={operationTitle(operation)}
      overline={running ? "Installation in progress" : "Installation finished"}
      presentation={presentation}
      onClose={running ? () => undefined : onClose}
      footer={
        running ? undefined : (
          <>
            <LinkButton onClick={onDetails}>Details</LinkButton>
            {operation.state === "succeeded" ? (
              <Button variant="primary" onClick={onReload}>
                Reload LifeOS
              </Button>
            ) : (
              <Button variant="primary" onClick={onClose}>
                Close
              </Button>
            )}
          </>
        )
      }
    >
      <div className={styles["progress"]}>
        <div className={styles["progressFacts"]}>
          <span className={styles["current"]}>{resultLine(operation)}</span>
          <span className={styles["elapsed"]} aria-label="Elapsed time">
            {elapsedText(operation, ticking)}
          </span>
        </div>
        {running && reconnecting && (
          <StatusNote
            tone="progress"
            text="LifeOS is restarting. This page reconnects by itself."
          />
        )}
        {!running && (
          <div className={styles["result"]} data-state={resultTone(operation)}>
            <p className={styles["resultTitle"]}>
              {operation.state === "succeeded" ? "Done" : "What happened"}
            </p>
            <p className={styles["resultText"]}>
              {operationSummary(operation)}
            </p>
            {action !== null && (
              <p className={styles["resultText"]}>{action}</p>
            )}
          </div>
        )}
        <StepList
          label="Steps of the installation"
          steps={stepItems(operation)}
        />
        {running && (
          <p className={styles["note"]}>
            {operationSummary(operation)} You can keep this page open, or come
            back to it.
          </p>
        )}
      </div>
    </Dialog>
  );
}
