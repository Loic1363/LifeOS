import { type ReactElement, useMemo } from "react";
import { NO_ARTWORK, type PixelArtwork, badgeArtwork } from "../pixel/artwork";
import {
  BADGE_CELL,
  type BadgeCategory,
  type BadgeTier,
} from "../pixel/badges";
import { PixelCanvas } from "../pixel/PixelCanvas";
import styles from "../pixel/pixel.module.css";
import { badgeArtworkUrls, planBadge } from "../pixel/plan";
import { useArtworkImages } from "../pixel/use-artwork-images";
import { useThemedArtwork } from "../pixel/use-themed-artwork";

export interface PixelBadgeProps {
  category: BadgeCategory;
  tier: BadgeTier;
  family: string;
  scale: number;
  label: string;
  locked?: boolean;
  artwork?: PixelArtwork;
}

export function PixelBadge({
  category,
  tier,
  family,
  scale,
  label,
  locked = false,
  artwork = NO_ARTWORK,
}: PixelBadgeProps): ReactElement {
  const badge = useMemo(
    () => ({ category, tier, family, locked }),
    [category, tier, family, locked],
  );
  const themed = useThemedArtwork(artwork);
  const drawn = useMemo(() => badgeArtwork(themed, badge), [themed, badge]);
  const { sizes, sources } = useArtworkImages(badgeArtworkUrls(drawn));
  const plan = useMemo(
    () => planBadge(badge, drawn, sizes),
    [badge, drawn, sizes],
  );
  return (
    <span
      className={styles["picture"]}
      role="img"
      aria-label={label}
      data-category={category}
      data-tier={tier}
      data-locked={locked}
    >
      <PixelCanvas
        plan={plan}
        width={BADGE_CELL}
        height={BADGE_CELL}
        scale={scale}
        sources={sources}
      />
    </span>
  );
}
