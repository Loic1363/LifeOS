import type { CSSProperties, ReactElement } from "react";
import { AreaMarker } from "../../ui";
import styles from "./readings.module.css";
import type {
  BarView,
  ComparisonGroup,
  ComparisonView,
  GroupView,
} from "./readings-view";

const PERCENT = 100;

export interface ComparisonHeadings {
  readonly name: string;
  readonly difference: string;
  readonly first: string;
  readonly second: string;
  readonly shortFirst?: string;
  readonly shortSecond?: string;
}

export interface ComparisonTableProps {
  label: string;
  headings: ComparisonHeadings;
  groups: readonly ComparisonGroup[] | null;
  waitingRows: number;
  withBars?: boolean;
}

function share(value: number): string {
  return `${String(value * PERCENT)}%`;
}

function DifferenceBar({ bar }: { bar: BarView }): ReactElement {
  return (
    <span
      className={styles["plot"]}
      style={
        {
          "--bar-from": share(bar.from),
          "--bar-size": share(bar.size),
          "--range-from": share(bar.low),
          "--range-size": share(bar.high - bar.low),
        } as CSSProperties
      }
    >
      <span className={styles["bar"]} data-part="bar" />
      <span className={styles["range"]} />
      <span className={styles["zero"]} />
    </span>
  );
}

function GroupCell({
  heading,
  group,
}: {
  heading: string;
  group: GroupView;
}): ReactElement {
  return (
    <div role="cell" className={styles["group"]}>
      <span className={styles["cellHeading"]}>{heading}</span>
      <span className={styles["average"]}>{group.average}</span>
      <span className={styles["detail"]}>{group.days}</span>
    </div>
  );
}

function ComparisonRow({
  line,
  headings,
  withBars,
}: {
  line: ComparisonView;
  headings: ComparisonHeadings;
  withBars: boolean;
}): ReactElement {
  return (
    <div
      role="row"
      className={styles["row"]}
      data-area={line.area}
      data-clear={line.clear}
      data-verdict={line.verdict ?? undefined}
    >
      <div role="rowheader" className={styles["name"]}>
        <AreaMarker area={line.area} />
        <span className={styles["label"]}>{line.label}</span>
        {line.moment !== null && (
          <span className={styles["moment"]}>{line.moment}</span>
        )}
      </div>
      {withBars && (
        <div className={styles["bars"]} aria-hidden="true">
          {line.bar !== null && <DifferenceBar bar={line.bar} />}
        </div>
      )}
      <div role="cell" className={styles["difference"]}>
        <span className={styles["figure"]}>{line.text}</span>
        {line.verdictLabel !== null && (
          <span className={styles["verdict"]}>{line.verdictLabel}</span>
        )}
        {line.detail !== null && (
          <span className={styles["detail"]}>{line.detail}</span>
        )}
      </div>
      <GroupCell
        heading={headings.shortFirst ?? headings.first}
        group={line.first}
      />
      <GroupCell
        heading={headings.shortSecond ?? headings.second}
        group={line.second}
      />
    </div>
  );
}

export function ComparisonTable({
  label,
  headings,
  groups,
  waitingRows,
  withBars = false,
}: ComparisonTableProps): ReactElement {
  const { name, difference, first, second } = headings;
  return (
    <div
      role="table"
      aria-label={label}
      className={styles["table"]}
      data-bars={withBars}
    >
      <div role="row" className={styles["headings"]}>
        <span role="columnheader">{name}</span>
        {withBars && <span aria-hidden="true" />}
        <span role="columnheader">{difference}</span>
        <span role="columnheader">{first}</span>
        <span role="columnheader">{second}</span>
      </div>
      {groups === null
        ? Array.from({ length: waitingRows }, (_, index) => (
            <div key={index} className={styles["waitingRow"]}>
              <span className={styles["waiting"]} />
            </div>
          ))
        : groups.map((group) => (
            <div key={group.key} role="rowgroup" className={styles["rows"]}>
              {group.label !== null && (
                <div role="row" className={styles["groupRow"]}>
                  <h3 role="rowheader" className={styles["groupTitle"]}>
                    {group.area !== null && <AreaMarker area={group.area} />}
                    {group.label}
                  </h3>
                </div>
              )}
              {group.lines.map((line) => (
                <ComparisonRow
                  key={line.key}
                  line={line}
                  headings={headings}
                  withBars={withBars}
                />
              ))}
            </div>
          ))}
    </div>
  );
}
