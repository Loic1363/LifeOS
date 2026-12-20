import type { CalendarDateText, GarminDay } from "@lifeos/contracts";
import { useState, type ReactElement } from "react";
import { toLocalDate } from "../../../data";
import {
  EmptySurface,
  PillSentence,
  StudioWindow,
  useWording,
  type StudioSpan,
} from "../../../ui";
import { lastDays } from "../garmin-view";
import { LoadFailure } from "../LoadFailure";
import { SLEEP_NIGHTS } from "../sleep-view";
import type { SleepAreaProps } from "../styled-areas";
import { useSleepData } from "../use-sleep-data";
import { GoToNight } from "./GoToNight";
import { nightTitle, SHORT_NIGHTS, sleepSentence } from "./sleep-figures";
import {
  addressedNightView,
  sleepLabelOf,
  sleepSections,
  sleepTabs,
  sleepViewNamed,
  stageNamed,
} from "./sleep-views";
import {
  AllNightsPage,
  AveragesPage,
  LastNightPage,
  StagePage,
} from "./SleepSubPages";
import { useSleepAverages } from "./use-averages";

const NO_NIGHTS: readonly GarminDay[] = [];

export function StudioSleep({ views }: SleepAreaProps): ReactElement {
  const wording = useWording();
  const { formats, messages } = wording;
  const words = messages.studioSleep;
  const { today, days, insights, queries } = useSleepData(wording.language);
  const { averages, averageQueries } = useSleepAverages(today);
  const [picked, setPicked] = useState<CalendarDateText | null>(null);
  const view = sleepViewNamed(views.current);
  const nights = lastDays(days ?? NO_NIGHTS, SLEEP_NIGHTS);
  const recorded = nights.some(({ sleep }) => sleep !== null);
  const first = nights[0]?.date;
  const chosen = picked ?? today;

  const subtitle = (): string => {
    if (today === undefined || chosen === undefined) {
      return messages.common.loading;
    }
    return view === "last-night"
      ? nightTitle(chosen, wording)
      : words.nightsTo(
          view === "7-nights" ? SHORT_NIGHTS : SLEEP_NIGHTS,
          formats.formatDayInFull(toLocalDate(today)),
        );
  };

  const sentenceAt =
    view === "last-night" &&
    recorded &&
    today !== undefined &&
    chosen !== undefined
      ? (): ReactElement => (
          <PillSentence
            sentence={sleepSentence(nights, chosen, today, wording)}
          />
        )
      : undefined;

  const pageAt = (span: StudioSpan): ReactElement | null => {
    if (today === undefined || chosen === undefined || days === undefined) {
      return queries.some(({ isError }) => isError) ? null : (
        <EmptySurface message={messages.common.loading} size="lg" />
      );
    }
    if (!recorded) {
      return <EmptySurface message={words.noData} size="lg" />;
    }
    const shared = { days: nights, averages, insights, today };
    const stage = stageNamed(view);
    if (stage !== null) {
      return <StagePage days={nights} today={today} stage={stage} />;
    }
    switch (view) {
      case "last-night":
        return (
          <LastNightPage
            {...shared}
            chosen={chosen}
            span={span}
            onChoose={setPicked}
          />
        );
      case "all-nights":
        return <AllNightsPage {...shared} />;
      default:
        return <AveragesPage {...shared} short={view === "7-nights"} />;
    }
  };

  return (
    <StudioWindow
      area={words.title}
      title={view === "last-night" ? words.title : sleepLabelOf(view, wording)}
      subtitle={subtitle()}
      sentence={sentenceAt}
      current={view}
      sections={sleepSections(
        recorded ? nights : NO_NIGHTS,
        averages,
        views,
        wording,
      )}
      tabs={sleepTabs(wording)}
      actions={
        view === "last-night" &&
        recorded &&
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
      onOpen={(key) => {
        views.open(addressedNightView(key));
      }}
    >
      {(span) => (
        <>
          <LoadFailure
            queries={[...queries, ...averageQueries]}
            message={words.loadFailed}
          />
          {pageAt(span)}
        </>
      )}
    </StudioWindow>
  );
}
