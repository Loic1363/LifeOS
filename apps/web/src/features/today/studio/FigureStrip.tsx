import type {
  AlcoholFreeStretchResponse,
  CalendarDateText,
  IsoWeekText,
} from "@lifeos/contracts";
import {
  useLayoutEffect,
  useRef,
  type CSSProperties,
  type ReactElement,
  type ReactNode,
} from "react";
import {
  useDaySummaries,
  useGarminDays,
  useWeeklyTargets,
  weightHistoryRange,
} from "../../../data";
import {
  cubicBezierCss,
  studioTodayCounts,
  studioTodayEasings,
  studioTodayMotionMs,
  studioTodayShares,
  type AreaName,
} from "../../../style";
import {
  CountUpText,
  MOTION_ATTRIBUTE,
  ORDER_ATTRIBUTE,
  OWN_MOTION_ATTRIBUTE,
  TodaySparkline,
  useReducedMotion,
  useTodayEntrance,
  useWording,
  type KpiCardProps,
} from "../../../ui";
import { garminHistoryRange } from "../garmin-kpis";
import { useTickingClock } from "../use-ticking-clock";
import {
  sparklineValues,
  stretchUnits,
  stripCells,
  type StripCell,
  type StretchUnitView,
} from "./figure-strip";
import styles from "./studio-today.module.css";

const PERCENT = 100;

export interface FigureStripProps {
  readonly kpis: readonly KpiCardProps[];
  readonly stretch: AlcoholFreeStretchResponse | undefined;
  readonly isoWeek: IsoWeekText | undefined;
  readonly shownDay: CalendarDateText | undefined;
  readonly today: CalendarDateText | undefined;
  readonly columns: (cells: number) => number;
  readonly plays: boolean;
  readonly now: () => Date;
  readonly onOpenArea?: ((area: AreaName) => void) | undefined;
}

function Cell({
  cell,
  children,
  onOpenArea,
}: {
  cell: StripCell;
  children: ReactNode;
  onOpenArea: ((area: AreaName) => void) | undefined;
}): ReactElement {
  const { common, today } = useWording().messages;
  const label = today.openArea(cell.label, common.areas[cell.area]);
  return (
    <li className={styles["cell"]} data-kind={cell.kind} data-key={cell.key}>
      {onOpenArea === undefined ? (
        <div className={styles["cellBody"]}>{children}</div>
      ) : (
        <button
          type="button"
          className={styles["cellBody"]}
          aria-label={label}
          onClick={() => {
            onOpenArea(cell.area);
          }}
        >
          {children}
        </button>
      )}
    </li>
  );
}

export function StretchUnits({
  units,
}: {
  units: readonly StretchUnitView[];
}): ReactElement {
  const root = useRef<HTMLSpanElement>(null);
  const before = useRef<ReadonlyMap<string, string> | null>(null);
  const still = useReducedMotion();
  useLayoutEffect(() => {
    const previous = before.current;
    before.current = new Map(units.map(({ key, amount }) => [key, amount]));
    const field = root.current;
    if (previous === null || still || field === null) {
      return;
    }
    for (const { key, amount } of units) {
      const changed = previous.has(key) && previous.get(key) !== amount;
      const element = field.querySelector(`[data-unit="${CSS.escape(key)}"]`);
      if (
        changed &&
        element !== null &&
        typeof element.animate === "function"
      ) {
        element.animate(
          [
            {
              transform: `translateY(${String(-studioTodayShares.timerRise * PERCENT)}%)`,
              opacity: 0,
            },
            { transform: "none", opacity: 1 },
          ],
          {
            duration: studioTodayMotionMs.timerSlide,
            easing: cubicBezierCss(studioTodayEasings.settle),
          },
        );
      }
    }
  }, [units, still]);
  return (
    <span ref={root}>
      {units.map((unit, index) => (
        <span key={unit.key} className={styles["stretchUnit"]}>
          {index > 0 && " "}
          <span className={styles["stretchAmount"]} data-unit={unit.key}>
            {unit.amount}
          </span>
          <span className={styles["unit"]}>
            {unit.between}
            {unit.unit}
          </span>
        </span>
      ))}
    </span>
  );
}

function StretchValue({
  stretch,
  now,
  fallback,
}: {
  stretch: AlcoholFreeStretchResponse | undefined;
  now: () => Date;
  fallback: string;
}): ReactElement {
  const wording = useWording();
  const instant = useTickingClock(now);
  const units = stretchUnits(stretch, instant, wording);
  return (
    <span className={styles["cellValue"]} data-part="stretch">
      {units.length === 0 ? fallback : <StretchUnits units={units} />}
    </span>
  );
}

export function FigureStrip({
  kpis,
  stretch,
  isoWeek,
  shownDay,
  today,
  columns,
  plays,
  now,
  onOpenArea,
}: FigureStripProps): ReactElement {
  const wording = useWording();
  const lines = useRef<HTMLUListElement>(null);
  useTodayEntrance(lines, plays, true);
  const targets = useWeeklyTargets(isoWeek, shownDay);
  const summaries = useDaySummaries(
    shownDay === undefined || today === undefined
      ? undefined
      : weightHistoryRange(shownDay, today),
  );
  const garminDays = useGarminDays(
    shownDay === undefined ? undefined : garminHistoryRange(shownDay),
  );
  const cells = stripCells(
    { kpis, stretch, targets: targets.data, now: now() },
    wording,
  );
  const sparklines = {
    summaries: summaries.data?.days,
    garminDays: garminDays.data?.days,
    through: shownDay,
    days: studioTodayCounts.sparklineDays,
  };
  const targetKeys = cells
    .filter((cell) => cell.kind === "target")
    .map((cell) => cell.key);
  return (
    <section
      className={styles["strip"]}
      aria-label={wording.messages.studioToday.regions.figures}
      data-part="figure-strip"
    >
      <ul
        ref={lines}
        className={styles["cells"]}
        style={
          { "--strip-columns": String(columns(cells.length)) } as CSSProperties
        }
        {...{ [OWN_MOTION_ATTRIBUTE]: "" }}
      >
        {cells.map((cell) => {
          switch (cell.kind) {
            case "figure":
              return (
                <Cell key={cell.key} cell={cell} onOpenArea={onOpenArea}>
                  <span className={styles["cellLabel"]}>{cell.label}</span>
                  <span className={styles["cellValue"]}>
                    <CountUpText text={cell.value} plays={plays} />
                    {cell.unit !== null && (
                      <span className={styles["unit"]}> {cell.unit}</span>
                    )}
                  </span>
                  <span className={styles["spark"]}>
                    <TodaySparkline
                      values={sparklineValues(cell.key, sparklines)}
                    />
                  </span>
                </Cell>
              );
            case "stretch":
              return (
                <Cell key={cell.key} cell={cell} onOpenArea={onOpenArea}>
                  <span className={styles["cellLabel"]}>{cell.label}</span>
                  <StretchValue
                    stretch={stretch}
                    now={now}
                    fallback={cell.text}
                  />
                </Cell>
              );
            case "target": {
              const order = targetKeys.indexOf(cell.key);
              return (
                <Cell key={cell.key} cell={cell} onOpenArea={onOpenArea}>
                  <span className={styles["cellLabel"]}>{cell.label}</span>
                  <span className={styles["cellValue"]}>
                    <span>
                      <CountUpText text={cell.value} plays={plays} />
                    </span>
                    {cell.rest !== "" && (
                      <span className={styles["targetRest"]}>{cell.rest}</span>
                    )}
                  </span>
                  <span className={styles["targetTrack"]}>
                    {cell.fraction !== null && (
                      <span
                        className={styles["targetLine"]}
                        data-area={cell.area}
                        data-part="target-line"
                        style={
                          {
                            "--target-share": `${String(cell.fraction * PERCENT)}%`,
                          } as CSSProperties
                        }
                        {...{
                          [MOTION_ATTRIBUTE]: "growRight",
                          [ORDER_ATTRIBUTE]: order,
                        }}
                      />
                    )}
                  </span>
                </Cell>
              );
            }
          }
        })}
      </ul>
    </section>
  );
}
