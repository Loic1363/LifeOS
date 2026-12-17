import type { ReactElement } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { AftermathPage } from "../features/statistics/AftermathPage";
import { AllSeriesPage } from "../features/statistics/AllSeriesPage";
import { BestDaysPage } from "../features/statistics/BestDaysPage";
import { DriversPage } from "../features/statistics/DriversPage";
import type { InsightsNavigation } from "../features/statistics/InsightsPeriodFrame";
import { InsightsPage } from "../features/statistics/InsightsPage";
import { MyChartsPage } from "../features/statistics/MyChartsPage";
import { ProgressPage } from "../features/statistics/ProgressPage";
import { askedPeriodOf } from "../features/statistics/insights-period";
import {
  INSIGHTS_MEASURE_PARAMETER,
  INSIGHTS_OUTCOMES_PARAMETER,
  INSIGHTS_PERIOD_PARAMETER,
  INSIGHTS_SERIES_PARAMETER,
  INSIGHTS_TRIGGER_PARAMETER,
  insightsTabAddress,
  insightsTabPath,
} from "../features/statistics/insights-tabs";
import { chosenSeriesOf } from "../features/statistics/insights-view";
import {
  bestDayMeasureOf,
  driversMeasureOf,
  outcomesOf,
  triggerOf,
} from "../features/statistics/reading-choices";
import {
  selectedSeriesOf,
  selectionText,
} from "../features/statistics/series-selection";

interface InsightsAddress {
  readonly navigation: InsightsNavigation;
  readonly read: (name: string) => string | null;
  readonly change: (name: string, value: string | null) => void;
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
    read: (name) => parameters.get(name),
    change,
  };
}

export function InsightsRoute(): ReactElement {
  const { navigation, read, change } = useInsightsAddress();
  return (
    <InsightsPage
      {...navigation}
      series={chosenSeriesOf(read(INSIGHTS_SERIES_PARAMETER))}
      onSeries={(chosen) => {
        change(INSIGHTS_SERIES_PARAMETER, chosen.join(","));
      }}
    />
  );
}

export function AllSeriesRoute(): ReactElement {
  const { navigation, read, change } = useInsightsAddress();
  return (
    <AllSeriesPage
      {...navigation}
      selected={selectedSeriesOf(read(INSIGHTS_SERIES_PARAMETER))}
      onSelect={(selected) => {
        change(INSIGHTS_SERIES_PARAMETER, selectionText(selected));
      }}
    />
  );
}

export function MyChartsRoute(): ReactElement {
  const { asked, onTab } = useInsightsAddress().navigation;
  return <MyChartsPage asked={asked} onTab={onTab} />;
}

export function DriversRoute(): ReactElement {
  const { navigation, read, change } = useInsightsAddress();
  return (
    <DriversPage
      asked={navigation.asked}
      onTab={navigation.onTab}
      measure={driversMeasureOf(read(INSIGHTS_MEASURE_PARAMETER))}
      onMeasure={(measure) => {
        change(INSIGHTS_MEASURE_PARAMETER, measure);
      }}
    />
  );
}

export function BestDaysRoute(): ReactElement {
  const { navigation, read, change } = useInsightsAddress();
  return (
    <BestDaysPage
      asked={navigation.asked}
      onTab={navigation.onTab}
      measure={bestDayMeasureOf(read(INSIGHTS_MEASURE_PARAMETER))}
      onMeasure={(measure) => {
        change(INSIGHTS_MEASURE_PARAMETER, measure);
      }}
    />
  );
}

export function AftermathRoute(): ReactElement {
  const { navigation, read, change } = useInsightsAddress();
  return (
    <AftermathPage
      asked={navigation.asked}
      onTab={navigation.onTab}
      trigger={triggerOf(read(INSIGHTS_TRIGGER_PARAMETER))}
      outcomes={outcomesOf(read(INSIGHTS_OUTCOMES_PARAMETER))}
      onTrigger={(trigger) => {
        change(INSIGHTS_TRIGGER_PARAMETER, trigger);
      }}
      onOutcomes={(outcomes) => {
        change(INSIGHTS_OUTCOMES_PARAMETER, outcomes.join(","));
      }}
    />
  );
}

export function ProgressRoute(): ReactElement {
  const { asked, onTab } = useInsightsAddress().navigation;
  return <ProgressPage asked={asked} onTab={onTab} />;
}
