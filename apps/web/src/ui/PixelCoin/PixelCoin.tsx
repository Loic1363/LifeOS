import { type ReactElement, useMemo } from "react";
import {
  COIN_ARTWORK_NAME,
  NO_ARTWORK,
  type PixelArtwork,
  artworkUrl,
} from "../pixel/artwork";
import { COIN_CELL } from "../pixel/chest";
import { PixelCanvas } from "../pixel/PixelCanvas";
import styles from "../pixel/pixel.module.css";
import { planCoin } from "../pixel/plan";
import { useArtworkImages } from "../pixel/use-artwork-images";
import { useThemedArtwork } from "../pixel/use-themed-artwork";

export interface PixelCoinProps {
  scale: number;
  artwork?: PixelArtwork;
}

export function PixelCoin({
  scale,
  artwork = NO_ARTWORK,
}: PixelCoinProps): ReactElement {
  const themed = useThemedArtwork(artwork);
  const url = useMemo(() => artworkUrl(themed, COIN_ARTWORK_NAME), [themed]);
  const urls = useMemo(() => (url === null ? [] : [url]), [url]);
  const { sizes, sources } = useArtworkImages(urls);
  const plan = useMemo(() => planCoin(url, sizes), [url, sizes]);
  return (
    <span className={styles["picture"]} data-picture="coin">
      <PixelCanvas
        plan={plan}
        width={COIN_CELL}
        height={COIN_CELL}
        scale={scale}
        sources={sources}
      />
    </span>
  );
}
