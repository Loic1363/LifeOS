import { STATISTICS_DEFAULT_PERIOD } from "@lifeos/contracts";
import type { ReactElement } from "react";
import { useSearchParams } from "react-router";
import { InsightsPage } from "../features/statistics/InsightsPage";
import { chosenSeriesOf, periodOf } from "../features/statistics/insights-view";
import { INSIGHTS_PERIOD_PARAMETER, INSIGHTS_SERIES_PARAMETER } from "./paths";

export function InsightsRoute(): ReactElement {
  const [parameters, setParameters] = useSearchParams();
  const change = (name: string, value: string | null): void => {
    setParameters(
      (current) => {
        const changed = new URLSearchParams(current);
        if (value === null) {
          changed.delete(name);
        } else {
          changed.set(name, value);
        }
        return changed;
      },
      { replace: true, preventScrollReset: true },
    );
  };
  return (
    <InsightsPage
      days={periodOf(parameters.get(INSIGHTS_PERIOD_PARAMETER))}
      series={chosenSeriesOf(parameters.get(INSIGHTS_SERIES_PARAMETER))}
      onDays={(days) => {
        change(
          INSIGHTS_PERIOD_PARAMETER,
          days === STATISTICS_DEFAULT_PERIOD ? null : String(days),
        );
      }}
      onSeries={(series) => {
        change(INSIGHTS_SERIES_PARAMETER, series.join(","));
      }}
    />
  );
}
