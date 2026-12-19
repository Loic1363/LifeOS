import type { ReactElement } from "react";
import { AlertBanner, useWording } from "../../ui";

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
  const { common } = useWording().messages;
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
      action={{ label: common.retry, onClick: retry }}
    />
  );
}
