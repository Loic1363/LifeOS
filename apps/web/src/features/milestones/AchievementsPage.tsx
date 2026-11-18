import type { Achievement, AchievementsResponse } from "@lifeos/contracts";
import type { ReactElement } from "react";
import {
  type ArtworkFiles,
  useAchievements,
  useArtworkFiles,
} from "../../data";
import {
  ChipGroup,
  PageHeader,
  PillMenu,
  PixelBadge,
  PixelCoin,
  ProgressTrack,
  SegmentedControl,
} from "../../ui";
import { LoadFailure } from "../areas/LoadFailure";
import { AchievementPanel } from "./AchievementPanel";
import {
  type AchievementFilters,
  NO_MATCH_TEXT,
  ROW_BADGE_SCALE,
  SORT_OPTIONS,
  STATUS_OPTIONS,
  achievementRow,
  badgesHeadline,
  categoryOptions,
  coinsHeadline,
  tierLineText,
  visibleAchievements,
} from "./achievements-view";
import { COIN_SCALE } from "./character-view";
import styles from "./achievements.module.css";

export interface AchievementsPageProps {
  filters: AchievementFilters;
  openId: string | null;
  onFilters: (filters: AchievementFilters) => void;
  onOpen: (achievementId: string | null) => void;
}

interface RowProps {
  achievement: Achievement;
  artwork: ArtworkFiles;
  onOpen: (achievementId: string) => void;
}

function AchievementRowItem({
  achievement,
  artwork,
  onOpen,
}: RowProps): ReactElement {
  const row = achievementRow(achievement);
  return (
    <li className={styles["item"]}>
      <button
        type="button"
        className={styles["row"]}
        aria-label={`${achievement.name}, details`}
        onClick={() => {
          onOpen(achievement.id);
        }}
      >
        <PixelBadge
          category={achievement.category}
          tier={row.badgeTier}
          family={achievement.family}
          scale={ROW_BADGE_SCALE}
          label={row.badgeLabel}
          locked={row.locked}
          artwork={artwork}
        />
        <span className={styles["text"]}>
          <span className={styles["name"]}>{achievement.name}</span>
          <span className={styles["description"]}>
            {achievement.description}
          </span>
        </span>
        <span className={styles["tiers"]}>
          {row.tiers.map((line) => (
            <span
              key={line.tier}
              className={styles["tier"]}
              data-unlocked={line.date !== null}
            >
              {tierLineText(line)}
            </span>
          ))}
        </span>
        <span className={styles["progress"]}>
          <span className={styles["progressText"]}>
            {achievement.progress.text}
          </span>
          {row.fraction !== null && (
            <ProgressTrack
              fraction={row.fraction}
              valueText={achievement.progress.text}
              label={`Progress of ${achievement.name}`}
            />
          )}
        </span>
      </button>
    </li>
  );
}

interface ContentProps extends AchievementsPageProps {
  response: AchievementsResponse;
  artwork: ArtworkFiles;
}

function Content({
  response,
  artwork,
  filters,
  openId,
  onFilters,
  onOpen,
}: ContentProps): ReactElement {
  const shown = visibleAchievements(response.achievements, filters);
  const open =
    response.achievements.find((achievement) => achievement.id === openId) ??
    null;
  return (
    <>
      <div className={styles["card"]}>
        <div className={styles["summary"]}>
          <p className={styles["headline"]}>
            <span className={styles["figure"]}>{badgesHeadline(response)}</span>
            <span className={styles["figureNote"]}>badges unlocked</span>
          </p>
          <p className={styles["coins"]}>
            <PixelCoin scale={COIN_SCALE} artwork={artwork} />
            {coinsHeadline(response)}
          </p>
        </div>
        <div className={styles["toolbar"]}>
          <ChipGroup
            label="Category"
            options={categoryOptions(response.achievements)}
            value={filters.category}
            onChange={(category) => {
              onFilters({ ...filters, category });
            }}
          />
          <div className={styles["toolbarEnd"]}>
            <SegmentedControl
              label="Status"
              options={STATUS_OPTIONS}
              value={filters.status}
              onChange={(status) => {
                onFilters({ ...filters, status });
              }}
            />
            <PillMenu
              label="Sort"
              options={SORT_OPTIONS}
              value={filters.sort}
              onChange={(sort) => {
                onFilters({ ...filters, sort });
              }}
            />
          </div>
        </div>
        {shown.length === 0 ? (
          <p className={styles["empty"]}>{NO_MATCH_TEXT}</p>
        ) : (
          <ul className={styles["list"]} aria-label="Achievements">
            {shown.map((achievement) => (
              <AchievementRowItem
                key={achievement.id}
                achievement={achievement}
                artwork={artwork}
                onOpen={onOpen}
              />
            ))}
          </ul>
        )}
      </div>
      <AchievementPanel
        achievement={open}
        artwork={artwork}
        onClose={() => {
          onOpen(null);
        }}
      />
    </>
  );
}

export function AchievementsPage(props: AchievementsPageProps): ReactElement {
  const query = useAchievements();
  const artwork = useArtworkFiles();
  return (
    <div className={styles["page"]}>
      <PageHeader title="Achievements">
        <span className={styles["headerNote"]}>Milestones</span>
      </PageHeader>
      <LoadFailure queries={[query]} message="Couldn't load the achievements" />
      {query.data !== undefined && (
        <Content response={query.data} artwork={artwork} {...props} />
      )}
    </div>
  );
}
