import type { ReactElement } from "react";
import { Button, StatePanel, useWording } from "../../ui";

export interface ServerUnreachablePageProps {
  onRetry: () => void;
}

export function ServerUnreachablePage({
  onRetry,
}: ServerUnreachablePageProps): ReactElement {
  const { common, frame } = useWording().messages;
  return (
    <StatePanel
      title={frame.errors.unreachableTitle}
      message={frame.errors.unreachableMessage}
      actions={
        <Button variant="primary" onClick={onRetry}>
          {common.retry}
        </Button>
      }
    />
  );
}
