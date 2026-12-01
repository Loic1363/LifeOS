import type { CSSProperties, ReactElement } from "react";
import { areaNames, type AreaName } from "../../style";
import { AreaMarker } from "../../ui";
import styles from "./settings.module.css";

export interface StylePreviewProps {
  styleId: string;
}

const SAMPLE_SCORE = "838";
const SAMPLE_BARS = [4, 6, 5, 8, 7, 10] as const;
const HIGHEST_BAR = Math.max(...SAMPLE_BARS);
const RAIL_AREAS = areaNames.slice(0, 5);
const RING_AREAS: readonly AreaName[] = ["body", "social", "learning"];
const LAYERS: readonly { area: AreaName; share: number }[] = [
  { area: "body", share: 0.5 },
  { area: "social", share: 0.35 },
  { area: "learning", share: 0.15 },
];
const SOURCE_STYLE_ID = "source";

function share(name: string, value: number): CSSProperties {
  return { [name]: String(value) };
}

function ClassicSheet(): ReactElement {
  return (
    <span className={styles["previewSheet"]}>
      <span className={styles["previewFigure"]}>{SAMPLE_SCORE}</span>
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
            style={share("--bar-share", value / HIGHEST_BAR)}
          />
        ))}
      </span>
    </span>
  );
}

function SourceSheet(): ReactElement {
  return (
    <span className={styles["previewSheet"]}>
      <span className={styles["previewHead"]}>
        <span className={styles["previewFigure"]}>{SAMPLE_SCORE}</span>
        <span className={styles["previewRings"]}>
          {RING_AREAS.map((area) => (
            <span
              key={area}
              className={styles["previewRing"]}
              data-area={area}
            />
          ))}
        </span>
      </span>
      <span className={styles["previewLayers"]}>
        {[...LAYERS].reverse().map((layer) => (
          <span
            key={layer.area}
            className={styles["previewLayer"]}
            data-area={layer.area}
            style={share("--layer-share", layer.share)}
          />
        ))}
      </span>
    </span>
  );
}

export function StylePreview({ styleId }: StylePreviewProps): ReactElement {
  return (
    <span className={styles["preview"]} data-style-preview={styleId}>
      <span className={styles["previewRail"]} aria-hidden="true">
        {RAIL_AREAS.map((area) => (
          <AreaMarker key={area} area={area} size="sm" />
        ))}
      </span>
      <span className={styles["previewPage"]} aria-hidden="true">
        <span className={styles["previewBar"]} />
        {styleId === SOURCE_STYLE_ID ? <SourceSheet /> : <ClassicSheet />}
      </span>
    </span>
  );
}
