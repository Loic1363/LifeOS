import { useRef, type CSSProperties, type ReactElement } from "react";
import { studioTabsMotionMs, studioTabsRadiiPx } from "../../../style";
import { EmptySurface } from "../../EmptySurface/EmptySurface";
import type { MatrixMark } from "../chart-marks";
import marks from "../chart-marks.module.css";
import { StudioFigure } from "../StudioFigure";
import styles from "./ComparedBars.module.css";
import { GROWN_ATTRIBUTE, useBarGrowth } from "./use-bar-growth";

export interface ComparedBar {
  readonly key: string;
  readonly label: string;
  readonly valueLabel: string;
  readonly unit: string;
  readonly note: string;
  readonly share: number;
  readonly mark: MatrixMark;
}

export interface ComparedBarsProps {
  title: string;
  summary: string;
  bars: readonly ComparedBar[];
  line?: string | undefined;
  info: { readonly label: string; readonly text: string };
  emptyMessage?: string | undefined;
}

export function ComparedBars({
  title,
  summary,
  bars,
  line,
  info,
  emptyMessage,
}: ComparedBarsProps): ReactElement {
  const field = useRef<HTMLDListElement>(null);
  useBarGrowth(field, {
    side: "left",
    step: studioTabsMotionMs.figureStep,
    corner: studioTabsRadiiPx.mini,
    replayKey: bars.map(({ valueLabel }) => valueLabel).join(","),
  });
  return (
    <StudioFigure
      title={title}
      summary={summary}
      revealed={{
        figures: [],
        spoken: [],
        infoLabel: info.label,
        info: info.text,
      }}
    >
      {() =>
        emptyMessage !== undefined ? (
          <EmptySurface message={emptyMessage} size="sm" />
        ) : (
          <>
            <dl
              ref={field}
              className={styles["bars"]}
              data-part="compared-bars"
            >
              {bars.map((bar, order) => (
                <div
                  key={bar.key}
                  className={styles["bar"]}
                  data-part="compared-bar"
                  style={{ "--order": String(order) } as CSSProperties}
                >
                  <dt className={styles["label"]}>{bar.label}</dt>
                  <dd className={styles["value"]}>
                    {bar.valueLabel}
                    <span className={styles["unit"]}> {bar.unit}</span>
                    {bar.note !== "" && (
                      <span className={styles["note"]}> · {bar.note}</span>
                    )}
                  </dd>
                  <dd className={styles["track"]} aria-hidden="true">
                    <span
                      className={`${marks["mark"] ?? ""} ${styles["fill"] ?? ""}`}
                      data-mark={bar.mark}
                      {...{ [GROWN_ATTRIBUTE]: order }}
                      style={{ "--share": String(bar.share) } as CSSProperties}
                    />
                  </dd>
                </div>
              ))}
            </dl>
            {line !== undefined && (
              <p className={styles["line"]} data-part="compared-line">
                {line}
              </p>
            )}
          </>
        )
      }
    </StudioFigure>
  );
}
