import type { CalendarDateText, DaySummary } from "@lifeos/contracts";
import { CheckCircleIcon } from "@solar-icons/react/linear/check-circle";
import { CupHotIcon } from "@solar-icons/react/linear/cup-hot";
import { MinusCircleIcon } from "@solar-icons/react/linear/minus-circle";
import { WineglassIcon } from "@solar-icons/react/linear/wineglass";
import type { CSSProperties, ReactElement } from "react";
import { toLocalDate } from "../../../data";
import { Icon, useWording } from "../../../ui";
import styles from "./week-day-rows.module.css";

export interface WeekDayRowsProps {
  days: readonly DaySummary[];
  today: CalendarDateText;
  mostWater: number;
}

type DayKind = "free" | "drinks" | "not-logged";

const MOST_CUPS = 4;
const GLYPHS = {
  free: CheckCircleIcon,
  drinks: WineglassIcon,
  "not-logged": MinusCircleIcon,
} as const;

function kindOf(day: DaySummary): DayKind {
  if (!day.logged) {
    return "not-logged";
  }
  return day.alcoholicDrinks > 0 ? "drinks" : "free";
}

function DayRow({
  day,
  today,
  mostWater,
}: {
  day: DaySummary;
  today: CalendarDateText;
  mostWater: number;
}): ReactElement {
  const { formats, messages } = useWording();
  const words = messages.studioDrinks.week;
  const kind = kindOf(day);
  const tags: Readonly<Record<DayKind, string>> = {
    free: words.free,
    drinks: words.drinks(day.alcoholicDrinks),
    "not-logged": words.notLogged,
  };
  const share = mostWater <= 0 ? 0 : day.waterMl / mostWater;
  return (
    <li className={styles["row"]} data-kind={kind}>
      <span className={styles["mark"]}>
        <Icon glyph={GLYPHS[kind]} />
      </span>
      <span className={styles["name"]}>
        {day.date === today
          ? messages.formats.date.today
          : formats.formatCapitalized(
              formats.formatWeekdayInFull(toLocalDate(day.date)),
            )}
      </span>
      <span className={styles["tag"]}>{tags[kind]}</span>
      <span className={styles["water"]}>
        <span
          className={styles["meter"]}
          aria-hidden="true"
          style={{ "--share": String(share) } as CSSProperties}
        />
        {words.water(formats.formatVolume(day.waterMl))}
      </span>
      <span className={styles["cups"]} aria-hidden="true">
        {Array.from(
          { length: Math.min(MOST_CUPS, day.coffeeCups) },
          (_, index) => (
            <Icon key={index} glyph={CupHotIcon} />
          ),
        )}
      </span>
      <span className={styles["coffees"]}>{words.coffees(day.coffeeCups)}</span>
    </li>
  );
}

export function WeekDayRows({
  days,
  today,
  mostWater,
}: WeekDayRowsProps): ReactElement {
  return (
    <ul
      className={styles["rows"]}
      style={{ "--days": String(days.length) } as CSSProperties}
    >
      {days.map((day) => (
        <DayRow key={day.date} day={day} today={today} mostWater={mostWater} />
      ))}
    </ul>
  );
}
