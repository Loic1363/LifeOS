import { useMemo, type ReactElement } from "react";
import {
  BoardRow,
  BoardStack,
  CounterFigure,
  KeyFigure,
  KeyFigures,
  ListToggle,
  NightBars,
  nightRowsHeight,
  StudioBoard,
  StudioBlock,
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
import {
  nightStageFigures,
  scoreChipsOf,
  sleptFigureOf,
} from "./last-night-figures";
import { SleepColumns, SleepMatrix } from "./SleepCharts";
import { hoursPerNightChart, scorePerWeekChart } from "./sleep-columns";
import { sleepMatrixOf } from "./sleep-matrices";
import type { SleepTabData } from "./sleep-tabs";

export interface LastNightTabProps {
  data: SleepTabData;
  allNights: boolean;
  onShowAllNights: (all: boolean) => void;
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
  const { history, nights, averages, insights, goals } = data;
  const placed = placedInsight(insights, "sleepScore");
  const score = scoreChipsOf(nights, averages.score, wording);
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
    return sleepMatrixOf("score", history, goals.bedtime, details, wording);
  }, [
    history,
    goals.bedtime,
    nights.length,
    placed,
    score.best,
    words,
    wording,
  ]);
  return (
    <SleepMatrix figures={figures} chips={score.chips} lines={[score.line]} />
  );
}

export function LastNightTab(props: LastNightTabProps): ReactElement {
  const wording = useWording();
  const words = wording.messages.studioSleepTabs;
  const { data } = props;
  const { nights, history, chosen, today, averages, goals } = data;
  const slept = sleptFigureOf(nights, chosen, averages.score, wording);
  return (
    <StudioBoard>
      <BoardRow layout="thirds">
        <CounterFigure
          title={words.lastNight.slept}
          slots={slept.slots}
          chips={slept.chips}
          line={slept.line}
        />
        <NightByNight {...props} />
        <StudioBlock
          title={
            chosen === today
              ? words.lastNight.stagesOfLastNight
              : words.lastNight.stagesOfThatNight
          }
        >
          <KeyFigures>
            {nightStageFigures(nights, chosen, wording).map((figure) => (
              <KeyFigure key={figure.label} {...figure} />
            ))}
          </KeyFigures>
        </StudioBlock>
      </BoardRow>
      <BoardRow layout="thirds">
        <ScoreEveryNight data={data} />
        <SleepColumns
          chart={hoursPerNightChart(
            nights,
            chosen,
            goals.nightlySleepMinutes,
            wording,
          )}
        />
        <SleepColumns chart={scorePerWeekChart(history, today, wording)} />
      </BoardRow>
    </StudioBoard>
  );
}
