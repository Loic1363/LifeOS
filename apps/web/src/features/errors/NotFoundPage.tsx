import type { ReactElement } from "react";
import { Button, StatePanel, useWording } from "../../ui";

export interface NotFoundPageProps {
  onGoToToday: () => void;
}

export function NotFoundPage({ onGoToToday }: NotFoundPageProps): ReactElement {
  const words = useWording().messages.frame.errors;
  return (
    <StatePanel
      title={words.notFoundTitle}
      message={words.notFoundMessage}
      actions={
        <Button variant="primary" onClick={onGoToToday}>
          {words.goToToday}
        </Button>
      }
    />
  );
}
