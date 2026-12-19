import type { ReactElement } from "react";
import { Button, StatePanel, useWording } from "../../ui";

export interface ErrorPageProps {
  details?: string;
  onReload: () => void;
}

export function ErrorPage({ details, onReload }: ErrorPageProps): ReactElement {
  const words = useWording().messages.frame.errors;
  return (
    <StatePanel
      title={words.title}
      message={words.message}
      actions={
        <Button variant="primary" onClick={onReload}>
          {words.reload}
        </Button>
      }
      {...(details === undefined ? {} : { details })}
    />
  );
}
