import type { AlcoholFreeStretchResponse } from "@lifeos/contracts";
import type { ReactElement } from "react";
import { CounterFigure, SquareBar, useWording } from "../../../../ui";
import { useTickingClock } from "../../../today/use-ticking-clock";
import { counterViewOf } from "./alcohol-free-counter";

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
      chips={view.chips}
      line={view.line}
    >
      {view.bar !== null && (
        <SquareBar
          value={view.bar.days}
          step={view.bar.step}
          squares={view.bar.squares}
          mark="stretch"
          reading={view.bar.reading}
          box={view.bar.box}
        />
      )}
    </CounterFigure>
  );
}
