import type { CSSProperties, ReactElement } from "react";
import { areaNames, type AreaName } from "../../style";
import { AreaMarker } from "../../ui";
import styles from "./settings.module.css";
import {
  dotPath,
  HEXAGON_BOX,
  HEXAGON_RADIUS,
  MAP_BOX,
  pointyTopHexagon,
  polygonPoints,
  ROUTE_END,
  ROUTE_START,
  routePath,
  svgBox,
} from "./style-preview-shapes";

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
const STUDIO_STYLE_ID = "studio";
const WINDOW_DOTS = 3;
const SOURCE_LINES = 4;
const HIGHLIGHTED_COLUMN = SAMPLE_BARS.length - 2;
const LEVEL_LABEL = "LVL";
const SAMPLE_LEVEL = "8";
const SAMPLE_SEGMENTS = 10;
const SAMPLE_FILLED_SEGMENTS = 6;
const RECORD_AREAS: readonly AreaName[] = ["body", "sleep", "gym"];
const HEXAGON_POINTS = polygonPoints(
  pointyTopHexagon({ x: HEXAGON_BOX / 2, y: HEXAGON_BOX / 2 }, HEXAGON_RADIUS),
);
const ROUTE_PATH = routePath(ROUTE_START, ROUTE_END);
const ROUTE_END_DOT = dotPath(ROUTE_END);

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

function AtlasLevel(): ReactElement {
  return (
    <span className={styles["previewAtlasMain"]} data-part="level">
      <span className={styles["previewLevel"]}>
        <svg
          className={styles["previewHexagon"]}
          viewBox={svgBox(HEXAGON_BOX, HEXAGON_BOX)}
          focusable="false"
          data-shape="hexagon"
        >
          <polygon points={HEXAGON_POINTS} />
        </svg>
        <span className={styles["previewLevelText"]}>
          <span className={styles["previewLevelLabel"]}>{LEVEL_LABEL}</span>
          <span className={styles["previewFigure"]}>{SAMPLE_LEVEL}</span>
        </span>
      </span>
      <span className={styles["previewSegments"]} data-part="meter">
        {Array.from({ length: SAMPLE_SEGMENTS }, (_, index) => (
          <span
            key={index}
            className={styles["previewSegment"]}
            data-filled={index < SAMPLE_FILLED_SEGMENTS}
          />
        ))}
      </span>
    </span>
  );
}

function AtlasRecords(): ReactElement {
  return (
    <span className={styles["previewAtlasRail"]} data-part="records">
      {RECORD_AREAS.map((area) => (
        <span key={area} className={styles["previewRecord"]}>
          <AreaMarker area={area} size="sm" />
          <span className={styles["previewRecordLine"]} />
        </span>
      ))}
      <span className={styles["previewMap"]} data-part="map">
        <svg
          className={styles["previewMapDrawing"]}
          viewBox={svgBox(MAP_BOX.width, MAP_BOX.height)}
          focusable="false"
        >
          <path d={ROUTE_PATH} data-shape="route" />
          <path d={ROUTE_END_DOT} data-shape="route-end" />
        </svg>
      </span>
    </span>
  );
}

function AtlasSheet(): ReactElement {
  return (
    <span className={styles["previewSheet"]} data-layout="split">
      <AtlasLevel />
      <AtlasRecords />
    </span>
  );
}

function StudioSheet(): ReactElement {
  return (
    <span className={styles["previewWindow"]} data-part="window">
      <span className={styles["previewSource"]} data-part="source-list">
        <span className={styles["previewDots"]} data-part="dots">
          {Array.from({ length: WINDOW_DOTS }, (_, index) => (
            <span key={index} className={styles["previewDot"]} />
          ))}
        </span>
        {Array.from({ length: SOURCE_LINES }, (_, index) => (
          <span
            key={index}
            className={styles["previewSourceLine"]}
            data-current={index === 0}
          />
        ))}
      </span>
      <span className={styles["previewWindowPage"]}>
        <span className={styles["previewWindowTitle"]} />
        <span className={styles["previewChart"]} data-part="columns">
          {SAMPLE_BARS.map((value, index) => (
            <span key={index} className={styles["previewTrack"]}>
              <span
                className={styles["previewColumn"]}
                data-highlighted={index === HIGHLIGHTED_COLUMN}
                style={share("--bar-share", value / HIGHEST_BAR)}
              />
            </span>
          ))}
        </span>
      </span>
    </span>
  );
}

function PreviewSheet({ styleId }: StylePreviewProps): ReactElement {
  if (styleId === SOURCE_STYLE_ID) {
    return <SourceSheet />;
  }
  if (styleId === STUDIO_STYLE_ID) {
    return <StudioSheet />;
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
