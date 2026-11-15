import type { ReactElement } from "react";
import { useNavigate } from "react-router";
import { NotFoundPage } from "../features/errors/NotFoundPage";
import { TODAY_PATH } from "./paths";

export function NotFoundRoute(): ReactElement {
  const navigate = useNavigate();
  return (
    <NotFoundPage
      onGoToToday={() => {
        void navigate(TODAY_PATH);
      }}
    />
  );
}
