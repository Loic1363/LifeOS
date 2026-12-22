import type { ReactElement } from "react";
import { SquareBar, useWording, WeightLine, WeightLines } from "../../../../ui";
import type { StudioDrinksData } from "../studio-drinks-data";
import { weightRowsOf } from "./weight-rows";

export interface WeightSquaresProps {
  data: StudioDrinksData;
}

export function WeightSquares({ data }: WeightSquaresProps): ReactElement {
  const wording = useWording();
  const { chips, impact } = wording.messages.studioDrinksTabs;
  const { rows, square, step, complete } = weightRowsOf(
    data.statistics,
    wording,
  );
  const line = !complete
    ? impact.missing
    : rows.length === 0
      ? undefined
      : chips.square(square);
  return (
    <WeightLines title={impact.title} note={line}>
      {rows.map((row) => (
        <WeightLine key={row.key} value={row.value} words={row.words}>
          {row.squares > 0 && (
            <SquareBar
              value={row.amount}
              step={step}
              squares={row.squares}
              mark={row.mark}
              reading={`${row.value} ${row.words}`}
              size="small"
            />
          )}
        </WeightLine>
      ))}
    </WeightLines>
  );
}
