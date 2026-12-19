import type { CalendarDateText, RecordsResponse } from "@lifeos/contracts";
import { useId, type ReactElement, type RefObject } from "react";
import { HighlightList, useWording } from "../../../ui";
import type { AtlasFrameSpan } from "./atlas-frame";
import { atlasRecords } from "./atlas-rail";
import {
  AtlasLoggedToday,
  type AtlasLoggedTodayProps,
} from "./AtlasLoggedToday";
import { AtlasRoad } from "./AtlasRoad";
import styles from "./atlas-rail.module.css";

export interface AtlasRailProps {
  readonly railRef: RefObject<HTMLDivElement | null>;
  readonly records: RecordsResponse | undefined;
  readonly today: CalendarDateText | undefined;
  readonly span: AtlasFrameSpan;
  readonly logged: AtlasLoggedTodayProps;
  readonly shownDay: CalendarDateText | undefined;
}

export function AtlasRail({
  railRef,
  records,
  today,
  span,
  logged,
  shownDay,
}: AtlasRailProps): ReactElement {
  const wording = useWording();
  const { records: recordsLabel } = wording.messages.today.milestone;
  const headingId = useId();
  const shown = atlasRecords(records, today, span, wording);
  return (
    <div ref={railRef} className={styles["rail"]} data-span={span}>
      <AtlasLoggedToday {...logged} />
      <section className={styles["block"]} aria-labelledby={headingId}>
        <h2 id={headingId} className={styles["heading"]}>
          {recordsLabel}
        </h2>
        {shown.state === "listed" ? (
          <HighlightList
            label={recordsLabel}
            items={shown.items}
            layout="columns"
          />
        ) : (
          <p className={styles["empty"]}>{shown.message}</p>
        )}
      </section>
      <AtlasRoad date={shownDay} today={today} />
    </div>
  );
}
