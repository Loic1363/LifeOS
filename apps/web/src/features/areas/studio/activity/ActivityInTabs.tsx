import type { ReactElement } from "react";
import { toLocalDate } from "../../../../data";
import { EmptySurface, MiniBars, StudioTabs, useWording } from "../../../../ui";
import { LoadFailure } from "../../LoadFailure";
import type { GarminAreaProps } from "../../styled-areas";
import { activityTabSummaryOf } from "./activity-tab-summaries";
import {
  ACTIVITY_GLYPHS,
  ACTIVITY_TABS,
  activityTabOf,
  addressedActivityTab,
  type ActivityTab,
  type ActivityTabData,
} from "./activity-tabs";
import { RunningTab } from "./RunningTab";
import { StepsTab } from "./StepsTab";
import { useActivityTabData } from "./use-activity-tab-data";

const NO_VALUE = "–";

function OpenTab({
  tab,
  data,
}: {
  tab: ActivityTab;
  data: ActivityTabData;
}): ReactElement {
  switch (tab) {
    case "steps":
      return <StepsTab data={data} />;
    case "running":
      return <RunningTab data={data} />;
  }
}

export function ActivityInTabs({ views }: GarminAreaProps): ReactElement {
  const wording = useWording();
  const { formats, messages } = wording;
  const words = messages.studioActivityTabs;
  const load = useActivityTabData();
  const { data } = load;
  const current = activityTabOf(views.current);
  return (
    <StudioTabs
      title={words.title}
      subtitle={
        load.today === undefined
          ? messages.common.loading
          : formats.formatCapitalized(
              formats.formatFullDate(toLocalDate(load.today)),
            )
      }
      label={words.tabList}
      area="activity"
      tabs={ACTIVITY_TABS.map((key) => {
        const summary =
          data === undefined || !load.recorded
            ? undefined
            : activityTabSummaryOf(key, data, wording);
        return {
          key,
          label: words.tabs[key],
          href: views.hrefOf(addressedActivityTab(key)),
          glyph: ACTIVITY_GLYPHS[key],
          value: summary?.value ?? NO_VALUE,
          unit: summary?.unit ?? "",
          accent: "coral",
          chart:
            summary === undefined ? null : (
              <MiniBars bars={summary.bars} tone="area" floor={summary.floor} />
            ),
        };
      })}
      current={current}
      onOpen={(key) => {
        views.open(addressedActivityTab(key));
      }}
    >
      {() => (
        <>
          <LoadFailure queries={load.queries} message={words.loadFailed} />
          {data === undefined ? (
            !load.queries.some(({ isError }) => isError) && (
              <EmptySurface message={messages.common.loading} size="lg" />
            )
          ) : !load.recorded ? (
            <EmptySurface message={words.noData} size="lg" />
          ) : (
            <OpenTab tab={current} data={data} />
          )}
        </>
      )}
    </StudioTabs>
  );
}
