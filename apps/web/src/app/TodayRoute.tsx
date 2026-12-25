import { useEffect, useState, type ReactElement } from "react";
import { useLocation, useNavigate } from "react-router";
import { TodayPage } from "../features/today/TodayPage";
import { lastDrinkEditDay } from "./last-drink-edit";
import { asksToLogOuting } from "./log-outing";
import { PLANS_PATH, TODAY_PATH, areaPath, guidedRoutinePath } from "./paths";
import { plansAddress } from "./PlansRoute";

export function TodayRoute(): ReactElement {
  const navigate = useNavigate();
  const location = useLocation();
  const [editLastDrinkOn] = useState(() => lastDrinkEditDay(location.state));
  const [logOuting] = useState(() => asksToLogOuting(location.state));
  const carriesRequest =
    lastDrinkEditDay(location.state) !== null ||
    asksToLogOuting(location.state);

  useEffect(() => {
    if (carriesRequest) {
      void navigate(TODAY_PATH, { replace: true, state: null });
    }
  }, [carriesRequest, navigate]);

  return (
    <TodayPage
      editLastDrinkOn={editLastDrinkOn}
      logOuting={logOuting}
      onStartRoutine={(routineId) => {
        void navigate(guidedRoutinePath(routineId));
      }}
      onOpenArea={(area) => {
        void navigate(areaPath(area));
      }}
      onOpenPlans={() => {
        void navigate(PLANS_PATH);
      }}
      onPlanRoutine={() => {
        void navigate(plansAddress("plans", { kind: "new" }));
      }}
    />
  );
}
