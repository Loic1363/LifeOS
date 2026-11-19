import { useThemeMediaQueries } from "../theme/ThemeProvider";
import { useMediaQuery } from "./use-media-query";

export function useNarrowViewport(): boolean {
  return useMediaQuery(useThemeMediaQueries().narrow);
}
