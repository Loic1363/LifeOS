import type { ReactElement } from "react";
import { Button, StatePanel } from "../../ui";

export interface NotFoundPageProps {
  onGoToToday: () => void;
}

export function NotFoundPage({ onGoToToday }: NotFoundPageProps): ReactElement {
  return (
    <StatePanel
      title="Page not found"
      message="There is nothing at this address in LifeOS."
      actions={
        <Button variant="primary" onClick={onGoToToday}>
          Go to Today
        </Button>
      }
    />
  );
}
