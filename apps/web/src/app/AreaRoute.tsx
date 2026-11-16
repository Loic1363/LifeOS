import type { ReactElement } from "react";
import { useNavigate, useParams } from "react-router";
import { AreaPage } from "../features/areas/AreaPage";
import { GymRoute } from "./GymRoutes";
import { lastDrinkEditState } from "./last-drink-edit";
import { LearningRoute } from "./LearningRoute";
import { NotFoundRoute } from "./NotFoundRoute";
import { TODAY_PATH, areaNamed } from "./paths";

export function AreaRoute(): ReactElement {
  const navigate = useNavigate();
  const area = areaNamed(useParams()["area"]);
  if (area === null) {
    return <NotFoundRoute />;
  }
  if (area === "learning") {
    return <LearningRoute />;
  }
  return area === "gym" ? (
    <GymRoute />
  ) : (
    <AreaPage
      key={area}
      area={area}
      onEditLastDrink={(day) => {
        void navigate(TODAY_PATH, { state: lastDrinkEditState(day) });
      }}
    />
  );
}
