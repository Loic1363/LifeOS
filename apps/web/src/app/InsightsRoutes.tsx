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
import {
  InsightsScreen,
  type InsightsAddress,
} from "../features/statistics/styled-insights";
import { askedPeriodOf } from "../features/statistics/insights-period";
import {
  INSIGHTS_MEASURE_PARAMETER,
  INSIGHTS_OUTCOMES_PARAMETER,
  INSIGHTS_PERIOD_PARAMETER,
  INSIGHTS_SERIES_PARAMETER,
  INSIGHTS_TRIGGER_PARAMETER,
  insightsTabAddress,
  insightsTabPath,
  type InsightsTabKey,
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

interface InsightsRouteAddress {
  readonly navigation: InsightsNavigation;
  readonly read: (name: string) => string | null;
  readonly change: (name: string, value: string | null) => void;
  readonly address: InsightsAddress;
}

function useInsightsAddress(page: InsightsTabKey): InsightsRouteAddress {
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
  const navigation: InsightsNavigation = {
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
  };
  const read = (name: string): string | null => parameters.get(name);
  return {
    navigation,
    read,
    change,
    address: {
      page,
      asked,
      read,
      change,
      onAsked: navigation.onAsked,
      open: navigation.onTab,
    },
  };
}

export function InsightsRoute(): ReactElement {
  const { navigation, read, change, address } = useInsightsAddress("overview");
  return (
    <InsightsScreen
      address={address}
      classic={
        <InsightsPage
          {...navigation}
          series={chosenSeriesOf(read(INSIGHTS_SERIES_PARAMETER))}
          onSeries={(chosen) => {
            change(INSIGHTS_SERIES_PARAMETER, chosen.join(","));
          }}
        />
      }
    />
  );
}

export function AllSeriesRoute(): ReactElement {
  const { navigation, read, change, address } = useInsightsAddress("allSeries");
  return (
    <InsightsScreen
      address={address}
      classic={
        <AllSeriesPage
          {...navigation}
          selected={selectedSeriesOf(read(INSIGHTS_SERIES_PARAMETER))}
          onSelect={(selected) => {
            change(INSIGHTS_SERIES_PARAMETER, selectionText(selected));
          }}
        />
      }
    />
  );
}

export function MyChartsRoute(): ReactElement {
  const { navigation, address } = useInsightsAddress("myCharts");
  return (
    <InsightsScreen
      address={address}
      classic={
        <MyChartsPage asked={navigation.asked} onTab={navigation.onTab} />
      }
    />
  );
}

export function DriversRoute(): ReactElement {
  const { navigation, read, change, address } = useInsightsAddress("drivers");
  return (
    <InsightsScreen
      address={address}
      classic={
        <DriversPage
          asked={navigation.asked}
          onTab={navigation.onTab}
          measure={driversMeasureOf(read(INSIGHTS_MEASURE_PARAMETER))}
          onMeasure={(measure) => {
            change(INSIGHTS_MEASURE_PARAMETER, measure);
          }}
        />
      }
    />
  );
}

export function BestDaysRoute(): ReactElement {
  const { navigation, read, change, address } = useInsightsAddress("bestDays");
  return (
    <InsightsScreen
      address={address}
      classic={
        <BestDaysPage
          asked={navigation.asked}
          onTab={navigation.onTab}
          measure={bestDayMeasureOf(read(INSIGHTS_MEASURE_PARAMETER))}
          onMeasure={(measure) => {
            change(INSIGHTS_MEASURE_PARAMETER, measure);
          }}
        />
      }
    />
  );
}

export function AftermathRoute(): ReactElement {
  const { navigation, read, change, address } = useInsightsAddress("aftermath");
  return (
    <InsightsScreen
      address={address}
      classic={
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
      }
    />
  );
}

export function ProgressRoute(): ReactElement {
  const { navigation, address } = useInsightsAddress("progress");
  return (
    <InsightsScreen
      address={address}
      classic={
        <ProgressPage asked={navigation.asked} onTab={navigation.onTab} />
      }
    />
  );
}
