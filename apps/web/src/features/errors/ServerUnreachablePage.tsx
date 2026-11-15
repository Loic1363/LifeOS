import type { ReactElement } from "react";
import { Button, StatePanel } from "../../ui";

export interface ServerUnreachablePageProps {
  onRetry: () => void;
}

export function ServerUnreachablePage({
  onRetry,
}: ServerUnreachablePageProps): ReactElement {
  return (
    <StatePanel
      title="LifeOS can't reach its server"
      message="Check that the LifeOS server is running, then try again."
      actions={
        <Button variant="primary" onClick={onRetry}>
          Retry
        </Button>
      }
    />
  );
}
