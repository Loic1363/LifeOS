import type { CalendarDateText } from "@lifeos/contracts";
import { useState, type ReactElement } from "react";
import {
  EmptySurface,
  StudioTabs,
  useWording,
  type StudioSpan,
} from "../../../../ui";
import { LoadFailure } from "../../LoadFailure";
import type { SleepAreaProps } from "../../styled-areas";
import { GoToNight } from "../GoToNight";
import { nightTitle } from "../sleep-figures";
import { DurationTab } from "./DurationTab";
import { LastNightTab } from "./LastNightTab";
import { ScheduleTab } from "./ScheduleTab";
import { sleepTabSummaryOf } from "./sleep-tab-summaries";
import {
  addressedSleepTab,
  opensAllNights,
  SLEEP_GLYPHS,
  SLEEP_TABS,
  sleepTabOf,
  type SleepTabData,
} from "./sleep-tabs";
import { SleepTabChart } from "./SleepTabChart";
import { StagesTab } from "./StagesTab";
import { useSleepTabData } from "./use-sleep-tab-data";

const NO_VALUE = "–";

export function SleepInTabs({ views }: SleepAreaProps): ReactElement {
  const wording = useWording();
  const { messages } = wording;
  const words = messages.studioSleepTabs;
  const load = useSleepTabData(wording.language);
  const [picked, setPicked] = useState<CalendarDateText | null>(null);
  const [allNights, setAllNights] = useState(() =>
    opensAllNights(views.current),
  );
  const current = sleepTabOf(views.current);
  const { today } = load;
  const chosen = picked ?? today;
  const data: SleepTabData | undefined =
    load.data === undefined || today === undefined || chosen === undefined
      ? undefined
      : { ...load.data, today, chosen };
  const first = load.data?.nights[0]?.date;

  const openTab = (span: StudioSpan): ReactElement | null => {
    if (data === undefined) {
      return load.queries.some(({ isError }) => isError) ? null : (
        <EmptySurface message={messages.common.loading} size="lg" />
      );
    }
    if (!load.recorded) {
      return <EmptySurface message={messages.studioSleep.noData} size="lg" />;
    }
    switch (current) {
      case "last-night":
        return (
          <LastNightTab
            data={data}
            allNights={allNights}
            onShowAllNights={setAllNights}
            plotsAligned={span === "wide"}
          />
        );
      case "duration":
        return <DurationTab data={data} />;
      case "stages":
        return <StagesTab data={data} />;
      case "schedule":
        return <ScheduleTab data={data} />;
    }
  };

  return (
    <StudioTabs
      title={messages.studioSleep.title}
      subtitle={
        chosen === undefined
          ? messages.common.loading
          : nightTitle(chosen, wording)
      }
      label={words.tabList}
      area="sleep"
      actions={
        load.recorded &&
        first !== undefined &&
        today !== undefined &&
        chosen !== undefined && (
          <GoToNight
            chosen={chosen}
            first={first}
            last={today}
            onChoose={setPicked}
          />
        )
      }
      tabs={SLEEP_TABS.map((key) => {
        const summary =
          data === undefined || !load.recorded
            ? undefined
            : sleepTabSummaryOf(key, data, wording);
        return {
          key,
          label: words.tabs[key],
          href: views.hrefOf(addressedSleepTab(key)),
          glyph: SLEEP_GLYPHS[key],
          value: summary?.value ?? NO_VALUE,
          unit: summary?.unit ?? "",
          accent: "coral",
          chart:
            summary === undefined ? null : (
              <SleepTabChart chart={summary.chart} />
            ),
        };
      })}
      current={current}
      onOpen={(key) => {
        views.open(addressedSleepTab(key));
      }}
    >
      {(span) => (
        <>
          <LoadFailure
            queries={load.queries}
            message={messages.studioSleep.loadFailed}
          />
          {openTab(span)}
        </>
      )}
    </StudioTabs>
  );
}
