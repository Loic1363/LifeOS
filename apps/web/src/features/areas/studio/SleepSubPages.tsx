import type { CalendarDateText, GarminDay } from "@lifeos/contracts";
import type { ReactElement } from "react";
import { studioDays } from "../../../style";
import {
  DayStrip,
  FactList,
  fillsWindowAt,
  NightBars,
  PillSentence,
  ProgressRing,
  RingBeside,
  StudioBlock,
  StudioColumns,
  StudioNote,
  StudioPanel,
  ThinColumns,
  useWording,
  type StageName,
  type StudioSpan,
} from "../../../ui";
import { lastDays } from "../garmin-view";
import type { SleepData } from "../use-sleep-data";
import {
  sleepAveragesOf,
  type PeriodAverage,
  type SleepAverages,
} from "./recent-averages";
import {
  averageFactsOf,
  averageStageFactsOf,
  HIGHEST_SCORE,
  nightBarsOf,
  nightsAround,
  nightsSummary,
  oneStageFactsOf,
  scoreChartOf,
  scoreRingOf,
  SHORT_NIGHTS,
  sleepSentence,
  sleepStripDay,
  stageChartOf,
  stageFactsOf,
  STAGES,
} from "./sleep-figures";
import { datesShown } from "./strip-days";
import { insightWithPeriod } from "./studio-insight";

export interface NightsProps {
  days: readonly GarminDay[];
  averages: SleepAverages;
  insights: SleepData["insights"];
  today: CalendarDateText;
  chosen: CalendarDateText;
}

function usePeriodOf(average: PeriodAverage | null): string | null {
  const { averagePeriod, over } = useWording().messages.studioWindow;
  return average === null ? null : averagePeriod(over.nights(average.periods));
}

function Nights({
  shown,
  averages,
  insights,
  today,
  chosen,
}: Omit<NightsProps, "days"> & {
  shown: readonly GarminDay[];
}): ReactElement {
  const wording = useWording();
  const words = wording.messages.studioSleep;
  const insight = insightWithPeriod(
    insights,
    "sleepStages",
    usePeriodOf(averages.asleep),
  );
  return (
    <NightBars
      title={words.nights.title}
      summary={nightsSummary(shown, averages.asleep, wording)}
      nights={nightBarsOf(shown, chosen, today, wording)}
      words={words.nights}
      legend={{
        label: words.stages.legend,
        stages: STAGES.map((stage) => ({
          stage,
          label: words.stages[stage],
        })),
      }}
      note={words.nights.note}
      insight={insight?.insight}
      markedKey={insight?.markedKey}
    />
  );
}

function Scores({
  days,
  averages,
  insights,
  chosen,
  size,
}: Pick<NightsProps, "days" | "averages" | "insights" | "chosen"> & {
  size: "tall" | "lg";
}): ReactElement {
  const wording = useWording();
  const { studioSleep: words, studioWindow } = wording.messages;
  const chart = scoreChartOf(days, chosen, averages.score, wording);
  const insight = insightWithPeriod(
    insights,
    "sleepScore",
    usePeriodOf(averages.score),
  );
  return (
    <ThinColumns
      title={words.scores.title(days.length)}
      summary={chart.summary}
      columns={chart.columns}
      highest={HIGHEST_SCORE}
      firstLabel={chart.firstLabel}
      lastLabel={chart.lastLabel}
      size={size}
      insight={insight?.insight}
      markedKey={insight?.markedKey}
      emptyMessage={studioWindow.notEnoughDays}
    />
  );
}

export function LastNightPage({
  days,
  averages,
  insights,
  today,
  chosen,
  span,
  onChoose,
}: NightsProps & {
  span: StudioSpan;
  onChoose: (day: CalendarDateText) => void;
}): ReactElement {
  const wording = useWording();
  const words = wording.messages.studioSleep;
  const onPhone = span === "phone";
  const night = days.find(({ date }) => date === chosen);
  const score = scoreRingOf(night, days, averages.score, wording);
  const ring = (
    <RingBeside
      title={words.ring.title}
      ring={
        <ProgressRing
          fraction={score.fraction}
          value={score.value}
          reading={score.reading}
        />
      }
    >
      <StudioNote>{score.notes.join(" ")}</StudioNote>
    </RingBeside>
  );
  return (
    <>
      <DayStrip
        label={words.strip.label}
        days={datesShown(today, chosen, studioDays.full).map((date) =>
          sleepStripDay(
            date,
            days.find((day) => day.date === date),
            wording,
          ),
        )}
        chosen={chosen}
        onChoose={onChoose}
      />
      <PillSentence sentence={sleepSentence(days, chosen, today, wording)} />
      <StudioColumns
        fill={fillsWindowAt(span)}
        main={
          <>
            {onPhone && ring}
            <Nights
              shown={nightsAround(days, chosen, SHORT_NIGHTS)}
              averages={averages}
              insights={insights}
              today={today}
              chosen={chosen}
            />
          </>
        }
        side={
          <>
            {!onPhone && ring}
            <StudioBlock
              title={
                chosen === today
                  ? words.nights.lastNight
                  : words.facts.thatNight
              }
              note={words.facts.sevenNightAverage}
              grow={1}
            >
              <FactList facts={stageFactsOf(night, days, wording)} />
            </StudioBlock>
            <StudioPanel>
              <Scores
                days={days}
                averages={averages}
                insights={insights}
                chosen={chosen}
                size="tall"
              />
            </StudioPanel>
          </>
        }
      />
    </>
  );
}

export function AllNightsPage({
  days,
  averages,
  insights,
  today,
}: Omit<NightsProps, "chosen">): ReactElement {
  const wording = useWording();
  const words = wording.messages.studioSleep;
  return (
    <StudioColumns
      main={
        <Nights
          shown={days}
          averages={averages}
          insights={insights}
          today={today}
          chosen={today}
        />
      }
      side={
        <>
          <StudioPanel>
            <Scores
              days={days}
              averages={averages}
              insights={insights}
              chosen={today}
              size="tall"
            />
          </StudioPanel>
          <StudioBlock title={words.sections.averages}>
            <FactList facts={averageFactsOf(days, averages, wording)} />
          </StudioBlock>
        </>
      }
    />
  );
}

export function StagePage({
  days,
  today,
  stage,
}: Pick<NightsProps, "days" | "today"> & {
  stage: StageName;
}): ReactElement {
  const wording = useWording();
  const { studioSleep: words, studioWindow } = wording.messages;
  const chart = stageChartOf(days, stage, today, wording);
  return (
    <StudioColumns
      main={
        <ThinColumns
          title={
            stage === "awake"
              ? words.stageChart.awake
              : words.stageChart.title(words.stages[stage])
          }
          summary={chart.summary}
          columns={chart.columns}
          firstLabel={chart.firstLabel}
          lastLabel={chart.lastLabel}
          size="lg"
          emptyMessage={studioWindow.notEnoughDays}
        />
      }
      side={
        <StudioBlock title={words.stages[stage]}>
          <FactList facts={oneStageFactsOf(days, stage, wording)} />
        </StudioBlock>
      }
    />
  );
}

export function AveragesPage({
  days,
  averages,
  insights,
  today,
  short,
}: Omit<NightsProps, "chosen"> & { short: boolean }): ReactElement {
  const wording = useWording();
  const { studioSleep: words, studioWindow } = wording.messages;
  const shown = short ? lastDays(days, SHORT_NIGHTS) : days;
  const shownAverages = short ? sleepAveragesOf(shown) : averages;
  return (
    <StudioColumns
      main={
        <Scores
          days={shown}
          averages={shownAverages}
          insights={short ? undefined : insights}
          chosen={today}
          size="lg"
        />
      }
      side={
        <>
          <StudioBlock title={words.sections.averages}>
            <FactList facts={averageFactsOf(shown, shownAverages, wording)} />
          </StudioBlock>
          <StudioBlock
            title={words.sections.stages}
            note={studioWindow.over.nights(shown.length)}
          >
            <FactList facts={averageStageFactsOf(shown, wording)} />
          </StudioBlock>
        </>
      }
    />
  );
}
