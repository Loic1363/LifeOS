import type { ReactElement } from "react";
import {
  CHEST_CLOSED_FRAME,
  CHEST_FRAMES,
  CHEST_OPEN_FRAME,
  PixelChest,
  PixelCoin,
} from "../../ui";
import { GuideGroup, GuideSection } from "./guide-layout";
import styles from "./style-guide.module.css";

const FRAME_SCALE = 4;
const COIN_SCALES = [1, 2, 4] as const;

function frameName(frame: number): string {
  if (frame === CHEST_CLOSED_FRAME) {
    return "Closed";
  }
  return frame === CHEST_OPEN_FRAME
    ? "Open"
    : `Opening, ${String(frame)} of ${String(CHEST_OPEN_FRAME - 1)}`;
}

export function PixelChestSection(): ReactElement {
  return (
    <GuideSection
      title="Pixel chest"
      description="The chest that reveals coins is a 32 by 32 cell in five frames: closed, three opening frames and open. The coin is a 16 by 16 cell. Both use ink and the illustration grays only, and can be replaced by files of the artwork folder."
    >
      <GuideGroup label="The five frames, at 4×">
        <ul className={styles["pixelGrid"]}>
          {Array.from({ length: CHEST_FRAMES }, (_, frame) => (
            <li key={frame} className={styles["figureCell"]}>
              <PixelChest
                frame={frame}
                scale={FRAME_SCALE}
                label={`Chest, ${frameName(frame).toLowerCase()}`}
              />
              <p className={styles["sampleNote"]}>{frameName(frame)}</p>
            </li>
          ))}
        </ul>
      </GuideGroup>
      <GuideGroup label="The coin, at 1×, 2× and 4×">
        <ul className={styles["pixelGrid"]}>
          {COIN_SCALES.map((scale) => (
            <li key={scale} className={styles["figureCell"]}>
              <PixelCoin scale={scale} />
              <p className={styles["sampleNote"]}>{`${String(scale)}×`}</p>
            </li>
          ))}
        </ul>
      </GuideGroup>
    </GuideSection>
  );
}
