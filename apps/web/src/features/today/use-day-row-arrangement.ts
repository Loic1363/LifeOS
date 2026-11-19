import {
  useMediaQuery,
  useNarrowViewport,
  useThemeMediaQueries,
} from "../../ui";
import type { DayRowArrangement } from "./day-tiles";

export function useDayRowArrangement(): DayRowArrangement {
  const narrow = useNarrowViewport();
  const belowRow = useMediaQuery(useThemeMediaQueries().belowDayRow);
  if (narrow) {
    return "pairs";
  }
  return belowRow ? "grid" : "row";
}
