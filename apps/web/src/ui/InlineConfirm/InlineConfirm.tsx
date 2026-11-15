import { useState, type ReactElement } from "react";
import { Button } from "../Button/Button";
import { LinkButton } from "../LinkButton/LinkButton";
import styles from "./InlineConfirm.module.css";

export interface InlineConfirmProps {
  action: string;
  actionLabel?: string;
  question: string;
  confirm?: string;
  onConfirm: () => void;
}

export function InlineConfirm({
  action,
  actionLabel,
  question,
  confirm = action,
  onConfirm,
}: InlineConfirmProps): ReactElement {
  const [asking, setAsking] = useState(false);
  if (!asking) {
    return (
      <LinkButton
        {...(actionLabel === undefined ? {} : { label: actionLabel })}
        onClick={() => {
          setAsking(true);
        }}
      >
        {action}
      </LinkButton>
    );
  }
  return (
    <span className={styles["confirm"]} role="group" aria-label={question}>
      <span className={styles["question"]}>{question}</span>
      <Button
        onClick={() => {
          setAsking(false);
        }}
      >
        Cancel
      </Button>
      <Button
        variant="danger"
        onClick={() => {
          setAsking(false);
          onConfirm();
        }}
      >
        {confirm}
      </Button>
    </span>
  );
}
