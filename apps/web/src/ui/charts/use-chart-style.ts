import { useMemo } from "react";
import { useTheme } from "../theme/ThemeProvider";
import { useWording } from "../wording/WordingProvider";
import { chartStyleOf, type ChartStyle } from "./chart-geometry";

export function useChartStyle(): ChartStyle {
  const theme = useTheme();
  const wording = useWording();
  return useMemo(() => chartStyleOf(theme, wording), [theme, wording]);
}
