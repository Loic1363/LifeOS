import type { ReactElement } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { AllSeriesPage } from "../features/statistics/AllSeriesPage";
import type { InsightsNavigation } from "../features/statistics/InsightsPeriodFrame";
import { InsightsPage } from "../features/statistics/InsightsPage";
import { MyChartsPage } from "../features/statistics/MyChartsPage";
import { askedPeriodOf } from "../features/statistics/insights-period";
import {
  INSIGHTS_PERIOD_PARAMETER,
  INSIGHTS_SERIES_PARAMETER,
  insightsTabAddress,
  insightsTabPath,
} from "../features/statistics/insights-tabs";
import { chosenSeriesOf } from "../features/statistics/insights-view";
import {
  selectedSeriesOf,
  selectionText,
} from "../features/statistics/series-selection";

interface InsightsAddress {
  readonly navigation: InsightsNavigation;
  readonly series: string | null;
  readonly changeSeries: (text: string | null) => void;
}

function useInsightsAddress(): InsightsAddress {
  const [parameters, setParameters] = useSearchParams();
  const navigate = useNavigate();
  const asked = askedPeriodOf(parameters.get(INSIGHTS_PERIOD_PARAMETER));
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
  return {
    navigation: {
      asked,
      onAsked: (chosen) => {
        change(
          INSIGHTS_PERIOD_PARAMETER,
          chosen === null ? null : String(chosen),
        );
      },
      onTab: (key) => {
        void navigate(insightsTabAddress(insightsTabPath(key), asked));
      },
    },
    series: parameters.get(INSIGHTS_SERIES_PARAMETER),
    changeSeries: (text) => {
      change(INSIGHTS_SERIES_PARAMETER, text);
    },
  };
}

export function InsightsRoute(): ReactElement {
  const { navigation, series, changeSeries } = useInsightsAddress();
  return (
    <InsightsPage
      {...navigation}
      series={chosenSeriesOf(series)}
      onSeries={(chosen) => {
        changeSeries(chosen.join(","));
      }}
    />
  );
}

export function AllSeriesRoute(): ReactElement {
  const { navigation, series, changeSeries } = useInsightsAddress();
  return (
    <AllSeriesPage
      {...navigation}
      selected={selectedSeriesOf(series)}
      onSelect={(selected) => {
        changeSeries(selectionText(selected));
      }}
    />
  );
}

export function MyChartsRoute(): ReactElement {
  const { asked, onTab } = useInsightsAddress().navigation;
  return <MyChartsPage asked={asked} onTab={onTab} />;
}
