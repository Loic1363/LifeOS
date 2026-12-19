import { useId, type ReactElement } from "react";
import {
  AreaMarker,
  SeriesRow,
  SeriesRowFrame,
  type DayCursor,
  useWording,
} from "../../ui";
import type { BoardSeries } from "./all-series-view";
import styles from "./all-series.module.css";
import { seriesGroups, type SeriesGroup } from "./series-catalogue";

export interface SeriesRowsProps {
  series: readonly BoardSeries[] | null;
  days: readonly Date[];
  cursor: DayCursor;
}

function RowsOfArea({
  group,
  series,
  days,
  cursor,
}: SeriesRowsProps & { group: SeriesGroup }): ReactElement {
  const words = useWording().messages.statistics.board;
  const titleId = useId();
  return (
    <section className={styles["rowsOfArea"]} aria-labelledby={titleId}>
      <h3 id={titleId} className={styles["areaTitle"]}>
        <AreaMarker area={group.area} />
        {group.label}
      </h3>
      {group.series.map((entry, index) => {
        const dated = index === group.series.length - 1;
        const shown = series?.find(({ key }) => key === entry.key);
        return shown === undefined ? (
          <SeriesRowFrame
            key={entry.key}
            area={entry.area}
            pattern={entry.pattern}
            label={entry.label}
            dated={dated}
            waiting
          />
        ) : (
          <SeriesRow
            key={entry.key}
            series={shown}
            range={shown.range}
            emptyMessage={words.noValueInPeriod}
            days={days}
            cursor={cursor}
            dated={dated}
          />
        );
      })}
    </section>
  );
}

export function SeriesRows({
  series,
  days,
  cursor,
}: SeriesRowsProps): ReactElement {
  const wording = useWording();
  const titleId = useId();
  return (
    <section className={styles["rows"]} aria-labelledby={titleId}>
      <h2 id={titleId} className={styles["title"]}>
        {wording.messages.statistics.board.rows}
      </h2>
      {seriesGroups(wording).map((group) => (
        <RowsOfArea
          key={group.area}
          group={group}
          series={series}
          days={days}
          cursor={cursor}
        />
      ))}
    </section>
  );
}
