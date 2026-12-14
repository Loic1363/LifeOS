import type { ReactElement } from "react";
import { DaySection } from "./DaySection";
import type { TodayFrameProps } from "./today-frame";
import { TodayHero } from "./TodayHero";
import { WeekRecap } from "./WeekRecap";

export function ClassicTodayFrame({
  hero,
  week,
  day,
}: TodayFrameProps): ReactElement {
  return (
    <>
      <TodayHero {...hero} />
      <WeekRecap recap={week.recap} onEditGoals={week.onEditGoals} />
      <DaySection {...day} />
    </>
  );
}
