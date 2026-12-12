import type { ReactElement } from "react";
import {
  BADGE_CATEGORIES,
  BADGE_TIERS,
  type BadgeCategory,
  FAMILY_CATEGORIES,
  PICTOGRAM_FAMILIES,
  type PictogramFamily,
  PixelBadge,
} from "../../ui";
import { GuideGroup, GuideSection } from "./guide-layout";
import styles from "./style-guide.module.css";

const SHEET_SCALE = 2;
const SHAPE_SCALE = 3;
const LOCKED_TIER = "gold";
const UNKNOWN_FAMILY = "a-family-without-a-drawing";

const SHAPE_NAMES: Readonly<Record<BadgeCategory, string>> = {
  running: "Running · circle",
  sleep: "Sleep · arch",
  weight: "Weight · trapezoid",
  gym: "Gym · octagon",
  learning: "Learning · bookmark",
  social: "Social · diamond",
  drinks: "Drinks · bottle cap",
  logging: "Logging · rounded square",
  plans: "Routines · shield",
};

function familyName(family: string): string {
  const words = family.replaceAll("-", " ");
  return `${words.charAt(0).toUpperCase()}${words.slice(1)}`;
}

function categoryOf(family: PictogramFamily): BadgeCategory {
  return FAMILY_CATEGORIES[family][0] ?? "logging";
}

interface BadgeRowProps {
  family: string;
  category: BadgeCategory;
}

function BadgeRow({ family, category }: BadgeRowProps): ReactElement {
  const name = familyName(family);
  return (
    <li className={styles["figureCell"]}>
      <div className={styles["badgeTiers"]}>
        <PixelBadge
          category={category}
          tier={LOCKED_TIER}
          family={family}
          scale={SHEET_SCALE}
          label={`${name}, locked`}
          locked
        />
        {BADGE_TIERS.map((tier) => (
          <PixelBadge
            key={tier}
            category={category}
            tier={tier}
            family={family}
            scale={SHEET_SCALE}
            label={`${name}, ${tier}`}
          />
        ))}
      </div>
      <p className={styles["sampleNote"]}>{`${name} · ${category}`}</p>
    </li>
  );
}

export function PixelBadgeSection(): ReactElement {
  return (
    <GuideSection
      title="Pixel badges"
      description="A badge is a 32 by 32 cell: one shape per category, one pictogram per achievement family in the area color, and a frame that gains one thing per tier. A locked badge shows its frame in gray. Frames and pictograms can be replaced by files of the artwork folder."
    >
      <GuideGroup label="One shape per category, at 3×">
        <ul className={styles["pixelGrid"]}>
          {BADGE_CATEGORIES.map((category) => (
            <li key={category} className={styles["figureCell"]}>
              <PixelBadge
                category={category}
                tier="bronze"
                family="weeks-at-target"
                scale={SHAPE_SCALE}
                label={`${SHAPE_NAMES[category]}, bronze`}
              />
              <p className={styles["sampleNote"]}>{SHAPE_NAMES[category]}</p>
            </li>
          ))}
        </ul>
      </GuideGroup>
      <GuideGroup label="Every family: locked, then bronze, silver, gold, platinum and diamond, at 2×">
        <ul className={styles["badgeSheet"]}>
          {PICTOGRAM_FAMILIES.map((family) => (
            <BadgeRow
              key={family}
              family={family}
              category={categoryOf(family)}
            />
          ))}
          <BadgeRow family={UNKNOWN_FAMILY} category="logging" />
        </ul>
      </GuideGroup>
    </GuideSection>
  );
}
