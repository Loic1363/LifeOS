import type { StatisticsChart } from "@lifeos/contracts";
import { AltArrowDownIcon } from "@solar-icons/react/linear/alt-arrow-down";
import { AltArrowUpIcon } from "@solar-icons/react/linear/alt-arrow-up";
import { PenIcon } from "@solar-icons/react/linear/pen";
import { TrashBinMinimalisticIcon } from "@solar-icons/react/linear/trash-bin-minimalistic";
import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ReactElement,
} from "react";
import {
  Button,
  ChartSwatch,
  Icon,
  IconButton,
  SeriesChart,
  type BoardSpan,
  useWording,
} from "../../ui";
import {
  myChartView,
  seriesLooks,
  type ChartAnswer,
  type MyChartView,
} from "./my-charts-view";
import styles from "./my-charts.module.css";
import { seriesLabel } from "./series-catalogue";

export interface ChartMove {
  readonly id: number;
  readonly by: -1 | 1;
}

export interface MyChartProps {
  chart: StatisticsChart;
  answer: ChartAnswer | undefined;
  span: BoardSpan;
  first: boolean;
  last: boolean;
  moved: ChartMove | null;
  onMove: (by: -1 | 1) => void;
  onEdit: () => void;
  onDelete: () => void;
}

type ActionsProps = Pick<
  MyChartProps,
  "first" | "last" | "moved" | "onMove" | "onEdit" | "onDelete"
> & { title: string; id: number };

function DeleteQuestion({
  title,
  onCancel,
  onDelete,
}: {
  title: string;
  onCancel: () => void;
  onDelete: () => void;
}): ReactElement {
  const { common, statistics } = useWording().messages;
  const words = statistics.myCharts;
  const group = useRef<HTMLDivElement>(null);
  const question = words.deleteQuestion(title);
  useEffect(() => {
    group.current?.querySelector("button")?.focus();
  }, []);
  return (
    <div
      ref={group}
      className={styles["question"]}
      role="group"
      aria-label={question}
      onKeyDown={({ key }) => {
        if (key === "Escape") {
          onCancel();
        }
      }}
    >
      <span className={styles["questionText"]}>{question}</span>
      <Button onClick={onCancel}>{common.cancel}</Button>
      <Button variant="danger" onClick={onDelete}>
        {words.confirmDelete}
      </Button>
    </div>
  );
}

function ChartActions({
  id,
  title,
  first,
  last,
  moved,
  onMove,
  onEdit,
  onDelete,
}: ActionsProps): ReactElement {
  const words = useWording().messages.statistics.myCharts;
  const [asking, setAsking] = useState(false);
  const returnsToDelete = useRef(false);
  const buttons = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (moved?.id !== id) {
      return;
    }
    const [up, down] = buttons.current?.querySelectorAll("button") ?? [];
    const pressed = moved.by < 0 ? up : down;
    (pressed?.disabled === true
      ? moved.by < 0
        ? down
        : up
      : pressed
    )?.focus();
  }, [moved, id]);

  useEffect(() => {
    if (!asking && returnsToDelete.current) {
      returnsToDelete.current = false;
      [...(buttons.current?.querySelectorAll("button") ?? [])].at(-1)?.focus();
    }
  }, [asking]);

  if (asking) {
    return (
      <DeleteQuestion
        title={title}
        onCancel={() => {
          returnsToDelete.current = true;
          setAsking(false);
        }}
        onDelete={() => {
          setAsking(false);
          onDelete();
        }}
      />
    );
  }
  return (
    <div
      ref={buttons}
      className={styles["actions"]}
      role="group"
      aria-label={words.actionsOf(title)}
    >
      <IconButton
        icon={<Icon glyph={AltArrowUpIcon} />}
        label={words.moveUp(title)}
        disabled={first}
        onClick={() => {
          onMove(-1);
        }}
      />
      <IconButton
        icon={<Icon glyph={AltArrowDownIcon} />}
        label={words.moveDown(title)}
        disabled={last}
        onClick={() => {
          onMove(1);
        }}
      />
      <IconButton
        icon={<Icon glyph={PenIcon} />}
        label={words.edit(title)}
        onClick={onEdit}
      />
      <IconButton
        icon={<Icon glyph={TrashBinMinimalisticIcon} />}
        label={words.delete(title)}
        onClick={() => {
          setAsking(true);
        }}
      />
    </div>
  );
}

function Legend({
  chart,
  view,
}: {
  chart: StatisticsChart;
  view: MyChartView | null;
}): ReactElement {
  const wording = useWording();
  const words = wording.messages.statistics.myCharts;
  const looks = seriesLooks(chart.series);
  return (
    <ul className={styles["legend"]} aria-label={words.seriesOf(chart.title)}>
      {chart.series.map((key, index) => {
        const look = looks[index];
        return (
          <li key={key} className={styles["legendItem"]}>
            {look !== undefined && (
              <ChartSwatch kind={chart.type} series={look} />
            )}
            {seriesLabel(key, wording)}
            <span className={styles["range"]}>
              {view?.series.find((each) => each.key === key)?.range}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

export function MyChart({
  chart,
  answer,
  span,
  ...actions
}: MyChartProps): ReactElement {
  const wording = useWording();
  const titleId = useId();
  const view = useMemo(
    () => (answer === undefined ? null : myChartView(chart, answer, wording)),
    [chart, answer, wording],
  );
  return (
    <li className={styles["chart"]}>
      <article className={styles["article"]} aria-labelledby={titleId}>
        <header className={styles["head"]}>
          <div className={styles["names"]}>
            <h2 id={titleId} className={styles["title"]}>
              {chart.title}
            </h2>
            <p className={styles["period"]}>{view?.period}</p>
          </div>
          <ChartActions id={chart.id} title={chart.title} {...actions} />
        </header>
        <Legend chart={chart} view={view} />
        {view === null ? (
          <div className={styles["waiting"]} aria-busy="true" />
        ) : (
          <SeriesChart
            title={chart.title}
            summary={view.summary}
            emptyMessage={view.emptyMessage}
            kind={chart.type}
            series={view.series}
            days={view.days}
            sharesScale={view.sharesScale}
            totalLabel={view.totalLabel}
            span={span}
            noteAt={view.noteAt}
          />
        )}
      </article>
    </li>
  );
}
