import { useRef, type CSSProperties, type ReactElement } from "react";
import { studioTabsMotionMs, studioTabsRadiiPx } from "../../../style";
import { EmptySurface } from "../../EmptySurface/EmptySurface";
import marks from "../chart-marks.module.css";
import { StudioFigure } from "../StudioFigure";
import type { ListedRun } from "./garmin-chart-models";
import styles from "./RunList.module.css";
import { GROWN_ATTRIBUTE, useBarGrowth } from "./use-bar-growth";

export interface RunListProps {
  title: string;
  runs: readonly ListedRun[];
  emptyMessage: string;
  info?: { readonly label: string; readonly text: string } | undefined;
}

export function RunList({
  title,
  runs,
  emptyMessage,
  info,
}: RunListProps): ReactElement {
  const field = useRef<HTMLUListElement>(null);
  useBarGrowth(field, {
    side: "left",
    step: studioTabsMotionMs.figureStep,
    corner: studioTabsRadiiPx.runBar,
    replayKey: runs.map(({ key }) => key).join(","),
  });
  return (
    <StudioFigure
      title={title}
      summary={title}
      revealed={
        info === undefined
          ? undefined
          : { figures: [], spoken: [], infoLabel: info.label, info: info.text }
      }
    >
      {() =>
        runs.length === 0 ? (
          <EmptySurface message={emptyMessage} size="sm" />
        ) : (
          <ul ref={field} className={styles["list"]} data-part="run-list">
            {runs.map((run, order) => (
              <li
                key={run.key}
                className={styles["run"]}
                data-part="listed-run"
                data-strong={run.strong}
                aria-label={run.title}
                style={{ "--order": String(order) } as CSSProperties}
              >
                <span className={styles["date"]} aria-hidden="true">
                  {run.dateText}
                </span>
                <span className={styles["track"]} aria-hidden="true">
                  <span
                    className={`${marks["mark"] ?? ""} ${styles["bar"] ?? ""}`}
                    data-mark={run.strong ? "area-four" : "area-two"}
                    data-part="run-bar"
                    {...{ [GROWN_ATTRIBUTE]: order }}
                    style={{ "--share": String(run.share) } as CSSProperties}
                  />
                </span>
                <span className={styles["distance"]} aria-hidden="true">
                  {run.distanceText}
                </span>
                <span className={styles["detail"]} aria-hidden="true">
                  {run.paceText}
                </span>
                <span className={styles["detail"]} aria-hidden="true">
                  {run.heartRateText}
                </span>
              </li>
            ))}
          </ul>
        )
      }
    </StudioFigure>
  );
}
