import {
  STATISTICS_DEFAULT_MEASURE,
  STATISTICS_DEFAULT_OUTCOMES,
  STATISTICS_DEFAULT_TRIGGER,
  STATISTICS_PERIODS,
} from "@lifeos/contracts";
import type { ReactElement } from "react";
import {
  useStatisticsAftermath,
  useStatisticsCharts,
  useStatisticsDrivers,
  useStatisticsInsights,
  useStatisticsProgress,
} from "../../../data";
import {
  MiniBars,
  StudioSegments,
  StudioTabs,
  useNarrowViewport,
  useWording,
  type Segment,
} from "../../../ui";
import { SINCE_START, askedPeriodOf } from "../insights-period";
import { insightsTabAddress, insightsTabPath } from "../insights-tabs";
import { sinceStart } from "../readings-view";
import type { InsightsAddress, InsightsScreenProps } from "../styled-insights";
import {
  WAITING_SUMMARY,
  aftermathSummary,
  chartsSummary,
  driversSummary,
  overviewSummary,
  progressSummary,
  type InsightsTabSummary,
} from "./insights-tab-summaries";
import { StudioInsightsPanel } from "./StudioInsightsPanel";
import {
  STUDIO_INSIGHTS_GLYPHS,
  STUDIO_INSIGHTS_TABS,
  pageOfTab,
  studioTabOf,
  type StudioInsightsTab,
} from "./studio-insights-tabs";
import { studioPeriodText } from "./studio-insights-period";

function PeriodSegments({
  address,
}: {
  address: InsightsAddress;
}): ReactElement {
  const { messages } = useWording();
  const onPhone = useNarrowViewport();
  const segments: readonly Segment<string>[] = [
    {
      key: SINCE_START,
      label: onPhone
        ? messages.studioInsights.period.sinceStartShort
        : messages.studioInsights.period.sinceStart,
      name: messages.studioInsights.period.sinceStart,
    },
    ...STATISTICS_PERIODS.map((days) => ({
      key: String(days),
      label: messages.statistics.period.short(days),
      name: messages.statistics.days(days),
    })),
  ];
  return (
    <StudioSegments
      label={messages.statistics.period.label}
      segments={segments}
      chosen={address.asked === null ? SINCE_START : String(address.asked)}
      onChoose={(chosen) => {
        address.onAsked(askedPeriodOf(chosen));
      }}
    />
  );
}

function tabOf(key: string): StudioInsightsTab | undefined {
  return STUDIO_INSIGHTS_TABS.find((tab) => tab === key);
}

export function StudioInsights({ address }: InsightsScreenProps): ReactElement {
  const wording = useWording();
  const { messages, language } = wording;
  const words = messages.studioInsights;
  const current = studioTabOf(address.page);
  const insights = useStatisticsInsights(address.asked, language);
  const drivers = useStatisticsDrivers(STATISTICS_DEFAULT_MEASURE, language);
  const aftermath = useStatisticsAftermath(
    STATISTICS_DEFAULT_TRIGGER,
    STATISTICS_DEFAULT_OUTCOMES,
    language,
  );
  const progress = useStatisticsProgress(language);
  const charts = useStatisticsCharts();

  const summaries: Readonly<Record<StudioInsightsTab, InsightsTabSummary>> = {
    overview:
      insights.data === undefined
        ? WAITING_SUMMARY
        : overviewSummary(insights.data, wording),
    drivers:
      drivers.data === undefined
        ? WAITING_SUMMARY
        : driversSummary(drivers.data, wording),
    aftermath:
      aftermath.data === undefined
        ? WAITING_SUMMARY
        : aftermathSummary(aftermath.data, wording),
    progress:
      progress.data === undefined
        ? WAITING_SUMMARY
        : progressSummary(progress.data, wording),
    myCharts:
      charts.data === undefined
        ? WAITING_SUMMARY
        : chartsSummary(charts.data.charts, wording),
  };

  const counted = {
    overview: undefined,
    drivers: drivers.data,
    aftermath: aftermath.data,
    progress: progress.data,
    myCharts: undefined,
  }[current];
  const subtitle = (): string => {
    if (current === "myCharts") {
      return messages.statistics.myCharts.line;
    }
    if (current === "overview") {
      return insights.data === undefined
        ? messages.common.loading
        : studioPeriodText(insights.data, wording);
    }
    return counted === undefined
      ? messages.common.loading
      : studioPeriodText(sinceStart(counted), wording);
  };

  return (
    <StudioTabs
      title={messages.statistics.title}
      subtitle={subtitle()}
      label={words.tabList}
      actions={
        current === "overview" ? <PeriodSegments address={address} /> : null
      }
      tabs={STUDIO_INSIGHTS_TABS.map((key) => {
        const summary = summaries[key];
        return {
          key,
          label: words.tabs[key],
          shortLabel: words.shortTabs[key],
          href: insightsTabAddress(
            insightsTabPath(pageOfTab(key)),
            address.asked,
          ),
          glyph: STUDIO_INSIGHTS_GLYPHS[key],
          value: summary.value,
          unit: summary.unit,
          accent: "neutral",
          chart:
            summary.bars.length === 0 ? null : (
              <MiniBars
                bars={summary.bars}
                keep={summary.keep}
                tone="neutral"
              />
            ),
        };
      })}
      current={current}
      onOpen={(key) => {
        const tab = tabOf(key);
        if (tab !== undefined) {
          address.open(pageOfTab(tab));
        }
      }}
    >
      {(span) => (
        <StudioInsightsPanel tab={current} address={address} span={span} />
      )}
    </StudioTabs>
  );
}
