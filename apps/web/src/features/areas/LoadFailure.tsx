import type { ReactElement } from "react";
import { AlertBanner } from "../../ui";

export interface RetryableQuery {
  readonly isError: boolean;
  readonly refetch: () => Promise<unknown>;
}

export interface LoadFailureProps {
  queries: readonly RetryableQuery[];
  message: string;
}

export function LoadFailure({
  queries,
  message,
}: LoadFailureProps): ReactElement | null {
  if (!queries.some((query) => query.isError)) {
    return null;
  }
  const retry = (): void => {
    for (const query of queries) {
      if (query.isError) {
        void query.refetch();
      }
    }
  };
  return (
    <AlertBanner
      message={message}
      action={{ label: "Retry", onClick: retry }}
    />
  );
}
