import type { ReactElement } from "react";
import { useNavigate, useParams } from "react-router";
import { GuidedPage } from "../features/gym/guided/GuidedPage";
import { GymPage } from "../features/gym/GymPage";
import { recordIdOf } from "./LearningRoute";
import { NotFoundRoute } from "./NotFoundRoute";
import { areaPath, guidedRoutinePath } from "./paths";

export function GymRoute(): ReactElement {
  const navigate = useNavigate();
  return (
    <GymPage
      onStartRoutine={(routineId) => {
        void navigate(guidedRoutinePath(routineId));
      }}
    />
  );
}

export function GuidedRoute(): ReactElement {
  const routineId = recordIdOf(useParams()["routineId"]);
  const navigate = useNavigate();
  if (routineId === null) {
    return <NotFoundRoute />;
  }
  return (
    <GuidedPage
      key={routineId}
      routineId={routineId}
      onClose={() => {
        void navigate(areaPath("gym"));
      }}
    />
  );
}
