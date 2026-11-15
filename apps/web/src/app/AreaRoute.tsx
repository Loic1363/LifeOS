import type { ReactElement } from "react";
import { useParams } from "react-router";
import { AreaPage } from "../features/areas/AreaPage";
import { GymRoute } from "./GymRoutes";
import { LearningRoute } from "./LearningRoute";
import { NotFoundRoute } from "./NotFoundRoute";
import { areaNamed } from "./paths";

export function AreaRoute(): ReactElement {
  const area = areaNamed(useParams()["area"]);
  if (area === null) {
    return <NotFoundRoute />;
  }
  if (area === "learning") {
    return <LearningRoute />;
  }
  return area === "gym" ? <GymRoute /> : <AreaPage key={area} area={area} />;
}
