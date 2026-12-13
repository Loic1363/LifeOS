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
const ATLAS_STYLE_ID = "atlas";
const SAMPLE_LEVEL = "8";
const SAMPLE_SEGMENTS = 10;
const SAMPLE_FILLED_SEGMENTS = 8;
const RECORD_AREAS: readonly AreaName[] = ["body", "sleep", "gym"];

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

function AtlasSheet(): ReactElement {
  return (
    <span className={styles["previewAtlas"]}>
      <span className={styles["previewAtlasMain"]}>
        <span className={styles["previewHead"]}>
          <svg
            className={styles["previewRadar"]}
            viewBox="0 0 20 18"
            focusable="false"
          >
            <polygon points="10,1 19,17 1,17" />
            <polygon points="10,5 15,15 4,16" data-shape="reading" />
          </svg>
          <span className={styles["previewFigure"]}>{SAMPLE_LEVEL}</span>
        </span>
        <span className={styles["previewSegments"]}>
          {Array.from({ length: SAMPLE_SEGMENTS }, (_, index) => (
            <span
              key={index}
              className={styles["previewSegment"]}
              data-filled={index < SAMPLE_FILLED_SEGMENTS}
            />
          ))}
        </span>
      </span>
      <span className={styles["previewAtlasRail"]}>
        {RECORD_AREAS.map((area) => (
          <span key={area} className={styles["previewRecord"]}>
            <AreaMarker area={area} size="sm" />
            <span className={styles["previewRecordLine"]} />
          </span>
        ))}
      </span>
    </span>
  );
}

function PreviewSheet({ styleId }: StylePreviewProps): ReactElement {
  if (styleId === SOURCE_STYLE_ID) {
    return <SourceSheet />;
  }
  return styleId === ATLAS_STYLE_ID ? <AtlasSheet /> : <ClassicSheet />;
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
        <PreviewSheet styleId={styleId} />
      </span>
    </span>
  );
}
