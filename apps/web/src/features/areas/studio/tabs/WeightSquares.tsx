import type { ReactElement } from "react";
import {
  SquareBar,
  StudioNote,
  useWording,
  WeightLine,
  WeightLines,
} from "../../../../ui";
import type { StudioDrinksData } from "../studio-drinks-data";
import { weightRowsOf } from "./weight-rows";

export interface WeightSquaresProps {
  data: StudioDrinksData;
  beside?: boolean;
}

export function WeightSquares({
  data,
  beside = false,
}: WeightSquaresProps): ReactElement {
  const wording = useWording();
  const { studioDrinks, studioDrinksTabs } = wording.messages;
  const { impact, lines } = studioDrinksTabs;
  const { rows, square, step, complete } = weightRowsOf(
    data.statistics,
    wording,
  );
  return (
    <WeightLines
      title={impact.title}
      note={rows.length === 0 ? undefined : lines.square(square)}
      beside={beside}
    >
      {rows.map((row) => (
        <WeightLine key={row.key} value={row.value} words={row.words}>
          {row.squares > 0 && (
            <SquareBar
              value={row.amount}
              step={step}
              squares={row.squares}
              mark={row.mark}
              reading={`${row.value} ${row.words}`}
              size={beside ? "large" : "small"}
            />
          )}
        </WeightLine>
      ))}
      {!complete && <StudioNote>{studioDrinks.impact.missing}</StudioNote>}
    </WeightLines>
  );
}
