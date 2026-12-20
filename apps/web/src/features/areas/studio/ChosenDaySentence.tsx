import type { CalendarDateText } from "@lifeos/contracts";
import type { ReactElement } from "react";
import { PillSentence, useWording } from "../../../ui";
import { useTickingClock } from "../../today/use-ticking-clock";
import { drinksSentence } from "./drinks-sentence";
import type { StudioDrinksData } from "./studio-drinks-data";

export interface ChosenDaySentenceProps {
  data: StudioDrinksData;
  chosen: CalendarDateText | undefined;
  short: boolean;
  now: () => Date;
}

export function ChosenDaySentence({
  data,
  chosen,
  short,
  now,
}: ChosenDaySentenceProps): ReactElement {
  const wording = useWording();
  const instant = useTickingClock(now);
  const { today, stretch, loading } = data;
  const ready =
    today !== undefined &&
    chosen !== undefined &&
    stretch !== undefined &&
    !loading;
  return (
    <PillSentence
      sentence={
        ready
          ? drinksSentence(
              {
                today,
                chosen,
                days: data.days,
                weeks: data.weeks,
                goals: data.goals,
                stretch,
                now: instant,
                short,
              },
              wording,
            )
          : [wording.messages.common.loading]
      }
    />
  );
}
