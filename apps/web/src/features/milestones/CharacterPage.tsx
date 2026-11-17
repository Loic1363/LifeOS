import type { CharacterResponse } from "@lifeos/contracts";
import type { ReactElement } from "react";
import { type ArtworkFiles, useArtworkFiles, useCharacter } from "../../data";
import { mediaQueries } from "../../style";
import {
  AreaMarker,
  PageHeader,
  PixelBadge,
  PixelCharacter,
  ProgressTrack,
  useMediaQuery,
} from "../../ui";
import { LoadFailure } from "../areas/LoadFailure";
import {
  BADGE_SCALE,
  LOCKED_CATEGORY_TIER,
  NARROW_CHARACTER_SCALE,
  NEXT_STAGE_SCALE,
  SPLIT_CHARACTER_SCALE,
  WIDE_CHARACTER_SCALE,
  badgeRow,
  badgesLine,
  categoryRow,
  characterLabel,
  characterTraits,
  levelFraction,
  levelTitle,
  levelUpRow,
  nextLevelLine,
  nextStageDetail,
  nextStageTitle,
  pendingLine,
  stageLine,
  stageNumberOf,
  traitRow,
  xpOfLevelLine,
} from "./character-view";
import styles from "./milestones.module.css";

interface CharacterParts {
  character: CharacterResponse;
  artwork: ArtworkFiles;
}

function useCharacterScale(): number {
  const narrow = useMediaQuery(mediaQueries.narrow);
  const belowWide = useMediaQuery(mediaQueries.belowWide);
  if (narrow) {
    return NARROW_CHARACTER_SCALE;
  }
  return belowWide ? SPLIT_CHARACTER_SCALE : WIDE_CHARACTER_SCALE;
}

function Progress({
  character,
}: {
  character: CharacterResponse;
}): ReactElement {
  const pending = pendingLine(character);
  return (
    <div className={styles["progress"]}>
      <p className={styles["stage"]}>{stageLine(character)}</p>
      <h2 className={styles["level"]}>{levelTitle(character)}</h2>
      <ProgressTrack
        fraction={levelFraction(character)}
        valueText={xpOfLevelLine(character)}
        label="Experience of this level"
      />
      <div className={styles["xp"]}>
        <span className={styles["xpOfLevel"]}>{xpOfLevelLine(character)}</span>
        <span className={styles["xpToNext"]}>{nextLevelLine(character)}</span>
      </div>
      {pending !== null && <p className={styles["pending"]}>{pending}</p>}
      <ul className={styles["traits"]} aria-label="Traits">
        {character.traits.map(traitRow).map((row) => (
          <li key={row.trait} className={styles["trait"]}>
            <span className={styles["traitName"]}>
              <AreaMarker area={row.area} size="sm" />
              {row.label}
            </span>
            <span className={styles["traitText"]}>{row.text}</span>
            <span className={styles["traitNext"]}>{row.next}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Aside({ character, artwork }: CharacterParts): ReactElement {
  const { nextStage } = character;
  return (
    <div className={styles["aside"]}>
      <section className={styles["asideSection"]} aria-labelledby="next-stage">
        <h2 id="next-stage" className={styles["asideLabel"]}>
          Next stage
        </h2>
        {nextStage === null ? (
          <p className={styles["empty"]}>The last stage is reached</p>
        ) : (
          <div className={styles["nextStage"]}>
            <PixelCharacter
              stage={stageNumberOf(nextStage.stage)}
              scale={NEXT_STAGE_SCALE}
              label={`Outline of stage ${String(nextStage.stage)}`}
              outline
              artwork={artwork}
            />
            <div className={styles["nextStageText"]}>
              <p className={styles["nextStageName"]}>
                {nextStageTitle(nextStage)}
              </p>
              <p className={styles["nextStageDetail"]}>
                {nextStageDetail(nextStage)}
              </p>
            </div>
          </div>
        )}
      </section>
      <section className={styles["asideSection"]} aria-labelledby="level-ups">
        <h2 id="level-ups" className={styles["asideLabel"]}>
          Level-ups
        </h2>
        {character.levelUps.length === 0 ? (
          <p className={styles["empty"]}>No level-up yet</p>
        ) : (
          <ul className={styles["levelUps"]}>
            {character.levelUps.map(levelUpRow).map((row) => (
              <li key={row.level} className={styles["levelUp"]}>
                <span className={styles["levelUpTitle"]}>{row.title}</span>
                <span className={styles["levelUpDate"]}>{row.date}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function LatestBadges({ character, artwork }: CharacterParts): ReactElement {
  return (
    <section className={styles["band"]} aria-labelledby="latest-badges">
      <div className={styles["bandHeading"]}>
        <h2 id="latest-badges" className={styles["bandTitle"]}>
          Latest badges
        </h2>
        <p className={styles["bandNote"]}>{badgesLine(character)}</p>
      </div>
      {character.latestBadges.length === 0 ? (
        <p className={styles["empty"]}>No badge yet</p>
      ) : (
        <ul className={styles["badges"]}>
          {character.latestBadges.map(badgeRow).map(({ badge, detail }) => (
            <li
              key={`${badge.achievementId} ${badge.tier}`}
              className={styles["badge"]}
            >
              <PixelBadge
                category={badge.category}
                tier={badge.tier}
                family={badge.family}
                scale={BADGE_SCALE}
                label={`${badge.title}, ${badge.tier}`}
                artwork={artwork}
              />
              <span className={styles["badgeText"]}>
                <span className={styles["badgeTitle"]}>{badge.title}</span>
                <span className={styles["badgeDetail"]}>{detail}</span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function Categories({ character, artwork }: CharacterParts): ReactElement {
  return (
    <section className={styles["band"]} aria-labelledby="by-category">
      <div className={styles["bandHeading"]}>
        <h2 id="by-category" className={styles["bandTitle"]}>
          By category
        </h2>
        <p className={styles["bandNote"]}>the highest tier reached in each</p>
      </div>
      <ul className={styles["categories"]}>
        {character.categories.map(categoryRow).map((row) => (
          <li key={row.category.category} className={styles["badge"]}>
            <PixelBadge
              category={row.category.category}
              tier={row.category.highestTier ?? LOCKED_CATEGORY_TIER}
              family={row.category.family ?? ""}
              scale={BADGE_SCALE}
              label={row.badgeLabel}
              locked={row.category.highestTier === null}
              artwork={artwork}
            />
            <span className={styles["badgeText"]}>
              <span className={styles["badgeTitle"]}>{row.label}</span>
              <span className={styles["badgeDetail"]}>{row.count}</span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function CharacterPage(): ReactElement {
  const query = useCharacter();
  const artwork = useArtworkFiles();
  const scale = useCharacterScale();
  const character = query.data;

  return (
    <div className={styles["page"]}>
      <PageHeader title="Character">
        <span className={styles["headerNote"]}>Milestones</span>
      </PageHeader>
      <LoadFailure queries={[query]} message="Couldn't load the character" />
      {character !== undefined && (
        <div className={styles["card"]}>
          <div className={styles["overview"]}>
            <div className={styles["figure"]}>
              <PixelCharacter
                stage={stageNumberOf(character.stage.stage)}
                traits={characterTraits(character.traits)}
                scale={scale}
                label={characterLabel(character)}
                withScene
                artwork={artwork}
              />
            </div>
            <Progress character={character} />
            <Aside character={character} artwork={artwork} />
          </div>
          <LatestBadges character={character} artwork={artwork} />
          <Categories character={character} artwork={artwork} />
        </div>
      )}
    </div>
  );
}
