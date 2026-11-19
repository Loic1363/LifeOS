import { useThemeMediaQueries } from "../theme/ThemeProvider";
import { useMediaQuery } from "./use-media-query";

export type WidthClass = "compact" | "split" | "wide";

export function useWidthClass(): WidthClass {
  const queries = useThemeMediaQueries();
  const belowSplit = useMediaQuery(queries.belowSplit);
  const belowWide = useMediaQuery(queries.belowWide);
  if (belowSplit) {
    return "compact";
  }
  return belowWide ? "split" : "wide";
}
