import type { ReactElement } from "react";
import { Button, LinkButton } from "../../ui";
import styles from "./learning.module.css";

export interface PanelFooterProps {
  removeLabel: string;
  question: string;
  confirming: boolean;
  busy: boolean;
  onAskRemoval: () => void;
  onCancelRemoval: () => void;
  onRemove: () => void;
  onDone: () => void;
}

export function PanelFooter({
  removeLabel,
  question,
  confirming,
  busy,
  onAskRemoval,
  onCancelRemoval,
  onRemove,
  onDone,
}: PanelFooterProps): ReactElement {
  if (confirming) {
    return (
      <>
        <span className={styles["question"]} role="alert">
          {question}
        </span>
        <span className={styles["footerActions"]}>
          <Button onClick={onCancelRemoval}>Cancel</Button>
          <Button variant="danger" disabled={busy} onClick={onRemove}>
            Remove
          </Button>
        </span>
      </>
    );
  }
  return (
    <>
      <LinkButton onClick={onAskRemoval}>{removeLabel}</LinkButton>
      <Button variant="primary" onClick={onDone}>
        Done
      </Button>
    </>
  );
}
