import type { ReactElement } from "react";
import { DayTile, type DayTileProps } from "../../ui";
import { GuideGroup, GuideSection } from "./guide-layout";
import styles from "./style-guide.module.css";

const DAY_TILE_SAMPLES: readonly DayTileProps[] = [
  { area: "body", title: "Weight", value: "101 kg" },
  {
    area: "sleep",
    title: "Sleep",
    value: "6 h 11 min",
    detail: "01:30 to 07:51",
  },
  {
    area: "activity",
    title: "Run",
    value: "10 km · 5:26 /km",
    detail: "09:00 to 09:54",
  },
  {
    area: "heart",
    title: "Heart",
    value: "52 to 176 bpm",
    detail: "lowest and highest",
  },
  {
    area: "drinks",
    title: "Drinks",
    value: "1 beer · 33 cl",
    detail: "Water 2.25 L · coffee 2 cups",
  },
  { area: "social", title: "Social", value: "No outing" },
  { area: "learning", title: "Learning", empty: "Not logged" },
  {
    area: "gym",
    title: "Gym",
    value: "Core and legs",
    detail: "19:15 · 9 sets · 20 min",
  },
  { title: "Mood and energy", value: "Mood 4/5 · Energy 2/5" },
];

const ignoreOpen = (): void => undefined;

export function DayTileSection(): ReactElement {
  return (
    <GuideSection
      title="Day tiles"
      description="The Day row of Today: one tile per area with a line in its accent and a pale tint, hatched when nothing is logged."
    >
      <GuideGroup label="DayTile · top line and pale tint per area, value and one detail, plain answer, hatched when not logged, neutral, opening">
        <div className={styles["cardGrid"]}>
          {DAY_TILE_SAMPLES.map((sample) => (
            <DayTile key={sample.title} {...sample} />
          ))}
          <DayTile
            area="drinks"
            title="Drinks"
            value="No alcohol"
            detail="Water 50 cl"
            openLabel="Sample: log drinks"
            onOpen={ignoreOpen}
          />
        </div>
      </GuideGroup>
    </GuideSection>
  );
}
