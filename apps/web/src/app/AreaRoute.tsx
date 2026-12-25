import { useMemo, type ReactElement } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router";
import type { AreaViews } from "../features/areas/area-views";
import { AreaPage } from "../features/areas/AreaPage";
import type { AreaName } from "../style";
import { EnglishScope } from "../ui";
import { GymRoute } from "./GymRoutes";
import { lastDrinkEditState } from "./last-drink-edit";
import { LearningRoute } from "./LearningRoute";
import { logOutingState } from "./log-outing";
import { NotFoundRoute } from "./NotFoundRoute";
import {
  AREA_VIEW_PARAMETER,
  TODAY_PATH,
  areaNamed,
  areaViewPath,
} from "./paths";

type PageArea = Exclude<AreaName, "learning" | "gym">;

function useAreaViews(area: PageArea): AreaViews {
  const navigate = useNavigate();
  const [parameters] = useSearchParams();
  const current = parameters.get(AREA_VIEW_PARAMETER);
  return useMemo(
    () => ({
      current,
      hrefOf: (view) => areaViewPath(area, view),
      open: (view) => {
        void navigate(areaViewPath(area, view));
      },
    }),
    [area, current, navigate],
  );
}

function PageOfArea({ area }: { area: PageArea }): ReactElement {
  const navigate = useNavigate();
  const views = useAreaViews(area);
  return (
    <AreaPage
      area={area}
      views={views}
      onEditLastDrink={(day) => {
        void navigate(TODAY_PATH, { state: lastDrinkEditState(day) });
      }}
      onLogOuting={() => {
        void navigate(TODAY_PATH, { state: logOutingState() });
      }}
    />
  );
}

function EnglishArea({ area }: { area: AreaName | null }): ReactElement {
  if (area === null) {
    return <NotFoundRoute />;
  }
  return area === "learning" ? <LearningRoute /> : <GymRoute />;
}

export function AreaRoute(): ReactElement {
  const area = areaNamed(useParams()["area"]);
  return area === null || area === "learning" || area === "gym" ? (
    <EnglishScope>
      <EnglishArea area={area} />
    </EnglishScope>
  ) : (
    <PageOfArea key={area} area={area} />
  );
}
