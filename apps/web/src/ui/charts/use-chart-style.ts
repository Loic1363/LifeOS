import { useMemo } from "react";
import { useTheme } from "../theme/ThemeProvider";
import { chartStyleOf, type ChartStyle } from "./chart-geometry";

export function useChartStyle(): ChartStyle {
  const theme = useTheme();
  return useMemo(() => chartStyleOf(theme), [theme]);
}
