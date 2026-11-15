import type { ReactElement } from "react";
import { useNavigate } from "react-router";
import { TodayPage } from "../features/today/TodayPage";
import { guidedRoutinePath } from "./paths";

export function TodayRoute(): ReactElement {
  const navigate = useNavigate();
  return (
    <TodayPage
      onStartRoutine={(routineId) => {
        void navigate(guidedRoutinePath(routineId));
      }}
    />
  );
}
