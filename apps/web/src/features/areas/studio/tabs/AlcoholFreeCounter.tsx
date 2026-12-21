import type { AlcoholFreeStretchResponse } from "@lifeos/contracts";
import type { ReactElement } from "react";
import {
  CounterFigure,
  SquareBar,
  StudioNote,
  useWording,
} from "../../../../ui";
import { useTickingClock } from "../../../today/use-ticking-clock";
import { counterViewOf } from "./alcohol-free-counter";
import { TabLegend } from "./TabLegend";

export interface AlcoholFreeCounterProps {
  stretch: AlcoholFreeStretchResponse | undefined;
  now: () => Date;
}

export function AlcoholFreeCounter({
  stretch,
  now,
}: AlcoholFreeCounterProps): ReactElement {
  const wording = useWording();
  const view = counterViewOf(stretch, useTickingClock(now), wording);
  return (
    <CounterFigure
      title={wording.messages.studioDrinksTabs.counter.title}
      slots={view.slots}
      small={view.small}
      timer={view.reading}
    >
      {view.bar !== null && (
        <SquareBar
          value={view.bar.days}
          step={view.bar.step}
          squares={view.bar.squares}
          mark="stretch"
          reading={view.bar.reading}
        />
      )}
      {view.sentence !== "" && <StudioNote>{view.sentence}</StudioNote>}
      <TabLegend view="alcohol" />
    </CounterFigure>
  );
}
