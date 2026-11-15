import type { ReactElement } from "react";
import { EmptySurface } from "../../ui";
import { NO_GARMIN_DATA_YET } from "./garmin-view";

export function GarminEmptyState(): ReactElement {
  return <EmptySurface message={NO_GARMIN_DATA_YET} size="lg" />;
}
