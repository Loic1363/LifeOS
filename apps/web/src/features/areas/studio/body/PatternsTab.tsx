import { useMemo, type ReactElement } from "react";
import {
  BoardRow,
  CounterFigure,
  DayMatrix,
  KeyFigure,
  KeyFigures,
  StudioBoard,
  ZeroBars,
  useWording,
} from "../../../../ui";
import type { BodyTabData } from "./body-tabs";
import {
  morningFigureOf,
  morningPairsOf,
  patternCountsOf,
  patternFiguresOf,
  weekdayBarsOf,
  weekdayDifferencesOf,
  weighInMatrixOf,
} from "./patterns-view";

export function PatternsTab({ data }: { data: BodyTabData }): ReactElement {
  const wording = useWording();
  const words = wording.messages.studioBodyTabs;
  const pairs = useMemo(() => morningPairsOf(data), [data]);
  const differences = useMemo(() => weekdayDifferencesOf(data), [data]);
  const matrix = useMemo(() => weighInMatrixOf(data, wording), [data, wording]);
  const morning = morningFigureOf(pairs, wording);
  const bars = weekdayBarsOf(differences, wording);
  return (
    <StudioBoard>
      <BoardRow layout="thirds">
        <CounterFigure
          title={words.patterns.afterDrinks}
          slots={[
            {
              value: morning.value,
              unit: morning.enough ? words.tabUnits.kg : "",
            },
          ]}
          info={{
            label: words.patterns.afterInfo,
            text: words.patterns.afterText,
          }}
          line={morning.line}
        />
        <ZeroBars
          title={words.patterns.weekdays}
          summary={words.patterns.weekdaysSummary(
            bars.filter((bar) => bar.value !== null).length,
          )}
          bars={bars}
          replayKey={data.today}
          emptyMessage={words.patterns.noWeekdays}
          empty={bars.every((bar) => bar.value === null)}
          info={{
            label: words.patterns.weekdaysInfo,
            text: words.patterns.weekdaysText,
          }}
        />
        <KeyFigures rising>
          {patternFiguresOf(data, differences, wording).map((figure) => (
            <KeyFigure key={figure.label} {...figure} />
          ))}
        </KeyFigures>
      </BoardRow>
      <BoardRow layout="wide-first" alignPlots packed>
        <DayMatrix
          {...matrix}
          inTabs
          revealed={{
            figures: [],
            spoken: [],
            infoLabel: words.patterns.matrix.infoLabel,
            note: words.patterns.matrix.note,
          }}
          emptyMessage={words.patterns.matrix.noDays}
        />
        <KeyFigures rising>
          {patternCountsOf(data, pairs, wording).map((figure) => (
            <KeyFigure key={figure.label} {...figure} />
          ))}
        </KeyFigures>
      </BoardRow>
    </StudioBoard>
  );
}
