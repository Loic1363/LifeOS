import type { CSSProperties, ReactElement } from "react";
import { areaNames, type Theme } from "../../style";
import { AreaMarker, ThemeScope, useWording } from "../../ui";
import styles from "./settings.module.css";

export interface ThemePreviewProps {
  theme: Theme;
}

const SAMPLE_SCORE = "838";
const SAMPLE_BARS = [4, 6, 5, 8, 7, 10] as const;
const HIGHEST_BAR = Math.max(...SAMPLE_BARS);
const RAIL_AREAS = areaNames.slice(0, 5);

function barShare(value: number): CSSProperties {
  return { "--bar-share": String(value / HIGHEST_BAR) } as CSSProperties;
}

export function ThemePreview({ theme }: ThemePreviewProps): ReactElement {
  const { label } = useWording().messages.today.score;
  return (
    <ThemeScope theme={theme} className={styles["preview"]}>
      <span className={styles["previewRail"]} aria-hidden="true">
        {RAIL_AREAS.map((area) => (
          <AreaMarker key={area} area={area} size="sm" />
        ))}
      </span>
      <span className={styles["previewPage"]} aria-hidden="true">
        <span className={styles["previewBar"]} />
        <span className={styles["previewSheet"]}>
          <span className={styles["previewFigure"]}>{SAMPLE_SCORE}</span>
          <span className={styles["previewCaption"]}>{label}</span>
          <span className={styles["previewSquares"]}>
            {areaNames.map((area) => (
              <AreaMarker key={area} area={area} size="sm" />
            ))}
          </span>
          <span className={styles["previewChart"]}>
            {SAMPLE_BARS.map((value, index) => (
              <span
                key={index}
                className={styles["previewColumn"]}
                data-emphasized={index === SAMPLE_BARS.length - 1}
                style={barShare(value)}
              />
            ))}
          </span>
        </span>
      </span>
    </ThemeScope>
  );
}
