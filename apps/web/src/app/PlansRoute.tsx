import type { ReactElement } from "react";
import {
  Navigate,
  useLocation,
  useNavigate,
  useSearchParams,
} from "react-router";
import {
  PLAN_VIEWS,
  PlansPage,
  type PlanPanelTarget,
  type PlansView,
} from "../features/plans/PlansPage";
import {
  PLANS_PATH,
  PLAN_NEW_VALUE,
  PLAN_PARAMETER,
  PLAN_VIEW_PARAMETER,
  guidedRoutinePath,
} from "./paths";

const RECORD_ID = /^[1-9]\d{0,8}$/;
const DEFAULT_VIEW: PlansView = "plans";

export function plansViewOf(parameters: URLSearchParams): PlansView {
  const requested = parameters.get(PLAN_VIEW_PARAMETER);
  return PLAN_VIEWS.find((view) => view === requested) ?? DEFAULT_VIEW;
}

export function planPanelOf(
  parameters: URLSearchParams,
): PlanPanelTarget | null {
  const requested = parameters.get(PLAN_PARAMETER);
  if (requested === PLAN_NEW_VALUE) {
    return { kind: "new" };
  }
  return requested !== null && RECORD_ID.test(requested)
    ? { kind: "edit", planId: Number(requested) }
    : null;
}

export function plansAddress(
  view: PlansView,
  panel: PlanPanelTarget | null,
): string {
  const parameters = new URLSearchParams();
  if (view !== DEFAULT_VIEW) {
    parameters.set(PLAN_VIEW_PARAMETER, view);
  }
  if (panel !== null) {
    parameters.set(
      PLAN_PARAMETER,
      panel.kind === "new" ? PLAN_NEW_VALUE : String(panel.planId),
    );
  }
  const query = parameters.toString();
  return query === "" ? PLANS_PATH : `${PLANS_PATH}?${query}`;
}

export function PlansRoute(): ReactElement {
  const navigate = useNavigate();
  const [parameters] = useSearchParams();
  const view = plansViewOf(parameters);
  const panel = planPanelOf(parameters);
  return (
    <PlansPage
      view={view}
      panel={panel}
      viewPaths={{
        plans: plansAddress("plans", null),
        statistics: plansAddress("statistics", null),
      }}
      onView={(followed) => {
        void navigate(plansAddress(followed, null));
      }}
      onPanel={(opened) => {
        void navigate(plansAddress(view, opened));
      }}
      onStartRoutine={(routineId) => {
        void navigate(guidedRoutinePath(routineId));
      }}
    />
  );
}

export function FormerPlansRoute(): ReactElement {
  const { search } = useLocation();
  return <Navigate to={`${PLANS_PATH}${search}`} replace />;
}
