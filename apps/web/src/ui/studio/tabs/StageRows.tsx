import { useRef, type CSSProperties, type ReactElement } from "react";
import {
  studioTabsMotionMs,
  studioTabsRadiiPx,
  studioTabsSizesPx,
} from "../../../style";
import { ChartTooltip } from "../../charts/ChartFrame";
import { useChartStyle } from "../../charts/use-chart-style";
import { shareOf, slotCenters } from "../column-slots";
import type { StageName } from "../StudioBlock";
import { Boxed, type FigureBox } from "./FigureBox";
import styles from "./StageRows.module.css";
import { GROWN_ATTRIBUTE, useBarGrowth } from "./use-bar-growth";
import { useTouchablePoint } from "./use-touchable-point";

export type VersusTone = "better" | "worse" | "plain";

export interface MiniBar {
  readonly key: string;
  readonly title: string;
  readonly seconds: number | null;
  readonly valueText: string;
  readonly current: boolean;
}

export interface StageRow {
  readonly key: string;
  readonly stage: StageName;
  readonly label: string;
  readonly value: string;
  readonly share: string;
  readonly versus: { readonly text: string; readonly tone: VersusTone } | null;
  readonly best: string | undefined;
  readonly box: FigureBox | undefined;
  readonly barsLabel: string;
  readonly bars: readonly MiniBar[];
}

export interface StageRowsProps {
  rows: readonly StageRow[];
  replayKey: string;
}

const SEPARATOR = " · ";

export function miniBarsWidth(count: number): number {
  const { miniBar, miniBarGap } = studioTabsSizesPx;
  return Math.max(0, count * (miniBar + miniBarGap) - miniBarGap);
}

function MiniBars({
  stage,
  label,
  bars,
  replayKey,
}: {
  stage: StageName;
  label: string;
  bars: readonly MiniBar[];
  replayKey: string;
}): ReactElement {
  const words = useChartStyle().wording.messages.charts;
  const field = useRef<HTMLDivElement>(null);
  const width = miniBarsWidth(bars.length);
  const centers = slotCenters(bars.length, width, studioTabsSizesPx.miniBarGap);
  const { index, reader } = useTouchablePoint(centers);
  const active = index === null ? undefined : bars[index];
  const read = active ?? bars.find(({ current }) => current) ?? bars.at(-1);
  const highest = Math.max(0, ...bars.map(({ seconds }) => seconds ?? 0));
  useBarGrowth(field, {
    side: "bottom",
    step: studioTabsMotionMs.miniStep,
    corner: studioTabsRadiiPx.miniBar,
    replayKey,
  });
  return (
    <div
      className={styles["mini"]}
      data-part="mini-bars"
      data-pointing={active !== undefined}
    >
      <div ref={field} className={styles["bars"]} aria-hidden="true">
        {bars.map((bar, order) => (
          <span
            key={bar.key}
            className={styles["slot"]}
            data-active={bar === active}
          >
            {bar.seconds !== null && (
              <span
                className={styles["bar"]}
                data-part="mini-bar"
                data-stage={stage}
                data-current={bar.current}
                {...{ [GROWN_ATTRIBUTE]: order }}
                style={
                  {
                    "--share": String(shareOf(bar.seconds, highest)),
                  } as CSSProperties
                }
              />
            )}
          </span>
        ))}
      </div>
      <div
        className={styles["reader"]}
        aria-label={words.dayByDay(label)}
        aria-valuetext={
          read === undefined
            ? undefined
            : words.reading(read.title, read.valueText)
        }
        {...reader}
      />
      {active !== undefined && index !== null && (
        <ChartTooltip
          lead={active.title}
          value={active.valueText}
          x={centers[index] ?? 0}
          y={0}
          plotWidth={width}
        />
      )}
    </div>
  );
}

export function StageRows({ rows, replayKey }: StageRowsProps): ReactElement {
  return (
    <div className={styles["rows"]} data-part="stage-rows">
      {rows.map((row) => (
        <div
          key={row.key}
          className={styles["row"]}
          data-part="stage-row"
          data-stage={row.stage}
        >
          <Boxed box={row.box} boxAlign="end" keepsOnTap>
            <span className={styles["text"]}>
              <span className={styles["label"]}>{row.label}</span>
              <span className={styles["value"]} data-part="stage-value">
                {row.value}
              </span>
              <span className={styles["line"]} data-part="stage-line">
                {row.share}
                {row.versus !== null && (
                  <>
                    {SEPARATOR}
                    <span
                      className={styles["versus"]}
                      data-part="stage-versus"
                      data-tone={row.versus.tone}
                    >
                      {row.versus.text}
                    </span>
                  </>
                )}
                {row.best !== undefined && (
                  <>
                    {SEPARATOR}
                    <span className={styles["best"]} data-part="stage-best">
                      {row.best}
                    </span>
                  </>
                )}
              </span>
            </span>
          </Boxed>
          <MiniBars
            stage={row.stage}
            label={row.barsLabel}
            bars={row.bars}
            replayKey={replayKey}
          />
        </div>
      ))}
    </div>
  );
}
