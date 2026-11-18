import type { Achievement } from "@lifeos/contracts";
import type { ReactElement } from "react";
import type { ArtworkFiles } from "../../data";
import { PixelBadge, SidePanel } from "../../ui";
import { DETAIL_BADGE_SCALE, tierDetail } from "./achievements-view";
import { CATEGORY_LABELS } from "./character-view";
import styles from "./achievements.module.css";

export interface AchievementPanelProps {
  achievement: Achievement | null;
  artwork: ArtworkFiles;
  onClose: () => void;
}

export function AchievementPanel({
  achievement,
  artwork,
  onClose,
}: AchievementPanelProps): ReactElement {
  return (
    <SidePanel
      open={achievement !== null}
      label={achievement?.name ?? "Achievement"}
      header={
        <h2 className={styles["panelTitle"]}>{achievement?.name ?? ""}</h2>
      }
      onClose={onClose}
    >
      {achievement !== null && (
        <div className={styles["panel"]}>
          <p className={styles["panelCategory"]}>
            {CATEGORY_LABELS[achievement.category]}
          </p>
          <p className={styles["panelDescription"]}>
            {achievement.description}
          </p>
          <p className={styles["panelProgress"]}>{achievement.progress.text}</p>
          <ul className={styles["panelTiers"]} aria-label="Tiers">
            {achievement.tiers.map(tierDetail).map((detail) => (
              <li key={detail.state.tier} className={styles["panelTier"]}>
                <PixelBadge
                  category={achievement.category}
                  tier={detail.state.tier}
                  family={achievement.family}
                  scale={DETAIL_BADGE_SCALE}
                  label={`${detail.state.title}, ${detail.state.tier}${detail.locked ? ", locked" : ""}`}
                  locked={detail.locked}
                  artwork={artwork}
                />
                <span className={styles["panelTierText"]}>
                  <span className={styles["panelTierName"]}>
                    {detail.label}
                  </span>
                  <span className={styles["panelTierTitle"]}>
                    {detail.state.title}
                  </span>
                  <span
                    className={styles["panelTierDate"]}
                    data-unlocked={!detail.locked}
                  >
                    {detail.date}
                  </span>
                  <span className={styles["panelTierCoins"]}>
                    {detail.coins}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </SidePanel>
  );
}
