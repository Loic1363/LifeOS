import type { ReactElement } from "react";
import { Button, StatePanel } from "../../ui";

export interface ErrorPageProps {
  details?: string;
  onReload: () => void;
}

export function ErrorPage({ details, onReload }: ErrorPageProps): ReactElement {
  return (
    <StatePanel
      title="Something went wrong"
      message="LifeOS hit an unexpected error. Reloading the page usually brings it back."
      actions={
        <Button variant="primary" onClick={onReload}>
          Reload
        </Button>
      }
      {...(details === undefined ? {} : { details })}
    />
  );
}
