import type { ReactElement } from "react";
import { toLocalDate } from "../../../../data";
import { EmptySurface, MiniBars, StudioTabs, useWording } from "../../../../ui";
import { LoadFailure } from "../../LoadFailure";
import type { GarminAreaProps } from "../../styled-areas";
import { BodyBatteryTab } from "./BodyBatteryTab";
import { heartTabSummaryOf } from "./heart-tab-summaries";
import {
  HEART_GLYPHS,
  HEART_TAB_NAMES,
  HEART_TABS,
  addressedHeartTab,
  heartTabOf,
  type HeartTab,
  type HeartTabData,
} from "./heart-tabs";
import { RestingTab } from "./RestingTab";
import { StressTab } from "./StressTab";
import { useHeartTabData } from "./use-heart-tab-data";

const NO_VALUE = "–";

function OpenTab({
  tab,
  data,
}: {
  tab: HeartTab;
  data: HeartTabData;
}): ReactElement {
  switch (tab) {
    case "resting":
      return <RestingTab data={data} />;
    case "stress":
      return <StressTab data={data} />;
    case "body-battery":
      return <BodyBatteryTab data={data} />;
  }
}

export function HeartInTabs({ views }: GarminAreaProps): ReactElement {
  const wording = useWording();
  const { formats, messages } = wording;
  const words = messages.studioHeartTabs;
  const load = useHeartTabData();
  const { data } = load;
  const current = heartTabOf(views.current);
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
      area="heart"
      tabs={HEART_TABS.map((key) => {
        const summary =
          data === undefined || !load.recorded
            ? undefined
            : heartTabSummaryOf(key, data, wording);
        return {
          key,
          label: words.tabs[HEART_TAB_NAMES[key]],
          href: views.hrefOf(addressedHeartTab(key)),
          glyph: HEART_GLYPHS[key],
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
        views.open(addressedHeartTab(key));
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
