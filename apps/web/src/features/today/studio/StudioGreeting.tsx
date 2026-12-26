import type {
  AlcoholFreeStretchResponse,
  CalendarDateText,
  ScoreResponse,
} from "@lifeos/contracts";
import type { ReactElement } from "react";
import { useGarminDays, useGoals, useProfile } from "../../../data";
import { GreetingIcon, useWording } from "../../../ui";
import type { AtlasDayGroup } from "../atlas/atlas-day-list";
import { garminHistoryRange } from "../garmin-kpis";
import {
  firstNameOf,
  greetingFactsOf,
  greetingSentence,
  greetingTitle,
  otherDaySentence,
  otherDayTitle,
} from "./greeting-sentence";
import styles from "./studio-today.module.css";
import { usePeriod } from "./use-today-clock";

export interface StudioGreetingProps {
  readonly shownDay: CalendarDateText | undefined;
  readonly today: CalendarDateText | undefined;
  readonly groups: readonly AtlasDayGroup[];
  readonly score: ScoreResponse | undefined;
  readonly stretch: AlcoholFreeStretchResponse | undefined;
  readonly now: () => Date;
}

export function StudioGreeting({
  shownDay,
  today,
  groups,
  score,
  stretch,
  now,
}: StudioGreetingProps): ReactElement {
  const wording = useWording();
  const period = usePeriod(now);
  const profile = useProfile();
  const goals = useGoals();
  const garminDays = useGarminDays(
    shownDay === undefined ? undefined : garminHistoryRange(shownDay),
  );
  const facts = greetingFactsOf({
    garminDay: garminDays.data?.days.find((day) => day.date === shownDay),
    groups,
    stretch,
    score,
    bedtime: goals.data?.bedtime,
    now: now(),
  });
  const onToday = shownDay === undefined || shownDay === today;
  return (
    <section
      className={styles["greeting"]}
      aria-label={wording.messages.studioToday.regions.greeting}
      data-part="greeting"
      data-period={onToday ? period : "another-day"}
    >
      {onToday && <GreetingIcon period={period} />}
      <div className={styles["greetingText"]}>
        <h2 className={styles["greetingTitle"]}>
          {onToday
            ? greetingTitle(
                period,
                firstNameOf(profile.data?.displayName),
                wording,
              )
            : otherDayTitle(shownDay, wording)}
        </h2>
        <p className={styles["greetingSentence"]}>
          {onToday
            ? greetingSentence(period, facts, wording)
            : otherDaySentence(facts, wording)}
        </p>
      </div>
    </section>
  );
}
