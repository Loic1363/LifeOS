import type { CalendarDateText } from "@lifeos/contracts";
import type { ReactElement } from "react";
import { DateField } from "../../ui";
import styles from "./videos.module.css";

export const WATCHED_ON = "Watched on";

export interface WatchedOnFieldProps {
  value: CalendarDateText;
  latest: CalendarDateText | undefined;
  onChange: (day: CalendarDateText) => void;
}

export function WatchedOnField({
  value,
  latest,
  onChange,
}: WatchedOnFieldProps): ReactElement {
  return (
    <div className={styles["dated"]}>
      <span className={styles["fieldCaption"]} aria-hidden="true">
        {WATCHED_ON}
      </span>
      <DateField
        label={WATCHED_ON}
        value={value}
        {...(latest === undefined ? {} : { max: latest })}
        onChange={onChange}
      />
    </div>
  );
}
