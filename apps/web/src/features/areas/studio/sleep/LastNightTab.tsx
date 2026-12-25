import { useMemo, useState, type ReactElement } from "react";
import {
  BarList,
  BoardRow,
  BoardStack,
  ComparisonDumbbells,
  DialFigure,
  ListToggle,
  NightBars,
  nightRowsHeight,
  RoundedBars,
  StudioBoard,
  StudioBlock,
  StudioSegments,
  useKeptInView,
  useWording,
} from "../../../../ui";
import {
  nightBarsOf,
  nightsAround,
  nightsSummary,
  SHORT_NIGHTS,
  STAGES,
} from "../sleep-figures";
import { placedInsight } from "../tabs/tab-insight";
import { hoursAndScoresOf, scoreWeeksOf } from "./last-night-bars";
import { scoreHeaderOf, sleepDialOf } from "./last-night-figures";
import { MARKER_PRIORITY, nightMarksOf } from "./night-marks";
import { SleepMatrix } from "./SleepCharts";
import { scoreKeyOf, sleepMatrixOf } from "./sleep-matrices";
import type { SleepTabData } from "./sleep-tabs";
import {
  COMPARE_PERIODS,
  DEFAULT_COMPARE_PERIOD,
  stageComparisonOf,
  type ComparePeriod,
} from "./stage-comparison";

const HOUR_DIGITS = 2;

const hourLabelOf = (hour: number): string =>
  String(hour).padStart(HOUR_DIGITS, "0");

export interface LastNightTabProps {
  data: SleepTabData;
  allNights: boolean;
  onShowAllNights: (all: boolean) => void;
  plotsAligned?: boolean;
}

function NightByNight({
  data,
  allNights,
  onShowAllNights,
}: LastNightTabProps): ReactElement {
  const wording = useWording();
  const words = wording.messages.studioSleep;
  const { showNights } = wording.messages.studioSleepTabs.lastNight;
  const { nights, today, chosen, averages, insights } = data;
  const toggle = useKeptInView<HTMLButtonElement>();
  const fewer = nightsAround(nights, chosen, SHORT_NIGHTS);
  const shown = allNights ? nights : fewer;
  const placed = placedInsight(insights, "sleepStages");
  const everyBar = nightBarsOf(nights, chosen, today, wording);
  const shownKeys = new Set(shown.map(({ date }) => date));
  const bars = everyBar.filter(({ key }) => shownKeys.has(key));
  const marked =
    placed.boxText === undefined
      ? undefined
      : (bars.find(({ key }) => key === placed.markedKey) ?? bars[0])?.key;
  return (
    <BoardStack>
      <NightBars
        title={words.nights.title}
        summary={nightsSummary(shown, averages.asleep, wording)}
        nights={bars.map((bar) =>
          bar.key === marked && placed.boxText !== undefined
            ? { ...bar, valueText: `${bar.valueText} · ${placed.boxText}` }
            : bar,
        )}
        words={words.nights}
        legend={{
          label: words.stages.legend,
          stages: STAGES.map((stage) => ({
            stage,
            label: words.stages[stage],
          })),
        }}
        stagesNote={words.nights.stagesNote}
        insight={placed.line}
        markedKey={placed.markedKey}
        scaleNights={everyBar}
      />
      <span>
        <ListToggle
          ref={toggle.ref}
          expanded={allNights}
          closedLabel={showNights(nights.length)}
          openLabel={showNights(SHORT_NIGHTS)}
          onToggle={() => {
            if (allNights) {
              toggle.keepThroughRise(
                nightRowsHeight(nights.length - fewer.length),
              );
            }
            onShowAllNights(!allNights);
          }}
        />
      </span>
    </BoardStack>
  );
}

function ScoreEveryNight({ data }: { data: SleepTabData }): ReactElement {
  const wording = useWording();
  const { history, nights, averages, insights, goals, dayMarks } = data;
  const placed = placedInsight(insights, "sleepScore");
  const score = scoreHeaderOf(nights, averages.score, wording);
  const words = wording.messages.studioSleepTabs.lastNight;
  const figures = useMemo(() => {
    const details = new Map<string, string>();
    if (score.best !== undefined) {
      details.set(score.best.date, words.bestNight(nights.length));
    }
    const insightText =
      placed.boxText ??
      (placed.line === undefined
        ? undefined
        : placed.line.parts.map((part) => part.text).join(""));
    const insightKey = placed.markedKey ?? history.at(-1)?.date;
    if (insightText !== undefined && insightKey !== undefined) {
      const before = details.get(insightKey);
      details.set(
        insightKey,
        before === undefined ? insightText : `${before} · ${insightText}`,
      );
    }
    const marks = nightMarksOf(
      history.map(({ date }) => date),
      dayMarks,
      wording,
    );
    const matrix = sleepMatrixOf(
      "score",
      history,
      goals.bedtime,
      details,
      wording,
      marks,
    );
    return {
      ...matrix,
      legend:
        matrix.legend === undefined
          ? undefined
          : { ...matrix.legend, entries: scoreKeyOf(wording) },
    };
  }, [
    history,
    goals.bedtime,
    dayMarks,
    nights.length,
    placed,
    score.best,
    words,
    wording,
  ]);
  return (
    <SleepMatrix
      figures={figures}
      revealed={{
        figures: score.figures,
        spoken: score.spoken,
        infoLabel: words.header.info,
        markers: MARKER_PRIORITY.map((marker) => ({
          marker,
          label: words.key.markers[marker],
        })),
      }}
    />
  );
}

function StagesCompared({ data }: { data: SleepTabData }): ReactElement {
  const wording = useWording();
  const words = wording.messages.studioSleepTabs.lastNight;
  const { history, chosen, today } = data;
  const [period, setPeriod] = useState<ComparePeriod>(DEFAULT_COMPARE_PERIOD);
  const { rows, scaleTop } = stageComparisonOf(
    history,
    chosen,
    today,
    period,
    wording,
  );
  return (
    <StudioBlock
      title={
        chosen === today ? words.stagesOfLastNight : words.stagesOfThatNight
      }
      action={
        <StudioSegments
          label={words.compare.label}
          segments={COMPARE_PERIODS.map((key) => ({
            key,
            label: words.compare.periods[key].short,
            name: words.compare.periods[key].name,
          }))}
          chosen={period}
          onChoose={setPeriod}
        />
      }
    >
      <ComparisonDumbbells
        label={words.compare.label}
        rows={rows}
        scaleTop={scaleTop}
        period={period}
      />
    </StudioBlock>
  );
}

export function LastNightTab(props: LastNightTabProps): ReactElement {
  const wording = useWording();
  const words = wording.messages.studioSleepTabs;
  const { data } = props;
  const { nights, history, chosen, today, averages, goals } = data;
  const { notEnoughDays } = wording.messages.studioWindow;
  const dial = sleepDialOf(nights, chosen, averages.score, wording);
  return (
    <StudioBoard>
      <BoardRow layout="thirds">
        <DialFigure
          key={chosen}
          title={words.lastNight.slept}
          hourLabel={hourLabelOf}
          {...dial}
        />
        <NightByNight {...props} />
        <StagesCompared data={data} />
      </BoardRow>
      <BoardRow layout="thirds" alignPlots={props.plotsAligned ?? false}>
        <ScoreEveryNight data={data} />
        <RoundedBars
          {...hoursAndScoresOf(
            nights,
            chosen,
            goals.nightlySleepMinutes,
            wording,
          )}
          replayKey={chosen}
          emptyMessage={notEnoughDays}
        />
        <BarList
          {...scoreWeeksOf(history, today, wording)}
          replayKey={chosen}
          emptyMessage={notEnoughDays}
        />
      </BoardRow>
    </StudioBoard>
  );
}
