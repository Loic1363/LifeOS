import type { ReactElement } from "react";
import { DayList } from "./DayList";
import type { TodayDayProps } from "./today-frame";
import styles from "./today.module.css";
import { useWording } from "../../ui";

export function DaySection({
  list,
  agenda,
  today,
  onOpenSection,
  onOpenArea,
  onOpenPlans,
  onStartRoutine,
}: TodayDayProps): ReactElement {
  const { heading } = useWording().messages.today.list;
  return (
    <section
      className={styles["section"]}
      aria-labelledby="day-list-label"
      data-surface="plain"
    >
      <div className={styles["sectionHead"]}>
        <h2 id="day-list-label" className={styles["sectionLabel"]}>
          {heading}
        </h2>
        {agenda !== null && (
          <p className={styles["agenda"]} title={agenda}>
            {agenda}
          </p>
        )}
      </div>
      {list !== null && today !== undefined && (
        <DayList
          list={list}
          today={today}
          onOpenSection={onOpenSection}
          onOpenArea={onOpenArea}
          onOpenPlans={onOpenPlans}
          onStartRoutine={onStartRoutine}
        />
      )}
    </section>
  );
}
