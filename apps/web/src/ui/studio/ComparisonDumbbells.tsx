import {
  Fragment,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactElement,
} from "react";
import styles from "./ComparisonDumbbells.module.css";
import type { StageName } from "./StudioBlock";

export type Judgement = "better" | "worse" | "even" | "plain";

export interface DumbbellComparison {
  readonly value: number;
  readonly differenceText: string;
  readonly judgement: Judgement;
}

export interface DumbbellRow {
  readonly key: string;
  readonly label: string;
  readonly stage: StageName;
  readonly value: number | null;
  readonly valueText: string;
  readonly detail: string;
  readonly compared: DumbbellComparison | null;
  readonly reading: readonly string[];
}

export interface ComparisonDumbbellsProps {
  label: string;
  rows: readonly DumbbellRow[];
  scaleTop: number;
  period: string;
}

const PERCENT = 100;
const STEP = 10;

export function dumbbellScaleTop(
  values: readonly number[],
  least: number,
): number {
  const highest = Math.max(0, ...values);
  return Math.max(least, Math.ceil(highest / STEP) * STEP);
}

export function crowdedBeside(
  widestPart: number,
  headWidth: number,
  labelWidth: number,
  gap: number,
): boolean {
  return widestPart > headWidth - labelWidth - gap;
}

function markCrowdedRows(list: HTMLElement): void {
  for (const row of list.querySelectorAll<HTMLElement>("[data-row-key]")) {
    const head = row.querySelector<HTMLElement>('[data-part="row-head"]');
    const label = row.querySelector<HTMLElement>('[data-part="row-label"]');
    if (head === null || label === null) {
      continue;
    }
    const widest = Math.max(
      0,
      ...[...row.querySelectorAll('[data-part="reading-part"]')].map(
        (part) => part.getBoundingClientRect().width,
      ),
    );
    const gap = Number.parseFloat(getComputedStyle(head).columnGap) || 0;
    row.dataset["crowded"] = String(
      crowdedBeside(
        widest,
        head.getBoundingClientRect().width,
        label.getBoundingClientRect().width,
        gap,
      ),
    );
  }
}

export function placeOnScale(value: number, scaleTop: number): number {
  return scaleTop <= 0
    ? 0
    : Math.min(PERCENT, Math.max(0, (value / scaleTop) * PERCENT));
}

const percent = (share: number): string => `${String(share)}%`;

interface ShownDifference {
  readonly period: string;
  readonly text: string;
  readonly judgement: Judgement;
}

interface DifferenceState {
  readonly current: ShownDifference;
  readonly previous: ShownDifference | null;
  readonly swaps: number;
}

function Difference(shown: ShownDifference): ReactElement {
  const [state, setState] = useState<DifferenceState>({
    current: shown,
    previous: null,
    swaps: 0,
  });
  const changed =
    state.current.period !== shown.period ||
    state.current.text !== shown.text ||
    state.current.judgement !== shown.judgement;
  let { current, previous, swaps } = state;
  if (changed) {
    previous = current;
    current = shown;
    swaps += 1;
    setState({ current, previous, swaps });
  }
  return (
    <span className={styles["difference"]} data-part="difference">
      {previous !== null && (
        <span
          key={`left-${String(swaps)}`}
          className={styles["differenceText"]}
          data-judgement={previous.judgement}
          data-swap="leaving"
          aria-hidden="true"
        >
          {previous.text}
        </span>
      )}
      <span
        key={`shown-${String(swaps)}`}
        className={styles["differenceText"]}
        data-judgement={current.judgement}
        data-swap={swaps === 0 ? "still" : "arriving"}
      >
        {current.text}
      </span>
    </span>
  );
}

function Dumbbell({
  row,
  scaleTop,
}: {
  row: DumbbellRow;
  scaleTop: number;
}): ReactElement {
  const night = row.value === null ? null : placeOnScale(row.value, scaleTop);
  const period =
    row.compared === null ? null : placeOnScale(row.compared.value, scaleTop);
  const both = night !== null && period !== null;
  return (
    <span
      className={styles["track"]}
      aria-hidden="true"
      data-part="dumbbell"
      style={
        {
          "--night": percent(night ?? 0),
          "--period": percent(period ?? 0),
          "--from": percent(both ? Math.min(night, period) : 0),
          "--length": percent(both ? Math.abs(night - period) : 0),
        } as CSSProperties
      }
    >
      <span className={styles["axis"]} />
      {both && (
        <span
          className={styles["line"]}
          data-part="dumbbell-line"
          data-draw-from={period <= night ? "left" : "right"}
        />
      )}
      {period !== null && row.compared !== null && (
        <span
          className={styles["hollow"]}
          data-part="period-dot"
          data-judgement={row.compared.judgement}
        />
      )}
      {night !== null && (
        <span className={styles["filled"]} data-part="night-dot" />
      )}
    </span>
  );
}

export function ComparisonDumbbells({
  label,
  rows,
  scaleTop,
  period,
}: ComparisonDumbbellsProps): ReactElement {
  const list = useRef<HTMLUListElement>(null);
  const [pinned, setPinned] = useState<string | null>(null);

  useLayoutEffect(() => {
    const measured = list.current;
    if (measured === null) {
      return undefined;
    }
    markCrowdedRows(measured);
    if (typeof ResizeObserver === "undefined") {
      return undefined;
    }
    const observer = new ResizeObserver(() => {
      markCrowdedRows(measured);
    });
    observer.observe(measured);
    return () => {
      observer.disconnect();
    };
  }, [rows]);

  useEffect(() => {
    const onTap = (event: PointerEvent): void => {
      if (event.pointerType !== "touch") {
        return;
      }
      const target = event.target instanceof Element ? event.target : null;
      const row = target?.closest<HTMLElement>("[data-row-key]");
      const key =
        row !== null && row !== undefined && list.current?.contains(row)
          ? (row.dataset["rowKey"] ?? null)
          : null;
      setPinned((before) => (key === before ? null : key));
    };
    window.addEventListener("pointerup", onTap);
    return () => {
      window.removeEventListener("pointerup", onTap);
    };
  }, []);

  return (
    <ul
      ref={list}
      className={styles["rows"]}
      aria-label={label}
      data-part="comparison-dumbbells"
    >
      {rows.map((row) => (
        <li
          key={row.key}
          className={styles["row"]}
          data-part="dumbbell-row"
          data-row-key={row.key}
          data-stage={row.stage}
          data-pinned={pinned === row.key}
          tabIndex={0}
        >
          <span className={styles["head"]} data-part="row-head">
            <span className={styles["label"]} data-part="row-label">
              {row.label}
            </span>
            <span className={styles["figures"]} data-part="row-figures">
              <span className={styles["share"]}>{row.valueText}</span>
              <span className={styles["detail"]}>{row.detail}</span>
              {row.compared !== null && (
                <Difference
                  period={period}
                  text={row.compared.differenceText}
                  judgement={row.compared.judgement}
                />
              )}
            </span>
            <span className={styles["reading"]} data-part="row-reading">
              {row.reading.map((part, index) => (
                <Fragment key={part}>
                  {index > 0 && " "}
                  <span
                    className={styles["readingPart"]}
                    data-part="reading-part"
                  >
                    {part}
                  </span>
                </Fragment>
              ))}
            </span>
          </span>
          <Dumbbell row={row} scaleTop={scaleTop} />
        </li>
      ))}
    </ul>
  );
}
