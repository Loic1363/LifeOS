import {
  useId,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type ReactElement,
} from "react";
import type { MarkerArea } from "../AreaMarker/AreaMarker";
import { CrossFade } from "../CrossFade/CrossFade";
import { DeltaBadge, type KpiDelta } from "../DeltaBadge/DeltaBadge";
import styles from "./charts.module.css";
import { useInsideViewport } from "./use-inside-viewport";

export type ProgressTone = "default" | "over" | "muted";

export type ProgressLayout = "stacked" | "inline";

export type ProgressValueTone = "default" | "negative";

export type ProgressThickness = "regular" | "thick";

export interface ProgressTrackProps {
  fraction: number | null;
  valueText: string;
  tone?: ProgressTone;
  missing?: boolean;
  labelledBy?: string;
  label?: string;
  thickness?: ProgressThickness;
  area?: MarkerArea | undefined;
}

export interface ProgressBreakdownRow {
  label: string;
  value: string;
  detail?: string;
}

export interface ProgressBreakdown {
  title: string;
  rows: readonly ProgressBreakdownRow[];
  note?: string;
}

export interface ProgressBarProps {
  label: string;
  value: string;
  valueRest?: string;
  valueTone?: ProgressValueTone;
  fraction: number | null;
  detail?: string;
  badges?: readonly KpiDelta[];
  tone?: ProgressTone;
  layout?: ProgressLayout;
  placeholder?: string;
  missing?: boolean;
  entranceOrder?: number;
  breakdown?: ProgressBreakdown;
}

const PERCENT = 100;

function filledPercent(fraction: number | null): number {
  if (fraction === null || Number.isNaN(fraction)) {
    return 0;
  }
  return Math.round(Math.min(1, Math.max(0, fraction)) * PERCENT);
}

export function ProgressTrack({
  fraction,
  valueText,
  tone = "default",
  missing = false,
  labelledBy,
  label,
  thickness = "regular",
  area,
}: ProgressTrackProps): ReactElement {
  const percent = filledPercent(fraction);
  return (
    <div
      className={styles["progressTrack"]}
      data-state={missing ? "missing" : "measured"}
      data-thickness={thickness}
      role="progressbar"
      aria-labelledby={labelledBy}
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={PERCENT}
      aria-valuenow={percent}
      aria-valuetext={valueText}
    >
      <span
        className={styles["progressFill"]}
        data-tone={tone}
        data-area={area}
        style={{ width: `${String(percent)}%` }}
      />
    </div>
  );
}

export function ProgressBreakdownPanel({
  id,
  breakdown,
  open,
}: {
  id: string;
  breakdown: ProgressBreakdown;
  open: boolean;
}): ReactElement {
  const panel = useInsideViewport<HTMLDivElement>(open);
  return (
    <div
      ref={panel}
      id={id}
      className={styles["breakdown"]}
      role="tooltip"
      hidden={!open}
    >
      <span className={styles["breakdownTitle"]}>{breakdown.title}</span>
      {breakdown.rows.length > 0 && (
        <dl className={styles["breakdownRows"]}>
          {breakdown.rows.map((row) => (
            <div key={row.label} className={styles["breakdownRow"]}>
              <dt className={styles["breakdownLabel"]}>{row.label}</dt>
              <dd className={styles["breakdownValue"]}>{row.value}</dd>
              {row.detail !== undefined && (
                <dd className={styles["breakdownDetail"]}>{row.detail}</dd>
              )}
            </div>
          ))}
        </dl>
      )}
      {breakdown.note !== undefined && (
        <span className={styles["breakdownNote"]}>{breakdown.note}</span>
      )}
    </div>
  );
}

function entranceStyle(order: number | undefined): CSSProperties | undefined {
  return order === undefined
    ? undefined
    : ({ "--entrance-order": String(order) } as CSSProperties);
}

export function progressValueText(value: string, rest?: string): string {
  return rest === undefined ? value : `${value} ${rest}`;
}

export function ProgressBar({
  label,
  value,
  valueRest,
  valueTone = "default",
  fraction,
  detail,
  badges = [],
  tone = "default",
  layout = "stacked",
  placeholder,
  missing = false,
  entranceOrder,
  breakdown,
}: ProgressBarProps): ReactElement {
  const labelId = useId();
  const breakdownId = useId();
  const [breakdownOpen, setBreakdownOpen] = useState(false);
  const inline = layout === "inline";
  const open = (): void => {
    setBreakdownOpen(true);
  };
  const close = (): void => {
    setBreakdownOpen(false);
  };
  const closeOnEscape = (event: KeyboardEvent): void => {
    if (event.key === "Escape") {
      close();
    }
  };
  return (
    <div
      className={styles["progress"]}
      data-layout={layout}
      style={entranceStyle(entranceOrder)}
      {...(breakdown === undefined
        ? {}
        : {
            "data-breakdown": breakdownOpen ? "open" : "closed",
            role: "group",
            tabIndex: 0,
            "aria-labelledby": labelId,
            "aria-describedby": breakdownId,
            onMouseEnter: open,
            onMouseLeave: close,
            onFocus: open,
            onBlur: close,
            onKeyDown: closeOnEscape,
          })}
    >
      <div className={styles["progressHead"]}>
        <span className={styles["progressLead"]}>
          <span id={labelId} className={styles["progressLabel"]}>
            {label}
          </span>
          {inline && detail !== undefined && (
            <span className={styles["progressNote"]}>{detail}</span>
          )}
        </span>
        <span
          className={styles["progressValue"]}
          data-state={missing ? "missing" : "measured"}
        >
          <span className={styles["progressFigure"]} data-tone={valueTone}>
            <CrossFade value={value} />
          </span>
          {valueRest !== undefined && (
            <span className={styles["progressValueRest"]}>{valueRest}</span>
          )}
        </span>
      </div>
      {placeholder === undefined ? (
        <ProgressTrack
          fraction={fraction}
          valueText={progressValueText(value, valueRest)}
          tone={tone}
          missing={missing}
          labelledBy={labelId}
        />
      ) : (
        <span className={styles["progressPlaceholder"]}>{placeholder}</span>
      )}
      {!inline && (badges.length > 0 || detail !== undefined) && (
        <div className={styles["progressFoot"]}>
          {badges.map((badge) => (
            <DeltaBadge key={badge.label} delta={badge} />
          ))}
          {detail !== undefined && (
            <p className={styles["progressDetail"]}>{detail}</p>
          )}
        </div>
      )}
      {breakdown !== undefined && (
        <ProgressBreakdownPanel
          id={breakdownId}
          breakdown={breakdown}
          open={breakdownOpen}
        />
      )}
    </div>
  );
}
