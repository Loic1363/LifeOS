import { type ReactElement, useMemo } from "react";
import {
  CHEST_ARTWORK_NAME,
  NO_ARTWORK,
  type PixelArtwork,
  artworkUrl,
} from "../pixel/artwork";
import { CHEST_CELL, chestFrame } from "../pixel/chest";
import { PixelCanvas } from "../pixel/PixelCanvas";
import styles from "../pixel/pixel.module.css";
import { planChest } from "../pixel/plan";
import { useArtworkImages } from "../pixel/use-artwork-images";
import { useThemedArtwork } from "../pixel/use-themed-artwork";

export interface PixelChestProps {
  frame: number;
  scale: number;
  label: string;
  artwork?: PixelArtwork;
}

export function PixelChest({
  frame,
  scale,
  label,
  artwork = NO_ARTWORK,
}: PixelChestProps): ReactElement {
  const themed = useThemedArtwork(artwork);
  const url = useMemo(() => artworkUrl(themed, CHEST_ARTWORK_NAME), [themed]);
  const urls = useMemo(() => (url === null ? [] : [url]), [url]);
  const { sizes, sources } = useArtworkImages(urls);
  const shown = chestFrame(Math.round(frame));
  const plan = useMemo(() => planChest(shown, url, sizes), [shown, url, sizes]);
  return (
    <span
      className={styles["picture"]}
      role="img"
      aria-label={label}
      data-frame={shown}
    >
      <PixelCanvas
        plan={plan}
        width={CHEST_CELL}
        height={CHEST_CELL}
        scale={scale}
        sources={sources}
      />
    </span>
  );
}
