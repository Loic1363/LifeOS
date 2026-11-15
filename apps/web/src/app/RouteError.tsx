import type { ReactElement } from "react";
import { useRouteError } from "react-router";
import { errorDetails } from "../features/errors/error-details";
import { ErrorPage } from "../features/errors/ErrorPage";

export interface RouteErrorProps {
  showDetails?: boolean;
}

export function RouteError({
  showDetails = import.meta.env.DEV,
}: RouteErrorProps): ReactElement {
  const error = useRouteError();
  console.error(error);
  return (
    <ErrorPage
      {...(showDetails ? { details: errorDetails(error) } : {})}
      onReload={() => {
        window.location.reload();
      }}
    />
  );
}
