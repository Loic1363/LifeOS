import type { ReactElement } from "react";
import { useParams } from "react-router";
import { AreaPage } from "../features/areas/AreaPage";
import { LearningRoute } from "./LearningRoute";
import { NotFoundRoute } from "./NotFoundRoute";
import { areaNamed } from "./paths";

export function AreaRoute(): ReactElement {
  const area = areaNamed(useParams()["area"]);
  if (area === null) {
    return <NotFoundRoute />;
  }
  return area === "learning" ? (
    <LearningRoute />
  ) : (
    <AreaPage key={area} area={area} />
  );
}
