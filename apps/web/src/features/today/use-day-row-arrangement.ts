import { mediaQueries } from "../../style";
import { useMediaQuery, useNarrowViewport } from "../../ui";
import type { DayRowArrangement } from "./day-tiles";

export function useDayRowArrangement(): DayRowArrangement {
  const narrow = useNarrowViewport();
  const belowRow = useMediaQuery(mediaQueries.belowDayRow);
  if (narrow) {
    return "pairs";
  }
  return belowRow ? "grid" : "row";
}
